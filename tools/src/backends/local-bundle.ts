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

import { createHash } from "node:crypto";
import { accessSync, existsSync, lstatSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { RESOURCE_TYPES, scopeKey } from "../types.js";
import type {
  ActivityEvent,
  AggregationBucket,
  AggregationMode,
  ClassSelection,
  DnsQuery,
  EventQuery,
  EventsDescribed,
  EvidenceBackend,
  EvidenceCoverage,
  EvidenceScope,
  EvidenceSource,
  FindingQuery,
  FlowLog,
  Found,
  LogQuery,
  ResourceRecord,
  ResourceType,
  S3AccessLog,
  ScopeCount,
  ScopedSource,
  SecurityFinding,
  SnapshotDescribed,
  SourceDescription,
} from "../types.js";
import { get, isFields } from "../aws/fields.js";
import type { ScopeStatus } from "../scope-policy.js";
import { DEFAULT_LIMIT } from "../paging.js";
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
  sumMissing,
  type AwsSource,
  type LoadedFile,
  type StoredRecord,
  type UnusableCounts,
} from "./aws-records.js";
import { toDnsQuery, toFinding, toFlowLog, toS3AccessLog } from "./aws-shape.js";
import type { CloudTrailValues, DnsValues, FindingValues, FlowValues, S3Values, Shown } from "./filter-values.js";
import { EvidenceError, FileError, codeOf, reasonOf } from "./load-errors.js";
import {
  SEARCHED,
  flowText,
  isDnsSource,
  isFlowEnd,
  isMatch,
  isS3Source,
  lacks,
  selectClasses,
  type SearchedName,
  type SearchedSource,
} from "./searched-sources.js";

/** Events without a usable time come first. */
const byMoment = ({ time: a = -Infinity }: { time?: number }, { time: b = -Infinity }: { time?: number }): number => (a < b ? -1 : a > b ? 1 : 0);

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

const STATE_FILE = "account-state.json";

/** The records under one key of the snapshot, or undefined when nothing can be read as records. */
const recordsUnder = (value: unknown): unknown[] | undefined => (Array.isArray(value) ? value : isFields(value) ? Object.values(value) : undefined);

/** Cuts the matches to the part that was asked for. Only its records are opened, because that is slow. */
function partOf<R, T>(matches: R[], { limit = DEFAULT_LIMIT, offset = 0 }: { limit?: number; offset?: number }, open: (match: R) => T): Found<T> {
  return { matched: matches.length, records: matches.slice(offset, offset + limit).map(open) };
}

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

/** "absent" is a file that is not there. One that is there and cannot be opened is an error. */
type Presence = "there" | "absent" | FileError;

/** `existsSync` alone cannot tell the last two apart. */
function presenceOf(path: string): Presence {
  try {
    lstatSync(path);
  } catch (error) {
    return codeOf(error) === "ENOENT" ? "absent" : new FileError(basename(path), error);
  }
  try {
    accessSync(path);
    return "there";
  } catch (error) {
    // Such as a link to nothing.
    return new FileError(basename(path), error);
  }
}

/** A source with the files that it was loaded from. */
interface LoadedSource<V> extends LoadedFile<V> {
  /** As they were at loading, because the answers come from memory. In the order of the files. */
  presence: Presence[];
}

/** A loop, because `Math.min(...times)` fails with many values. */
function timeRangeOf(records: { time: number | undefined }[]): { from: number; to: number } | null {
  let [from, to] = [Infinity, -Infinity];
  for (const { time } of records) {
    if (time === undefined) continue;
    if (time < from) from = time;
    if (time > to) to = time;
  }
  return from <= to ? { from, to } : null;
}

export class LocalBundleBackend implements EvidenceBackend {
  readonly name: string;
  private readonly loaded: { [S in EvidenceSource]?: LoadedSource<Values[S]> } = {};
  private readonly fingerprints: { [S in EvidenceSource]?: string } = {};
  /** The records of the loaded sources, by ID, with the source that each one is from. */
  private readonly byId = new Map<string, { source: EvidenceSource; record: StoredRecord<unknown> }>();
  private state: Record<string, unknown> | null = null;
  /** As it was when the snapshot was loaded. */
  private statePresence: Presence = "absent";

  /** Only tests give other sources. */
  constructor(
    private readonly bundleRoot: string,
    private readonly sources: Sources = SOURCES,
  ) {
    this.name = `local-bundle:${bundleRoot}`;
  }

  /** Reads the files of a source once. */
  private load<S extends EvidenceSource>(name: S): LoadedSource<Values[S]> {
    const known: LoadedSource<Values[S]> | undefined = this.loaded[name];
    if (known) return known;
    const { files, load, source }: SourceFiles<Values[S]> = this.sources[name];
    const presence = this.presenceOfEach(name);
    const parts = files.map((file) => {
      try {
        return load(join(this.bundleRoot, file), source);
      } catch (error) {
        throw new FileError(file, error);
      }
    });
    const records = parts.flatMap((part) => part.records);
    // The two files are one log. Groups with equal counts are in the order of their first event.
    if (name === "cloudTrail") records.sort(byMoment);
    const ids = createHash("sha256");
    for (const record of records) {
      ids.update(record.id);
      if (this.byId.has(record.id)) throw new EvidenceError("Two records have the same ID. This is a fault in the tool server.");
      this.byId.set(record.id, { source: name, record });
    }
    const sum = (count: keyof UnusableCounts) => parts.reduce((total, part) => total + part.counts[count], 0);
    const counts = { notParsed: sum("notParsed"), unknownKind: sum("unknownKind"), noUsableTime: sum("noUsableTime") };
    const scopes = mergeScopes(parts.flatMap((part) => part.scopes));
    const missingFields = sumMissing(source.gapFields, parts.flatMap((part) => part.missingFields));
    const all: LoadedSource<Values[S]> = { records, counts, scopes, missingFields, presence };
    Object.assign(this.loaded, { [name]: all });
    this.fingerprints[name] = ids.digest("hex");
    return all;
  }

  private presenceOfEach(name: EvidenceSource): Presence[] {
    return this.sources[name].files.map((file) => presenceOf(join(this.bundleRoot, file)));
  }

  async describeSource(source: ScopedSource): Promise<SourceDescription> {
    if (source === "accountState") return this.describeState();
    const { files } = this.sources[source];
    const absentIn = (presence: Presence[]) => {
      const absentFiles = files.filter((_, i) => presence[i] === "absent");
      return absentFiles.length > 0 ? { absentFiles } : {};
    };
    let loaded: LoadedSource<unknown>;
    try {
      loaded = this.load(source);
    } catch (error) {
      return { state: "failed", reason: reasonOf(error), ...absentIn(this.presenceOfEach(source)) };
    }
    const { records, counts, missingFields, presence } = loaded;
    const absent = absentIn(presence);
    // The other tools treat such a file as one without records.
    const unopened = presence.find((found) => found instanceof FileError);
    if (unopened) return { state: "failed", reason: reasonOf(unopened), ...absent };
    if (absent.absentFiles?.length === files.length) return { state: "absent", ...absent };
    const content: EventsDescribed = { kind: "events", events: records.length, timeRange: timeRangeOf(records), unusable: counts, missingFields };
    return { state: "read", scopes: await this.scopes(source), content, ...absent };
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

  async fingerprint(source: EvidenceSource): Promise<string> {
    this.load(source);
    return this.fingerprints[source]!;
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

  selectClasses(query: EventQuery, mode?: AggregationMode): ClassSelection {
    return selectClasses(query, mode);
  }

  /** The records of a source that match, in its order. */
  private matching<S extends SearchedName>(name: S, query: EventQuery, w: TimeWindow): StoredRecord<Values[S]>[] {
    // The compiler cannot follow that both tables have the same values for a name.
    const source = SEARCHED[name] as unknown as SearchedSource<Values[S]>;
    return this.load(name).records.filter((record) => isMatch(source, record, query, w));
  }

  async searchEvents(query: EventQuery): Promise<Found<ActivityEvent>> {
    const w = resolveWindow(query);
    const found = selectClasses(query).sources.flatMap((name) => this.matching(name, query, w).map((record) => ({ name, time: record.time, record })));
    // The sort keeps the order of events of the same moment: that of the sources, and then of the files.
    found.sort(byMoment);
    return partOf(found, query, ({ name, record }) => SEARCHED[name].toEvent(record.open()));
  }

  async aggregateEvents(
    mode: AggregationMode,
    query: EventQuery,
    statusOf: (source: EvidenceSource, scope: EvidenceScope) => ScopeStatus,
  ): Promise<AggregationBucket[]> {
    const w = resolveWindow(query);
    const groups = new Map<string, { bucket: AggregationBucket; sources: Partial<Record<EvidenceSource, number>> }>();
    for (const name of selectClasses(query, mode).sources) {
      // Equal scopes share one object in each file, so each status is worked out once. The same
      // scope can have another status in another source.
      const statuses = new Map<EvidenceScope, ScopeStatus>();
      for (const { scope, values } of this.matching(name, query, w)) {
        const shown = (values.groups as Partial<Record<AggregationMode, Shown>>)[mode];
        // A source whose class lacks the field is not selected, so this is only for the compiler.
        if (!shown) continue;
        const { value: key, gap } = shown;
        // A gap and a log that holds the same words are two groups.
        const id = `${gap ?? "value"} ${key}`;
        const group = groups.get(id) ?? { bucket: { key, count: 0, ...(gap && { gap }) }, sources: {} };
        const { bucket, sources } = group;
        bucket.count++;
        sources[name] = (sources[name] ?? 0) + 1;
        const status = statuses.get(scope) ?? statusOf(name, scope);
        statuses.set(scope, status);
        if (status === "outOfScope" || status === "blocked") bucket[status] = (bucket[status] ?? 0) + 1;
        groups.set(id, group);
      }
    }
    return [...groups.values()]
      .map(({ bucket, sources }) => (Object.keys(sources).length > 1 ? { ...bucket, sources } : bucket))
      .sort((a, b) => b.count - a.count);
  }

  async listFindings(query: FindingQuery = {}): Promise<{ total: number; unknownSeverityLeftOut: number; matched: number; findings: SecurityFinding[] }> {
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
    const { matched, records } = partOf(filtered, query, (r) => toFinding(r.open()));
    return { total: all.length, unknownSeverityLeftOut, matched, findings: records };
  }

  private loadState(): Record<string, unknown> {
    if (this.state) return this.state;
    const p = join(this.bundleRoot, STATE_FILE);
    this.statePresence = presenceOf(p);
    if (!existsSync(p)) return (this.state = {});
    let written: string;
    try {
      written = readFileSync(p, "utf-8");
    } catch (error) {
      throw new FileError(STATE_FILE, error);
    }
    try {
      this.state = JSON.parse(written) as Record<string, unknown>;
    } catch {
      // The message of the parser quotes the file, so it is not passed on.
      throw new EvidenceError(`${STATE_FILE} is not valid JSON.`);
    }
    return this.state;
  }

  private async describeState(): Promise<SourceDescription> {
    try {
      const state: unknown = this.loadState();
      if (this.statePresence === "absent") return { state: "absent", absentFiles: [STATE_FILE] };
      // The other tools treat such a file as one without records.
      if (this.statePresence instanceof FileError) throw this.statePresence;
      return { state: "read", content: this.snapshotOf(state), scopes: await this.scopes("accountState") };
    } catch (error) {
      return { state: "failed", reason: reasonOf(error) };
    }
  }

  /** Throws when a part of the snapshot is not what it has to be. The reason names only keys that this code knows. */
  private snapshotOf(state: unknown): SnapshotDescribed {
    if (!isFields(state)) throw new EvidenceError(`${STATE_FILE} is not a JSON object.`);
    const types: { type: ResourceType; records: number }[] = [];
    for (const type of RESOURCE_TYPES) {
      const key = KIND_OF[type];
      const value = get(state, key);
      if (value === undefined || value === null) continue;
      const records = recordsUnder(value);
      if (!records) throw new EvidenceError(`${STATE_FILE}: "${key}" is neither a list nor an object.`);
      if (!records.every(isFields)) throw new EvidenceError(`${STATE_FILE}: an item of "${key}" is not an object.`);
      types.push({ type, records: records.length });
    }
    const known = new Set(Object.values(KIND_OF));
    const others = Object.entries(state).filter(([key]) => !known.has(key));
    return {
      kind: "snapshot",
      records: types.reduce((sum, { records }) => sum + records, 0),
      types,
      unknownKind: others.reduce((sum, [, value]) => sum + (recordsUnder(value)?.length ?? 0), 0),
    };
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

  async searchDnsQueries(query: LogQuery): Promise<Found<DnsQuery>> {
    const w = resolveWindow(query);
    const needle = query.contains?.toLowerCase();
    const out = this.load("dns").records.filter(
      ({ time, values: v }) =>
        inWindow(time, w) &&
        (!query.sourceIP || isDnsSource(v, query.sourceIP)) &&
        (!needle || v.queryName.toLowerCase().includes(needle)),
    );
    return partOf(out, query, (r) => toDnsQuery(r.open()));
  }

  async searchFlowLogs(query: LogQuery): Promise<Found<FlowLog>> {
    const w = resolveWindow(query);
    const needle = query.contains?.toLowerCase();
    const out = this.load("flowLogs").records.filter(
      ({ time, values: v }) =>
        inWindow(time, w) &&
        (!query.sourceIP || isFlowEnd(v, query.sourceIP)) &&
        (!query.action || v.action.toUpperCase() === query.action.toUpperCase()) &&
        (!needle || flowText(v).toLowerCase().includes(needle)),
    );
    return partOf(out, query, (r) => toFlowLog(r.open()));
  }

  async searchS3AccessLogs(query: LogQuery): Promise<Found<S3AccessLog>> {
    const w = resolveWindow(query);
    const needle = query.contains?.toLowerCase();
    const out = this.load("s3Access").records.filter(
      ({ time, values: v }) =>
        inWindow(time, w) &&
        (!query.sourceIP || isS3Source(v, query.sourceIP)) &&
        (!query.errorsOnly || v.failed) &&
        (!needle || `${v.bucket} ${v.key} ${v.operation}`.toLowerCase().includes(needle)),
    );
    return partOf(out, query, (r) => toS3AccessLog(r.open()));
  }
}
