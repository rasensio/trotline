/**
 * Local-bundle evidence backend.
 *
 * Reads an evidence bundle (the bundled sample, or logs you export yourself) and
 * answers investigation queries entirely offline. It requires no AWS
 * credentials and makes no network calls.
 *
 * A bundle with a manifest holds the files that the manifest lists: see bundle-manifest.ts.
 * Expected layout of a bundle without one (paths relative to the bundle root):
 *   cloudtrail-mgmt.jsonl    one CloudTrail management event per line
 *   cloudtrail-data.jsonl    one CloudTrail data event per line       (optional)
 *   findings.json            array of GuardDuty-style findings          (optional)
 *   account-state.json       resource/identity snapshot                 (optional)
 *   dns-queries.jsonl        Route 53 Resolver query-log records        (optional)
 *   flow-logs.jsonl          VPC Flow Log records                       (optional)
 *   s3-access.jsonl          S3 server access log records               (optional)
 *
 * JSONL records are the raw JSON that AWS writes, or OCSF events when a manifest says so. Every record becomes an OCSF event, and
 * filters, groups and order read the events. Answers are written back in the AWS shape.
 */

import { createHash } from "node:crypto";
import { accessSync, existsSync, lstatSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { RESOURCE_TYPES, SCOPED_SOURCES, scopeKey } from "../types.js";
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
  FromSource,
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
import { identityOf, isThere, placeInside, readManifest, shownPath, type ManifestFile } from "../bundle-manifest.js";
import type { Kind } from "../event-classes.js";
import { get, isFields } from "../fields.js";
import type { ScopeStatus } from "../scope-policy.js";
import { DEFAULT_LIMIT } from "../paging.js";
import { levelOf } from "../severity.js";
import { resolveWindow, inWindow, type TimeWindow } from "../time-window.js";
import type { Shown, ValuesOf } from "./filter-values.js";
import { EvidenceError, FileError, codeOf, reasonOf } from "./load-errors.js";
import { formatOf, nothing, sumMissing, type LoadedFile, type Shapes, type StoredRecord, type UnusableCounts } from "./records.js";
import { flowText, isDnsSource, isFlowEnd, isMatch, isS3Source, lacks, selectClasses, type Holder } from "./searched-sources.js";
import { SOURCES, STATE_FILE, inSearchOrder, kindsOf, needsManifest, type Sources } from "./sources.js";

/** Events without a usable time come first. */
const byMoment = ({ time: a = -Infinity }: { time?: number }, { time: b = -Infinity }: { time?: number }): number => (a < b ? -1 : a > b ? 1 : 0);

/** Fixed text, so that it never quotes a record. */
const COVERAGE_NOTE =
  "These counts are for the whole source, whatever the filters. Records that could not be parsed or are of " +
  "an unknown kind are not in any answer. A time filter cannot find a record without a usable time. " +
  "Treat them as a visibility gap.";

const NOT_LOADED_NOTE =
  "`notLoaded` names files that could not be loaded. None of their records is in any answer, so an answer " +
  "without events does not mean that nothing happened. Treat them as a visibility gap.";

/** A bundle can have hundreds of files, and this is in every answer. */
const MAX_REASONS = 5;

/** The reasons in one text. */
function listReasons(errors: FileError[]): string {
  const more = errors.length - MAX_REASONS;
  return [...errors.slice(0, MAX_REASONS).map(reasonOf), ...(more > 0 ? [`${more} more files could not be loaded.`] : [])].join(" ");
}

/** The key of each type in account-state.json, which is the name that AWS evidence uses for it. */
export const KIND_OF: Record<ResourceType, string> = {
  user: "iam-users",
  credential: "iam-access-keys",
  role: "iam-roles",
  host: "ec2-instances",
  "data-store": "s3-buckets",
};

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

/** A file of a source, wherever its name comes from. */
interface BundleFile {
  /** Relative to the bundle folder. It is in the ID of each record, and in answers. */
  name: string;
  /** As a message names it. A name from a manifest is quoted, and a fixed name is not. */
  shown: string;
  /** For the records that name none. "unknown" without a manifest. */
  scope: EvidenceScope;
  fromManifest: boolean;
}

/** "absent" is a file that is not there. One that is there and cannot be opened is an error. */
type Presence = "there" | "absent" | FileError;

/** The message of Node.js holds the folder. For the fixed names, the tools have always passed it on. */
function failureOf({ shown, fromManifest }: BundleFile, error: unknown): FileError {
  const failure = new FileError(shown, error);
  return fromManifest ? new FileError(shown, new EvidenceError(reasonOf(failure))) : failure;
}

/** A source with the files that it was loaded from. */
interface LoadedSource extends LoadedFile {
  /** As they were at loading, because the answers come from memory. In the order of the files. */
  presence: Presence[];
  /** Of a source that needs a manifest: the files that gave nothing, because they were refused or could not be opened. */
  notLoaded: FileError[];
}

/** A record of one kind, with the source that it is from. */
interface RecordOf<K extends Kind> {
  name: EvidenceSource;
  record: StoredRecord<ValuesOf<K>>;
}

/** What one file holds of the resource snapshot. */
interface LoadedState {
  file: BundleFile;
  presence: Presence;
  content: Record<string, unknown>;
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

/** As `SnapshotDescribed`. A file always says everything. */
interface Snapshot extends SnapshotDescribed {
  records: number;
  types: { type: ResourceType; records: number }[];
  unknownKind: number;
}

/** The files of a snapshot as one. A type is there when any of them has it. */
function joined(parts: Snapshot[]): Snapshot {
  const sum = (counts: number[]) => counts.reduce((total, count) => total + count, 0);
  const types = RESOURCE_TYPES.flatMap((type) => {
    const found = parts.flatMap((part) => part.types.filter((there) => there.type === type));
    return found.length > 0 ? [{ type, records: sum(found.map(({ records }) => records)) }] : [];
  });
  return { kind: "snapshot", records: sum(parts.map(({ records }) => records)), types, unknownKind: sum(parts.map(({ unknownKind }) => unknownKind)) };
}

/** Whether the manifest lists a file, also under the name of a link to it. */
function listedIn(bundleRoot: string, manifest: ManifestFile[]): (file: string) => boolean {
  const paths = new Set(manifest.map(({ path }) => path));
  const identities = new Set(manifest.map(({ path }) => identityOf(join(bundleRoot, path))));
  return (file) => {
    const identity = identityOf(join(bundleRoot, file));
    return paths.has(file) || (identity !== undefined && identities.has(identity));
  };
}

export class LocalBundleBackend implements EvidenceBackend {
  readonly name: string;
  private readonly loaded: { [S in EvidenceSource]?: LoadedSource } = {};
  private readonly fingerprints: { [S in EvidenceSource]?: string } = {};
  /** The records of the loaded sources, by ID, with the source that each one is from. */
  private readonly byId = new Map<string, { source: EvidenceSource; record: StoredRecord }>();
  private states: LoadedState[] | undefined;
  private readonly files: Record<ScopedSource, BundleFile[]>;
  /** The files with a fixed name that are there, and that the manifest does not list. */
  private readonly notListed: Record<ScopedSource, string[]>;
  /** The sources that can hold events, in the order in which events of the same moment are returned. */
  private readonly holders: readonly Holder[];

  /** Throws when the bundle has a manifest that is wrong. Reads no evidence. Only tests give other sources. */
  constructor(
    private readonly bundleRoot: string,
    private readonly sources: Sources = SOURCES,
  ) {
    this.name = `local-bundle:${bundleRoot}`;
    const manifest = readManifest(bundleRoot);
    const fixed = (name: ScopedSource) => (name === "accountState" ? [STATE_FILE] : sources[name].fixedFiles);
    const ofEach = <T>(make: (name: ScopedSource) => T) => Object.fromEntries(SCOPED_SOURCES.map((name) => [name, make(name)])) as Record<ScopedSource, T>;
    this.files = ofEach((name) =>
      manifest
        ? manifest.filter(({ source }) => source === name).map(({ path, scope }) => ({ name: path, shown: shownPath(path), scope, fromManifest: true }))
        : fixed(name).map((file) => ({ name: file, shown: file, scope: "unknown", fromManifest: false })),
    );
    const isListed = listedIn(bundleRoot, manifest ?? []);
    this.notListed = ofEach((name) => (manifest ? fixed(name).filter((file) => isThere(join(bundleRoot, file)) && !isListed(file)) : []));
    this.holders = inSearchOrder(sources)
      .filter((name) => !needsManifest(sources[name]) || this.files[name].length > 0)
      .map((name) => ({ name, kinds: kindsOf(sources[name]) }));
  }

  /**
   * Reads the files of a source once. A file that cannot be loaded makes the source fail. In a source
   * that needs a manifest it does not: that source is in every search, so one such file would leave
   * the analyst without an answer from any source. `coverage` names it in each answer instead.
   */
  private load(name: EvidenceSource): LoadedSource {
    const known = this.loaded[name];
    if (known) return known;
    const { load, format } = this.sources[name];
    const files = this.files[name];
    const presence = this.presenceOfEach(name);
    const notLoaded: FileError[] = [];
    const parts = files.map((file, i) => {
      try {
        const part = load(this.pathOf(file), format, file);
        // Such a file gives no records and no error.
        const unopened = presence[i];
        if (unopened instanceof FileError && needsManifest(this.sources[name])) notLoaded.push(unopened);
        return part;
      } catch (error) {
        const failure = failureOf(file, error);
        if (!needsManifest(this.sources[name])) throw failure;
        notLoaded.push(failure);
        return nothing();
      }
    });
    const records = parts.flatMap((part) => part.records);
    // Several files are one log. Groups with equal counts are in the order of their first event.
    if (files.length > 1) records.sort(byMoment);
    const ids = createHash("sha256");
    for (const record of records) {
      ids.update(record.id);
      if (this.byId.has(record.id)) throw new EvidenceError("Two records have the same ID. This is a fault in the tool server.");
      this.byId.set(record.id, { source: name, record });
    }
    const sum = (count: keyof UnusableCounts) => parts.reduce((total, part) => total + part.counts[count], 0);
    const counts = { notParsed: sum("notParsed"), unknownKind: sum("unknownKind"), noUsableTime: sum("noUsableTime") };
    const scopes = mergeScopes(parts.flatMap((part) => part.scopes));
    const missingFields = sumMissing(format, parts.flatMap((part) => part.missingFields));
    const all: LoadedSource = { records, counts, scopes, missingFields, presence, notLoaded };
    this.loaded[name] = all;
    this.fingerprints[name] = ids.digest("hex");
    return all;
  }

  /**
   * Where to open a file. The place of a listed one is worked out again each time, just before it is
   * opened, so that a link which was changed after the start is noticed.
   */
  private pathOf({ name, shown, fromManifest }: BundleFile): string {
    if (!fromManifest) return join(this.bundleRoot, name);
    const place = placeInside(this.bundleRoot, name);
    // Reading a pipe would never end.
    if (isThere(place) && !statSync(place).isFile()) throw new EvidenceError(`${shown} is not a file.`);
    return place;
  }

  /** `existsSync` alone cannot tell a file that is not there from one that cannot be opened. */
  private presenceOf(file: BundleFile): Presence {
    try {
      const path = this.pathOf(file);
      try {
        lstatSync(path);
      } catch (error) {
        if (codeOf(error) === "ENOENT") return "absent";
        throw error;
      }
      // This fails for a link to nothing.
      accessSync(path);
      return "there";
    } catch (error) {
      return failureOf(file, error);
    }
  }

  private presenceOfEach(name: ScopedSource): Presence[] {
    return this.files[name].map((file) => this.presenceOf(file));
  }

  /** What `list_sources` says about the files of a source. `presence` is in their order. */
  private aboutFiles(name: ScopedSource, presence: Presence[]): Pick<SourceDescription, "absentFiles" | "notListedFiles" | "scopeFromManifest"> {
    const absentFiles = this.files[name].filter((_, i) => presence[i] === "absent").map((file) => file.name);
    const notListedFiles = this.notListed[name];
    const scopeFromManifest = this.files[name].filter(({ scope }) => scope !== "unknown").map((file) => file.name);
    return {
      ...(absentFiles.length > 0 && { absentFiles }),
      ...(notListedFiles.length > 0 && { notListedFiles }),
      ...(scopeFromManifest.length > 0 && { scopeFromManifest }),
    };
  }

  async describeSource(source: ScopedSource): Promise<SourceDescription> {
    if (source === "accountState") return this.describeState();
    let loaded: LoadedSource;
    try {
      loaded = this.load(source);
    } catch (error) {
      return { state: "failed", reason: reasonOf(error), ...this.aboutFiles(source, this.presenceOfEach(source)) };
    }
    const { records, counts, missingFields, presence, notLoaded } = loaded;
    const about = this.aboutFiles(source, presence);
    if (notLoaded.length > 0) return { state: "failed", reason: listReasons(notLoaded), ...about };
    // The other tools treat such a file as one without records.
    const unopened = presence.find((found) => found instanceof FileError);
    if (unopened) return { state: "failed", reason: reasonOf(unopened), ...about };
    if (presence.every((found) => found === "absent")) return { state: "absent", ...about };
    const content: EventsDescribed = { kind: "events", events: records.length, timeRange: timeRangeOf(records), unusable: counts, missingFields };
    return { state: "read", scopes: await this.scopes(source), content, ...about };
  }

  async coverage(source: EvidenceSource): Promise<EvidenceCoverage> {
    const { counts, notLoaded } = this.load(source);
    const isCounted = Object.values(counts).some((count) => count > 0);
    if (notLoaded.length === 0) return isCounted ? { complete: false, ...counts, note: COVERAGE_NOTE } : { complete: true };
    const note = isCounted ? `${NOT_LOADED_NOTE} ${COVERAGE_NOTE}` : NOT_LOADED_NOTE;
    return { complete: false, notLoaded: listReasons(notLoaded), ...(isCounted && counts), note };
  }

  async scopes(source: ScopedSource): Promise<ScopeCount[]> {
    if (source !== "accountState") return this.load(source).scopes;
    // No record of the snapshot names its account. An ARN in it can be that of something else.
    const counts = this.files.accountState.map(({ scope }) => ({ scope, records: 0 }));
    for (const type of RESOURCE_TYPES) for (const { fileIndex } of this.itemsOf(KIND_OF[type])) counts[fileIndex].records++;
    return mergeScopes(counts.filter(({ records }) => records > 0));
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

  sourcesOf(kind: Exclude<Kind, "calls">): EvidenceSource[] {
    return this.holders.filter(({ kinds }) => kinds.includes(kind)).map(({ name }) => name);
  }

  selectClasses(query: EventQuery, mode?: AggregationMode): ClassSelection {
    const { sources, notSearched } = selectClasses(this.holders, query, mode);
    return { sources, notSearched };
  }

  /** The records of a source that match, in its order. */
  private matching(name: EvidenceSource, query: EventQuery, w: TimeWindow, kinds: ReadonlySet<Kind>): StoredRecord[] {
    return this.load(name).records.filter((record) => isMatch(record, query, w, kinds));
  }

  /** The records of one kind that pass, of every source that can hold it. One source keeps its order, and several are in the order of time. */
  private recordsOf<K extends Exclude<Kind, "calls">>(kind: K, passes: (record: StoredRecord<ValuesOf<K>>) => boolean): RecordOf<K>[] {
    const isOfKind = (record: StoredRecord): record is StoredRecord<ValuesOf<K>> => record.values.kind === kind;
    const names = this.sourcesOf(kind);
    const found = names.flatMap((name) => this.load(name).records.filter(isOfKind).filter(passes).map((record) => ({ name, record })));
    return names.length > 1 ? found.sort((a, b) => byMoment(a.record, b.record)) : found;
  }

  /** How the tool of a kind returns the records of a source. */
  private ownShape<K extends Exclude<Kind, "calls">>(name: EvidenceSource, kind: K): Shapes[K] {
    return formatOf(this.sources[name].format, kind).shape;
  }

  async searchEvents(query: EventQuery): Promise<Found<ActivityEvent>> {
    const w = resolveWindow(query);
    const { sources, kinds } = selectClasses(this.holders, query);
    const found = sources.flatMap((name) => this.matching(name, query, w, kinds).map((record) => ({ name, time: record.time, record })));
    // The sort keeps the order of events of the same moment: that of the sources, and then of the files.
    found.sort(byMoment);
    return partOf(found, query, ({ name, record }) => {
      const { kind } = record.values;
      if (kind === "findings") throw new EvidenceError("A finding is no event of a class. This is a fault in the tool server.");
      return formatOf(this.sources[name].format, kind).shape.event(record.open());
    });
  }

  async aggregateEvents(
    mode: AggregationMode,
    query: EventQuery,
    statusOf: (source: EvidenceSource, scope: EvidenceScope) => ScopeStatus,
  ): Promise<AggregationBucket[]> {
    const w = resolveWindow(query);
    const groups = new Map<string, { bucket: AggregationBucket; sources: Partial<Record<EvidenceSource, number>> }>();
    const { sources: searched, kinds } = selectClasses(this.holders, query, mode);
    for (const name of searched) {
      // Equal scopes share one object in each file, so each status is worked out once. The same
      // scope can have another status in another source.
      const statuses = new Map<EvidenceScope, ScopeStatus>();
      for (const { scope, values } of this.matching(name, query, w, kinds)) {
        if (values.kind === "findings") continue;
        const shown = (values.groups as Partial<Record<AggregationMode, Shown>>)[mode];
        // A kind that lacks the field is not selected, so this is only for the compiler.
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

  async listFindings(query: FindingQuery = {}): Promise<{ total: number; unknownSeverityLeftOut: number; matched: number; findings: FromSource<SecurityFinding>[] }> {
    const { type, minSeverity, resourceType, region } = query;
    const needle = query.contains?.toLowerCase();
    const all = this.recordsOf("findings", ({ values: v }) => !region || v.region === region || lacks(region, v.regionNotProvided));
    const matching = all.filter(
      ({ record: { values: v } }) =>
        (!type || v.type.toLowerCase().includes(type.toLowerCase())) &&
        (!resourceType || (v.resourceType ?? "").toLowerCase().includes(resourceType.toLowerCase())) &&
        (!needle || `${v.type} ${v.title} ${v.description}`.toLowerCase().includes(needle)),
    );
    const lowest = minSeverity === undefined ? 0 : levelOf(minSeverity);
    const filtered = matching.filter(({ record }) => record.values.level >= lowest);
    // Highest first, so the most important alerts surface at the top.
    filtered.sort(({ record: { values: a } }, { record: { values: b } }) => b.level - a.level || b.score - a.score);
    const unknownSeverityLeftOut = lowest > 0 ? matching.filter(({ record }) => record.values.level === 0).length : 0;
    const { matched, records } = partOf(filtered, query, ({ name, record }) => ({ ...this.ownShape(name, "findings").own(record.open()), source: name }));
    return { total: all.length, unknownSeverityLeftOut, matched, findings: records };
  }

  private loadStates(): LoadedState[] {
    this.states ??= this.files.accountState.map((file) => ({ file, presence: this.presenceOf(file), content: this.readState(file) }));
    return this.states;
  }

  private readState(file: BundleFile): Record<string, unknown> {
    let written: string;
    try {
      const path = this.pathOf(file);
      if (!existsSync(path)) return {};
      written = readFileSync(path, "utf-8");
    } catch (error) {
      throw failureOf(file, error);
    }
    try {
      return JSON.parse(written) as Record<string, unknown>;
    } catch {
      // The message of the parser quotes the file, so it is not passed on.
      throw new EvidenceError(`${file.shown} is not valid JSON.`);
    }
  }

  private async describeState(): Promise<SourceDescription> {
    try {
      const states = this.loadStates();
      const presence = states.map((state) => state.presence);
      const about = this.aboutFiles("accountState", presence);
      if (presence.every((found) => found === "absent")) return { state: "absent", ...about };
      // The other tools treat such a file as one without records.
      const unopened = presence.find((found) => found instanceof FileError);
      if (unopened) throw unopened;
      return { state: "read", content: joined(states.map(({ file, content }) => this.snapshotOf(file.shown, content))), scopes: await this.scopes("accountState"), ...about };
    } catch (error) {
      return { state: "failed", reason: reasonOf(error), ...this.aboutFiles("accountState", this.presenceOfEach("accountState")) };
    }
  }

  /** Throws when a part of the snapshot is not what it has to be. The reason names only keys that this code knows. */
  private snapshotOf(file: string, state: unknown): Snapshot {
    if (!isFields(state)) throw new EvidenceError(`${file} is not a JSON object.`);
    const types: { type: ResourceType; records: number }[] = [];
    for (const type of RESOURCE_TYPES) {
      const key = KIND_OF[type];
      const value = get(state, key);
      if (value === undefined || value === null) continue;
      const records = recordsUnder(value);
      if (!records) throw new EvidenceError(`${file}: "${key}" is neither a list nor an object.`);
      if (!records.every(isFields)) throw new EvidenceError(`${file}: an item of "${key}" is not an object.`);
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
  private itemsOf(kind: string): { fileIndex: number; item: Record<string, unknown> }[] {
    // Each file is expected to be keyed by resource family, each an
    // array of { id, region?, attributes... } or a plain object map.
    return this.loadStates().flatMap(({ content }, fileIndex) => {
      const raw = content[kind];
      if (!raw) return [];
      const items: Record<string, unknown>[] = Array.isArray(raw) ? raw : Object.entries(raw).map(([id, v]) => ({ id, ...(v as object) }));
      return items.map((item) => ({ fileIndex, item }));
    });
  }

  async queryState(
    type: ResourceType,
    selector?: string,
    _region?: string,
  ): Promise<ResourceRecord[]> {
    const kind = KIND_OF[type];
    const list: ResourceRecord[] = [];
    for (const { fileIndex, item } of this.itemsOf(kind)) {
      const id = String(item.id ?? item.name ?? "");
      if (selector && id !== selector) continue;
      list.push({
        scope: this.files.accountState[fileIndex].scope,
        type,
        kind,
        id,
        region: (item.region as string) ?? null,
        attributes: item,
      });
    }
    return list;
  }

  async searchDnsQueries(query: LogQuery): Promise<Found<FromSource<DnsQuery>>> {
    const w = resolveWindow(query);
    const needle = query.contains?.toLowerCase();
    const out = this.recordsOf(
      "dnsLookups",
      ({ time, values: v }) =>
        inWindow(time, w) &&
        (!query.sourceIP || isDnsSource(v, query.sourceIP)) &&
        (!needle || v.queryName.toLowerCase().includes(needle)),
    );
    return partOf(out, query, ({ name, record }) => ({ ...this.ownShape(name, "dnsLookups").own(record.open()), source: name }));
  }

  async searchFlowLogs(query: LogQuery): Promise<Found<FromSource<FlowLog>>> {
    const w = resolveWindow(query);
    const needle = query.contains?.toLowerCase();
    const out = this.recordsOf(
      "connections",
      ({ time, values: v }) =>
        inWindow(time, w) &&
        (!query.sourceIP || isFlowEnd(v, query.sourceIP)) &&
        (!query.action || v.action.toUpperCase() === query.action.toUpperCase()) &&
        (!needle || flowText(v).toLowerCase().includes(needle)),
    );
    return partOf(out, query, ({ name, record }) => ({ ...this.ownShape(name, "connections").own(record.open()), source: name }));
  }

  async searchS3AccessLogs(query: LogQuery): Promise<Found<FromSource<S3AccessLog>>> {
    const w = resolveWindow(query);
    const needle = query.contains?.toLowerCase();
    const out = this.recordsOf(
      "dataAccess",
      ({ time, values: v }) =>
        inWindow(time, w) &&
        (!query.sourceIP || isS3Source(v, query.sourceIP)) &&
        (!query.errorsOnly || v.failed) &&
        (!needle || `${v.bucket} ${v.key} ${v.operation}`.toLowerCase().includes(needle)),
    );
    return partOf(out, query, ({ name, record }) => ({ ...this.ownShape(name, "dataAccess").own(record.open()), source: name }));
  }
}
