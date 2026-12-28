/**
 * Local-bundle evidence backend.
 *
 * Reads an evidence bundle (the bundled sample, or logs you export yourself) and
 * answers investigation queries entirely offline. It requires no AWS
 * credentials and makes no network calls.
 *
 * Expected bundle layout (paths relative to the bundle root):
 *   cloudtrail-mgmt.jsonl    one CloudTrail management event per line
 *   cloudtrail-data.jsonl    one CloudTrail data event per line       (optional)
 *   findings.json            array of GuardDuty-style findings          (optional)
 *   account-state.json       resource/identity snapshot                 (optional)
 *   dns-queries.jsonl        Route 53 Resolver query-log records        (optional)
 *   flow-logs.jsonl          VPC Flow Log records                       (optional)
 *   s3-access.jsonl          S3 server access log records               (optional)
 *
 * JSONL records are the raw JSON that AWS writes. Every record becomes an OCSF event, and
 * filters, groups and order read the events. Answers are written back in the AWS shape.
 */

import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { NOT_PROVIDED } from "../gap-words.js";
import type {
  AggregationBucket,
  AggregationMode,
  CloudTrailEvent,
  DnsQuery,
  EventQuery,
  EvidenceBackend,
  EvidenceCoverage,
  EvidenceSource,
  FindingQuery,
  FlowLog,
  LogQuery,
  ResourceRecord,
  S3AccessLog,
  SecurityFinding,
} from "../types.js";
import { resolveWindow, inWindow, type TimeWindow } from "../time-window.js";
import {
  CLOUDTRAIL,
  FLOW_LOGS,
  GUARDDUTY,
  RESOLVER_DNS,
  S3_ACCESS,
  loadLines,
  loadList,
  type AwsSource,
  type LoadedFile,
  type LoadedRecord,
  type UnusableCounts,
} from "./aws-records.js";
import { toCloudTrailEvent, toDnsQuery, toFinding, toFlowLog, toS3AccessLog } from "./aws-shape.js";
import {
  accountOf,
  bucketOf,
  callerOf,
  descriptionOf,
  findingTypeOf,
  flowActionOf,
  flowSourceOf,
  flowTargetOf,
  flowTargetPortOf,
  instanceOf,
  isFailure,
  keyOf,
  operationOf,
  queryNameOf,
  readOnlyOf,
  regionOf,
  resourceTypeOf,
  s3OperationOf,
  s3SourceOf,
  scoreOf,
  serviceOf,
  sourceAddressOf,
  titleOf,
  userAgentOf,
} from "./event-values.js";
import { CLOUDTRAIL_FIELDS, DNS_FIELDS, FINDING_FIELDS, FLOW_FIELDS, S3_FIELDS, readField, type ReturnedField } from "./gaps.js";

/**
 * Whether a filter with the words for a gap finds this record, because the source did not
 * supply one of the fields. So the key of a group can be used as a filter. A record that holds
 * the words as a real value is found by the filter itself, so nobody can hide behind them.
 */
const lacks = (r: LoadedRecord, wanted: string, ...fields: ReturnedField[]): boolean =>
  wanted === NOT_PROVIDED && fields.some((field) => readField(r, field).gap === "notProvided");

function matches(r: LoadedRecord, q: EventQuery, w: TimeWindow): boolean {
  if (!inWindow(r.time, w)) return false;
  const f = CLOUDTRAIL_FIELDS;
  if (q.eventName && operationOf(r) !== q.eventName && !lacks(r, q.eventName, f.eventName)) return false;
  if (q.eventSource && serviceOf(r) !== q.eventSource && !lacks(r, q.eventSource, f.eventSource)) return false;
  if (q.region && regionOf(r) !== q.region && !lacks(r, q.region, f.awsRegion)) return false;
  if (q.sourceIP && sourceAddressOf(r) !== q.sourceIP && !lacks(r, q.sourceIP, f.sourceIPAddress)) return false;
  if (q.principal && !callerOf(r).toLowerCase().includes(q.principal.toLowerCase()) && !lacks(r, q.principal, f.principal)) return false;
  // An event that does not say whether it only reads is kept for both values.
  if (q.mutatingOnly === true && readOnlyOf(r) === true) return false;
  if (q.mutatingOnly === false && readOnlyOf(r) === false) return false;
  if (q.errorsOnly === true && !isFailure(r)) return false;
  if (q.contains) {
    const hay = `${operationOf(r)} ${callerOf(r)} ${userAgentOf(r)} ${sourceAddressOf(r)}`.toLowerCase();
    if (!hay.includes(q.contains.toLowerCase())) return false;
  }
  return true;
}

const GROUP_FIELDS: Record<AggregationMode, ReturnedField<string>> = {
  eventName: CLOUDTRAIL_FIELDS.eventName,
  principal: CLOUDTRAIL_FIELDS.principal,
  sourceIP: CLOUDTRAIL_FIELDS.sourceIPAddress,
  region: CLOUDTRAIL_FIELDS.awsRegion,
  eventSource: CLOUDTRAIL_FIELDS.eventSource,
};

/** Fixed text, so that it never quotes a record. */
const COVERAGE_NOTE =
  "These counts are for the whole source, whatever the filters. Records that could not be parsed or are of " +
  "an unknown kind are not in any answer. A time filter cannot find a record without a usable time. " +
  "Treat them as a visibility gap.";

/** Where the records of a source are, and how they are read. */
interface SourceFiles {
  files: string[];
  load(path: string, source: AwsSource): LoadedFile;
  source: AwsSource;
}

/** In the order in which an ID is looked up. A broken findings.json must not hide a log line. */
export const SOURCES: Record<EvidenceSource, SourceFiles> = {
  cloudTrail: { files: ["cloudtrail-mgmt.jsonl", "cloudtrail-data.jsonl"], load: loadLines, source: CLOUDTRAIL },
  dns: { files: ["dns-queries.jsonl"], load: loadLines, source: RESOLVER_DNS },
  flowLogs: { files: ["flow-logs.jsonl"], load: loadLines, source: FLOW_LOGS },
  s3Access: { files: ["s3-access.jsonl"], load: loadLines, source: S3_ACCESS },
  findings: { files: ["findings.json"], load: loadList, source: GUARDDUTY },
};

export class LocalBundleBackend implements EvidenceBackend {
  readonly name: string;
  private readonly loaded = new Map<EvidenceSource, LoadedFile>();
  /** The records of the loaded sources, by ID. */
  private readonly byId = new Map<string, LoadedRecord>();
  private state: Record<string, unknown> | null = null;

  /** Only tests give other sources. */
  constructor(
    private readonly bundleRoot: string,
    private readonly sources: Record<EvidenceSource, SourceFiles> = SOURCES,
  ) {
    this.name = `local-bundle:${bundleRoot}`;
  }

  /** Reads the files of a source once. */
  private load(name: EvidenceSource): LoadedFile {
    const known = this.loaded.get(name);
    if (known) return known;
    const { files, load, source } = this.sources[name];
    const parts = files.map((file) => load(join(this.bundleRoot, file), source));
    const records = parts.flatMap((part) => part.records);
    // By the text of the time, so that the order stays the same for times with an offset.
    if (name === "cloudTrail") records.sort((a, b) => a.timeText.localeCompare(b.timeText));
    for (const record of records) {
      if (this.byId.has(record.id)) throw new Error("Two records have the same ID. This is a fault in the tool server.");
      this.byId.set(record.id, record);
    }
    const sum = (count: keyof UnusableCounts) => parts.reduce((total, part) => total + part.counts[count], 0);
    const counts = { notParsed: sum("notParsed"), unknownKind: sum("unknownKind"), noUsableTime: sum("noUsableTime") };
    const all = { records, counts };
    this.loaded.set(name, all);
    return all;
  }

  private loadEvents(): LoadedRecord[] {
    return this.load("cloudTrail").records;
  }

  async coverage(source: EvidenceSource): Promise<EvidenceCoverage> {
    const { counts } = this.load(source);
    const complete = Object.values(counts).every((count) => count === 0);
    return complete ? { complete } : { complete, ...counts, note: COVERAGE_NOTE };
  }

  /** The ID is only compared with known IDs. */
  async getOriginal(id: string): Promise<{ file: string; original: string } | undefined> {
    for (const name of Object.keys(this.sources) as EvidenceSource[]) {
      this.load(name);
      const record = this.byId.get(id);
      if (record) return { file: record.file, original: record.original };
    }
    return undefined;
  }

  /** The most common account across the bundle's events, or "unknown". */
  async account(): Promise<string> {
    const counts = new Map<string, number>();
    for (const e of this.loadEvents()) {
      const a = accountOf(e);
      if (a) counts.set(a, (counts.get(a) ?? 0) + 1);
    }
    let best = "unknown";
    let max = 0;
    for (const [a, n] of counts) if (n > max) [best, max] = [a, n];
    return best;
  }

  async searchEvents(query: EventQuery): Promise<CloudTrailEvent[]> {
    const w = resolveWindow(query);
    const all = this.loadEvents().filter((e) => matches(e, query, w));
    const limit = query.limit ?? 100;
    return all.slice(0, limit).map(toCloudTrailEvent);
  }

  async aggregateEvents(
    mode: AggregationMode,
    query: EventQuery,
  ): Promise<AggregationBucket[]> {
    const w = resolveWindow(query);
    const filtered = this.loadEvents().filter((e) => matches(e, query, w));
    const buckets = new Map<string, AggregationBucket>();
    for (const e of filtered) {
      const { value: key, gap } = readField(e, GROUP_FIELDS[mode]);
      // A gap and a log that holds the same words are two groups.
      const group = `${gap ?? "value"} ${key}`;
      const bucket = buckets.get(group) ?? { key, count: 0, ...(gap && { gap }) };
      bucket.count++;
      buckets.set(group, bucket);
    }
    return [...buckets.values()].sort((a, b) => b.count - a.count);
  }

  async listFindings(query: FindingQuery = {}): Promise<{ total: number; findings: SecurityFinding[] }> {
    const loaded = this.load("findings").records;
    const { type, minSeverity, resourceType, region } = query;
    const needle = query.contains?.toLowerCase();
    const all = region ? loaded.filter((r) => regionOf(r) === region || lacks(r, region, FINDING_FIELDS.region)) : loaded;
    const filtered = all.filter(
      (r) =>
        (!type || findingTypeOf(r).toLowerCase().includes(type.toLowerCase())) &&
        (minSeverity === undefined || scoreOf(r) >= minSeverity) &&
        (!resourceType || (resourceTypeOf(r) ?? "").toLowerCase().includes(resourceType.toLowerCase())) &&
        (!needle || `${findingTypeOf(r)} ${titleOf(r)} ${descriptionOf(r)}`.toLowerCase().includes(needle)),
    );
    // Highest score first, so the most important alerts surface at the top.
    filtered.sort((a, b) => scoreOf(b) - scoreOf(a));
    return { total: all.length, findings: filtered.slice(0, query.limit ?? 100).map(toFinding) };
  }

  private loadState(): Record<string, unknown> {
    if (this.state) return this.state;
    const p = join(this.bundleRoot, "account-state.json");
    if (!existsSync(p)) return (this.state = {});
    const written = readFileSync(p, "utf-8");
    try {
      this.state = JSON.parse(written) as Record<string, unknown>;
    } catch {
      // The message of the parser quotes the file, so it is not passed on.
      throw new Error("account-state.json is not valid JSON.");
    }
    return this.state;
  }

  async queryState(
    kind: string,
    selector?: string,
    _region?: string,
  ): Promise<ResourceRecord[]> {
    const state = this.loadState();
    // account-state.json is expected to be keyed by resource family, each an
    // array of { id, region?, attributes... } or a plain object map.
    const raw = state[kind];
    if (!raw) return [];
    const list: ResourceRecord[] = [];
    const items = Array.isArray(raw) ? raw : Object.entries(raw).map(([id, v]) => ({ id, ...(v as object) }));
    for (const item of items as Record<string, unknown>[]) {
      const id = String(item.id ?? item.name ?? "");
      if (selector && id !== selector) continue;
      list.push({
        kind,
        id,
        region: (item.region as string) ?? null,
        attributes: item,
      });
    }
    return list;
  }

  async searchDnsQueries(query: LogQuery): Promise<DnsQuery[]> {
    const w = resolveWindow(query);
    const needle = query.contains?.toLowerCase();
    const out = this.load("dns").records.filter(
      (r) =>
        inWindow(r.time, w) &&
        (!query.sourceIP ||
          sourceAddressOf(r) === query.sourceIP ||
          instanceOf(r) === query.sourceIP ||
          lacks(r, query.sourceIP, DNS_FIELDS.srcAddr)) &&
        (!needle || queryNameOf(r).toLowerCase().includes(needle)),
    );
    return out.slice(0, query.limit ?? 100).map(toDnsQuery);
  }

  async searchFlowLogs(query: LogQuery): Promise<FlowLog[]> {
    const w = resolveWindow(query);
    const needle = query.contains?.toLowerCase();
    const out = this.load("flowLogs").records.filter(
      (r) =>
        inWindow(r.time, w) &&
        (!query.sourceIP ||
          flowSourceOf(r) === query.sourceIP ||
          flowTargetOf(r) === query.sourceIP ||
          lacks(r, query.sourceIP, FLOW_FIELDS.srcAddr, FLOW_FIELDS.dstAddr)) &&
        (!query.action || flowActionOf(r).toUpperCase() === query.action.toUpperCase()) &&
        // A missing port is searched as the text "null".
        (!needle || `${flowSourceOf(r)} ${flowTargetOf(r)} ${flowTargetPortOf(r)}`.toLowerCase().includes(needle)),
    );
    return out.slice(0, query.limit ?? 100).map(toFlowLog);
  }

  async searchS3AccessLogs(query: LogQuery): Promise<S3AccessLog[]> {
    const w = resolveWindow(query);
    const needle = query.contains?.toLowerCase();
    const out = this.load("s3Access").records.filter(
      (r) =>
        inWindow(r.time, w) &&
        (!query.sourceIP || s3SourceOf(r) === query.sourceIP || lacks(r, query.sourceIP, S3_FIELDS.remoteIp)) &&
        (!query.errorsOnly || isFailure(r)) &&
        (!needle || `${bucketOf(r)} ${keyOf(r)} ${s3OperationOf(r)}`.toLowerCase().includes(needle)),
    );
    return out.slice(0, query.limit ?? 100).map(toS3AccessLog);
  }
}
