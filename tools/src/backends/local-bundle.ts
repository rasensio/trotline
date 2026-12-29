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
import { RESOURCE_TYPES, scopeKey } from "../types.js";
import type {
  AggregationBucket,
  AggregationMode,
  CloudTrailEvent,
  DnsQuery,
  EventQuery,
  EvidenceBackend,
  EvidenceCoverage,
  EvidenceScope,
  EvidenceSource,
  FindingQuery,
  FlowLog,
  LogQuery,
  ResourceRecord,
  ResourceType,
  S3AccessLog,
  ScopeCount,
  ScopedSource,
  SecurityFinding,
} from "../types.js";
import type { ScopeStatus } from "../scope-policy.js";
import { levelOf } from "../severity.js";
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
  type StoredRecord,
  type UnusableCounts,
} from "./aws-records.js";
import { toCloudTrailEvent, toDnsQuery, toFinding, toFlowLog, toS3AccessLog } from "./aws-shape.js";
import type { CloudTrailValues, DnsValues, FindingValues, FlowValues, S3Values } from "./filter-values.js";

/**
 * Whether a filter with the words for a gap finds this record, because the source did not
 * supply the field. So the key of a group can be used as a filter. A record that holds the
 * words as a real value is found by the filter itself, so nobody can hide behind them.
 */
const lacks = (wanted: string, isNotProvided: boolean): boolean => wanted === NOT_PROVIDED && isNotProvided;

function matches({ time, values: v }: StoredRecord<CloudTrailValues>, q: EventQuery, w: TimeWindow): boolean {
  if (!inWindow(time, w)) return false;
  const lacksField = (wanted: string, mode: AggregationMode) => lacks(wanted, v.groups[mode].gap === "notProvided");
  if (q.eventName && v.eventName !== q.eventName && !lacksField(q.eventName, "eventName")) return false;
  if (q.eventSource && v.eventSource !== q.eventSource && !lacksField(q.eventSource, "eventSource")) return false;
  if (q.region && v.region !== q.region && !lacksField(q.region, "region")) return false;
  if (q.sourceIP && v.sourceIP !== q.sourceIP && !lacksField(q.sourceIP, "sourceIP")) return false;
  if (q.principal && !v.principal.toLowerCase().includes(q.principal.toLowerCase()) && !lacksField(q.principal, "principal")) return false;
  // An event that does not say whether it only reads is kept for both values.
  if (q.mutatingOnly === true && v.readOnly === true) return false;
  if (q.mutatingOnly === false && v.readOnly === false) return false;
  if (q.errorsOnly === true && !v.failed) return false;
  if (q.contains) {
    const hay = `${v.eventName} ${v.principal} ${v.userAgent} ${v.sourceIP}`.toLowerCase();
    if (!hay.includes(q.contains.toLowerCase())) return false;
  }
  return true;
}

/** Fixed text, so that it never quotes a record. */
const COVERAGE_NOTE =
  "These counts are for the whole source, whatever the filters. Records that could not be parsed or are of " +
  "an unknown kind are not in any answer. A time filter cannot find a record without a usable time. " +
  "Treat them as a visibility gap.";

/** Where the records of a source are, and how they are read. */
interface SourceFiles<V> {
  files: string[];
  load(path: string, source: AwsSource<V>): LoadedFile<V>;
  source: AwsSource<V>;
}

/** What filters read, for each source. */
interface Values {
  cloudTrail: CloudTrailValues;
  dns: DnsValues;
  flowLogs: FlowValues;
  s3Access: S3Values;
  findings: FindingValues;
}
type Sources = { [S in EvidenceSource]: SourceFiles<Values[S]> };

/** In the order in which an ID is looked up. A broken findings.json must not hide a log line. */
export const SOURCES: Sources = {
  cloudTrail: { files: ["cloudtrail-mgmt.jsonl", "cloudtrail-data.jsonl"], load: loadLines, source: CLOUDTRAIL },
  dns: { files: ["dns-queries.jsonl"], load: loadLines, source: RESOLVER_DNS },
  flowLogs: { files: ["flow-logs.jsonl"], load: loadLines, source: FLOW_LOGS },
  s3Access: { files: ["s3-access.jsonl"], load: loadLines, source: S3_ACCESS },
  findings: { files: ["findings.json"], load: loadList, source: GUARDDUTY },
};

/** The key of each type in account-state.json, which is the name that AWS evidence uses for it. */
export const KIND_OF: Record<ResourceType, string> = {
  user: "iam-users",
  credential: "iam-access-keys",
  role: "iam-roles",
  host: "ec2-instances",
  "data-store": "s3-buckets",
};

/** Equal scopes become one entry, shown as first written. */
function mergeScopes(counts: ScopeCount[]): ScopeCount[] {
  const merged = new Map<string, ScopeCount>();
  for (const { scope, records } of counts) {
    const known = merged.get(scopeKey(scope));
    if (known) known.records += records;
    else merged.set(scopeKey(scope), { scope, records });
  }
  return [...merged.values()];
}

export class LocalBundleBackend implements EvidenceBackend {
  readonly name: string;
  private readonly loaded: { [S in EvidenceSource]?: LoadedFile<Values[S]> } = {};
  /** The records of the loaded sources, by ID, with the source that each one is from. */
  private readonly byId = new Map<string, { source: EvidenceSource; record: StoredRecord<unknown> }>();
  private state: Record<string, unknown> | null = null;

  /** Only tests give other sources. */
  constructor(
    private readonly bundleRoot: string,
    private readonly sources: Sources = SOURCES,
  ) {
    this.name = `local-bundle:${bundleRoot}`;
  }

  /** Reads the files of a source once. */
  private load<S extends EvidenceSource>(name: S): LoadedFile<Values[S]> {
    const known: LoadedFile<Values[S]> | undefined = this.loaded[name];
    if (known) return known;
    const { files, load, source }: SourceFiles<Values[S]> = this.sources[name];
    const parts = files.map((file) => load(join(this.bundleRoot, file), source));
    const records = parts.flatMap((part) => part.records);
    // By the text of the time, so that the order stays the same for times with an offset.
    if (name === "cloudTrail") records.sort((a, b) => a.timeText.localeCompare(b.timeText));
    for (const record of records) {
      if (this.byId.has(record.id)) throw new Error("Two records have the same ID. This is a fault in the tool server.");
      this.byId.set(record.id, { source: name, record });
    }
    const sum = (count: keyof UnusableCounts) => parts.reduce((total, part) => total + part.counts[count], 0);
    const counts = { notParsed: sum("notParsed"), unknownKind: sum("unknownKind"), noUsableTime: sum("noUsableTime") };
    const scopes = mergeScopes(parts.flatMap((part) => part.scopes));
    const all: LoadedFile<Values[S]> = { records, counts, scopes };
    Object.assign(this.loaded, { [name]: all });
    return all;
  }

  private loadEvents(): StoredRecord<CloudTrailValues>[] {
    return this.load("cloudTrail").records;
  }

  async coverage(source: EvidenceSource): Promise<EvidenceCoverage> {
    const { counts } = this.load(source);
    const complete = Object.values(counts).every((count) => count === 0);
    return complete ? { complete } : { complete, ...counts, note: COVERAGE_NOTE };
  }

  async scopes(source: ScopedSource): Promise<ScopeCount[]> {
    if (source !== "accountState") return this.load(source).scopes;
    // No record of the snapshot names its account. An ARN in it can be that of something else.
    const records = RESOURCE_TYPES.reduce((total, type) => total + this.itemsOf(KIND_OF[type]).length, 0);
    return records > 0 ? [{ scope: "unknown", records }] : [];
  }

  /** The ID is only compared with known IDs. */
  async getOriginal(
    id: string,
  ): Promise<{ source: EvidenceSource; scope: EvidenceScope; file: string; original: string } | undefined> {
    for (const name of Object.keys(this.sources) as EvidenceSource[]) {
      this.load(name);
      // It can be from another source, which was loaded before.
      const found = this.byId.get(id);
      if (found) {
        const { scope, file, original } = found.record;
        return { source: found.source, scope, file, original };
      }
    }
    return undefined;
  }

  async searchEvents(query: EventQuery): Promise<CloudTrailEvent[]> {
    const w = resolveWindow(query);
    const all = this.loadEvents().filter((e) => matches(e, query, w));
    const limit = query.limit ?? 100;
    return all.slice(0, limit).map((e) => toCloudTrailEvent(e.open()));
  }

  async aggregateEvents(
    mode: AggregationMode,
    query: EventQuery,
    statusOf: (scope: EvidenceScope) => ScopeStatus,
  ): Promise<AggregationBucket[]> {
    const w = resolveWindow(query);
    const filtered = this.loadEvents().filter((e) => matches(e, query, w));
    const buckets = new Map<string, AggregationBucket>();
    // Equal scopes share one object in each file, so each status is worked out once.
    const statuses = new Map<EvidenceScope, ScopeStatus>();
    for (const e of filtered) {
      const { value: key, gap } = e.values.groups[mode];
      // A gap and a log that holds the same words are two groups.
      const group = `${gap ?? "value"} ${key}`;
      const bucket = buckets.get(group) ?? { key, count: 0, ...(gap && { gap }) };
      bucket.count++;
      const status = statuses.get(e.scope) ?? statusOf(e.scope);
      statuses.set(e.scope, status);
      if (status === "outOfScope" || status === "blocked") bucket[status] = (bucket[status] ?? 0) + 1;
      buckets.set(group, bucket);
    }
    return [...buckets.values()].sort((a, b) => b.count - a.count);
  }

  async listFindings(query: FindingQuery = {}): Promise<{ total: number; unknownSeverityLeftOut: number; findings: SecurityFinding[] }> {
    const loaded = this.load("findings").records;
    const { type, minSeverity, resourceType, region } = query;
    const needle = query.contains?.toLowerCase();
    const all = region ? loaded.filter(({ values: v }) => v.region === region || lacks(region, v.regionNotProvided)) : loaded;
    const matching = all.filter(
      ({ values: v }) =>
        (!type || v.type.toLowerCase().includes(type.toLowerCase())) &&
        (!resourceType || (v.resourceType ?? "").toLowerCase().includes(resourceType.toLowerCase())) &&
        (!needle || `${v.type} ${v.title} ${v.description}`.toLowerCase().includes(needle)),
    );
    const lowest = minSeverity === undefined ? 0 : levelOf(minSeverity);
    const filtered = matching.filter(({ values: v }) => v.level >= lowest);
    // Highest first, so the most important alerts surface at the top.
    filtered.sort((a, b) => b.values.level - a.values.level || b.values.score - a.values.score);
    const unknownSeverityLeftOut = lowest > 0 ? matching.filter(({ values: v }) => v.level === 0).length : 0;
    return { total: all.length, unknownSeverityLeftOut, findings: filtered.slice(0, query.limit ?? 100).map((r) => toFinding(r.open())) };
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

  /** The records of one resource family. */
  private itemsOf(kind: string): Record<string, unknown>[] {
    // account-state.json is expected to be keyed by resource family, each an
    // array of { id, region?, attributes... } or a plain object map.
    const raw = this.loadState()[kind];
    if (!raw) return [];
    return Array.isArray(raw) ? raw : Object.entries(raw).map(([id, v]) => ({ id, ...(v as object) }));
  }

  async queryState(
    type: ResourceType,
    selector?: string,
    _region?: string,
  ): Promise<ResourceRecord[]> {
    const kind = KIND_OF[type];
    const list: ResourceRecord[] = [];
    for (const item of this.itemsOf(kind)) {
      const id = String(item.id ?? item.name ?? "");
      if (selector && id !== selector) continue;
      list.push({
        scope: "unknown",
        type,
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
      ({ time, values: v }) =>
        inWindow(time, w) &&
        (!query.sourceIP ||
          v.source === query.sourceIP ||
          v.instance === query.sourceIP ||
          lacks(query.sourceIP, v.sourceNotProvided)) &&
        (!needle || v.queryName.toLowerCase().includes(needle)),
    );
    return out.slice(0, query.limit ?? 100).map((r) => toDnsQuery(r.open()));
  }

  async searchFlowLogs(query: LogQuery): Promise<FlowLog[]> {
    const w = resolveWindow(query);
    const needle = query.contains?.toLowerCase();
    const out = this.load("flowLogs").records.filter(
      ({ time, values: v }) =>
        inWindow(time, w) &&
        (!query.sourceIP ||
          v.source === query.sourceIP ||
          v.target === query.sourceIP ||
          lacks(query.sourceIP, v.addressNotProvided)) &&
        (!query.action || v.action.toUpperCase() === query.action.toUpperCase()) &&
        // A missing port is searched as the text "null".
        (!needle || `${v.source} ${v.target} ${v.targetPort}`.toLowerCase().includes(needle)),
    );
    return out.slice(0, query.limit ?? 100).map((r) => toFlowLog(r.open()));
  }

  async searchS3AccessLogs(query: LogQuery): Promise<S3AccessLog[]> {
    const w = resolveWindow(query);
    const needle = query.contains?.toLowerCase();
    const out = this.load("s3Access").records.filter(
      ({ time, values: v }) =>
        inWindow(time, w) &&
        (!query.sourceIP || v.source === query.sourceIP || lacks(query.sourceIP, v.sourceNotProvided)) &&
        (!query.errorsOnly || v.failed) &&
        (!needle || `${v.bucket} ${v.key} ${v.operation}`.toLowerCase().includes(needle)),
    );
    return out.slice(0, query.limit ?? 100).map((r) => toS3AccessLog(r.open()));
  }
}
