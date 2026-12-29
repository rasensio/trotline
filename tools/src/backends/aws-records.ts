/**
 * Loads exported AWS records as OCSF events, ready to filter.
 *
 * The event of a record is large, so it is not kept: the record keeps the values that filters
 * read, and its text. The event is made again when the record is returned.
 *
 * Record content is untrusted. An error names the file and the place, and never quotes it.
 */

import { createHash } from "node:crypto";
import { closeSync, existsSync, openSync, readFileSync, readSync } from "node:fs";
import { basename } from "node:path";
import { cloudTrail } from "../aws/cloudtrail.js";
import { resolverDns } from "../aws/dns.js";
import { isFields, text, type Fields } from "../aws/fields.js";
import { vpcFlowLogs } from "../aws/flow-logs.js";
import { guardDuty } from "../aws/guardduty.js";
import { s3Access } from "../aws/s3-access.js";
import { normalizeRecord, type NormalizedEvent, type Normalizer } from "../normalizer.js";
import type { OcsfEvent } from "../ocsf/types.js";
import type { EvidenceScope, Gap, MissingField, ScopeCount } from "../types.js";
import {
  cloudTrailValues,
  dnsValues,
  findingValues,
  flowValues,
  once,
  s3Values,
  type CloudTrailValues,
  type DnsValues,
  type FindingValues,
  type FlowValues,
  type Once,
  type S3Values,
} from "./filter-values.js";
import {
  CLOUDTRAIL_FIELDS,
  CONNECTION_FIELDS,
  DATA_ACCESS_FIELDS,
  DNS_LOOKUP_FIELDS,
  FINDING_FIELDS,
  readField,
  type ReturnedField,
} from "./gaps.js";
import { EvidenceError } from "./load-errors.js";

/** One record of the evidence, with its event. */
export interface LoadedRecord {
  /** Different for every record of a bundle, and the same each time the evidence is loaded. */
  id: string;
  /** The record exactly as the source wrote it, without white space around it. */
  original: string;
  /** Name of the file it is in, without the folder. */
  file: string;
  /**
   * When `time` is undefined, this was made from a copy of the record with a stand-in time. Then
   * every time in it is invented, also `metadata.original_time`, `raw_data` holds the copy, and
   * `missing` does not list the time. Such an event must not leave the backend: read `time`,
   * `timeText` and `raw` instead.
   */
  event: OcsfEvent;
  missing: ReadonlySet<string>;
  /** Milliseconds since 1970; undefined when the record has no usable time. */
  time: number | undefined;
  /** The time as the record wrote it, "" when it has none. */
  timeText: string;
  /** What the record itself says about where it comes from. */
  scope: EvidenceScope;
  /** The parsed original. */
  raw: Fields;
}

/** Records that an answer cannot show, or that a time filter cannot find. */
export interface UnusableCounts {
  /** Not JSON, or not an object. */
  notParsed: number;
  unknownKind: number;
  /** These are loaded too. */
  noUsableTime: number;
}

export interface LoadedFile<V> {
  records: StoredRecord<V>[];
  counts: UnusableCounts;
  /** The scopes of all records that are JSON objects, also of those of an unknown kind. Each spelling is one entry. */
  scopes: ScopeCount[];
  /** Only the fields that at least one record lacks, in the order of `gapFields`. */
  missingFields: MissingField[];
}

export interface AwsSource<V = unknown> {
  normalizer: Normalizer;
  /** What filters, groups and order read. */
  valuesOf(record: LoadedRecord, once: Once): V;
  /** A copy of the record with a stand-in time. */
  withStandInTime(raw: Fields): Fields;
  timeTextOf(raw: Fields): string;
  /** The fields whose gaps are counted, under the names of evidence_search, or of list_findings. */
  gapFields: Record<string, ReturnedField>;
}

const STAND_IN = "1970-01-01T00:00:00Z";

/** A source whose records have one time, in one field. */
const timedBy = <V>(
  normalizer: Normalizer,
  field: string,
  valuesOf: AwsSource<V>["valuesOf"],
  gapFields: AwsSource["gapFields"],
): AwsSource<V> => ({
  normalizer,
  valuesOf,
  gapFields,
  withStandInTime: (raw) => ({ ...raw, [field]: STAND_IN }),
  timeTextOf: (raw) => text(raw[field]) ?? "",
});

/** A finding can have two times, in either of two spellings. This one is read first. */
export const GUARDDUTY: AwsSource<FindingValues> = {
  normalizer: guardDuty,
  valuesOf: findingValues,
  gapFields: FINDING_FIELDS,
  withStandInTime: (raw) => ({ ...raw, createdAt: STAND_IN }),
  timeTextOf: (raw) => text(raw.createdAt) ?? text(raw.CreatedAt) ?? "",
};
export const CLOUDTRAIL = timedBy<CloudTrailValues>(cloudTrail, "eventTime", cloudTrailValues, CLOUDTRAIL_FIELDS);
export const RESOLVER_DNS = timedBy<DnsValues>(resolverDns, "query_timestamp", dnsValues, DNS_LOOKUP_FIELDS);
export const FLOW_LOGS = timedBy<FlowValues>(vpcFlowLogs, "start", flowValues, CONNECTION_FIELDS);
export const S3_ACCESS = timedBy<S3Values>(s3Access, "time", s3Values, DATA_ACCESS_FIELDS);

/** What an event and its record say, before the record has its place in a file. */
type ReadRecord = Omit<LoadedRecord, "id" | "original" | "file">;

/** No answer holds a record of an unknown kind, but its scope is counted. */
interface UnknownKind {
  unknownKind: true;
  scope: EvidenceScope;
}

/**
 * Read one record. `asGiven` turns it into what the normalizer takes. Returns undefined when
 * the normalizer fails on it, whatever its time.
 */
function readRecord(
  raw: Fields,
  given: unknown,
  source: AwsSource,
  asGiven: (raw: Fields) => unknown,
): ReadRecord | UnknownKind | undefined {
  // Nothing here knows which account a record without one belongs to, so it is not guessed.
  const convert = (record: unknown): (NormalizedEvent & { scope: EvidenceScope }) | UnknownKind | undefined => {
    const result = normalizeRecord(source.normalizer, record, { scope: "unknown" });
    const { scope } = result;
    if (result.outcome === "unclassified") return { unknownKind: true, scope };
    return result.outcome === "converted" ? { ...result.events[0], scope } : undefined;
  };
  const converted = convert(given);
  if (converted && "unknownKind" in converted) return converted;
  if (converted) {
    const { event, missing, scope } = converted;
    return { event, missing: new Set(missing), time: event.time, timeText: event.metadata.original_time ?? "", scope, raw };
  }
  // The tools return a record without a usable time, so its other fields are still needed.
  const timeless = convert(asGiven(source.withStandInTime(raw)));
  if (!timeless || "unknownKind" in timeless) return timeless;
  const { event, missing, scope } = timeless;
  return { event, missing: new Set(missing), time: undefined, timeText: source.timeTextOf(raw), scope, raw };
}

/** Skipping the record would hide evidence, so a fault of a normalizer stops the search. */
function fault(file: string, place: string): Error {
  return new EvidenceError(`${file}, ${place}: the record could not be converted. This is a fault in the tool server.`);
}

/**
 * The position is not part of the ID, because it changes when records are added before this
 * one. `sameBefore` counts the records with the same text before it in the file. The text comes
 * last: the other two parts hold no line break, so no two records give the same input.
 */
function idOf(file: string, sameBefore: number, original: string): string {
  return createHash("sha256").update(`${file}\n${sameBefore}\n${original}`).digest("hex").slice(0, 32);
}

/** Where the text of a record is. It stays as bytes, outside the memory that Node.js limits. */
interface Place {
  bytes: Buffer;
  start: number;
  end: number;
  /** Where it is in the file, such as "line 3". */
  name: string;
}

/** How the records of a file are read. */
interface Reader<V> {
  file: string;
  source: AwsSource<V>;
  /** Turns a parsed record, and its text, into what the normalizer takes. */
  asGiven(raw: Fields, original?: string): unknown;
}

/** This also removes a byte order mark, which JSON does not allow. */
const textAt = (bytes: Buffer, start: number, end: number): string => bytes.toString("utf8", start, end).trim();

/** One record as it is kept, ready to filter. */
export class StoredRecord<V> {
  readonly time: number | undefined;
  readonly timeText: string;
  /** Records of a file with the same scope share one object. */
  readonly scope: EvidenceScope;
  private readonly bytes: Buffer;
  private readonly start: number;
  private readonly end: number;

  constructor(
    readonly id: string,
    { time, timeText, scope }: ReadRecord,
    readonly values: V,
    { bytes, start, end }: Place,
    private readonly reader: Reader<V>,
  ) {
    this.time = time;
    this.timeText = timeText;
    this.scope = scope;
    this.bytes = bytes;
    this.start = start;
    this.end = end;
  }

  get file(): string {
    return this.reader.file;
  }

  /** The record exactly as the source wrote it, without white space around it. */
  get original(): string {
    return textAt(this.bytes, this.start, this.end);
  }

  /** The full record, made again from its text. */
  open(): LoadedRecord {
    const { id, file, original, reader } = this;
    const raw = JSON.parse(original) as Fields;
    const read = readRecord(raw, reader.asGiven(raw, original), reader.source, reader.asGiven);
    // It gave an event at loading, so this is only for the compiler.
    if (!read || "unknownKind" in read) throw fault(file, `record ${id}`);
    return { id, original, file, ...read };
  }
}

/** Adds up counts of the same fields, and leaves out the fields that no record lacks. */
export function sumMissing(gapFields: AwsSource["gapFields"], counts: MissingField[]): MissingField[] {
  return Object.keys(gapFields)
    .map((field) => {
      const same = counts.filter((count) => count.field === field);
      const sum = (gap: Gap) => same.reduce((total, count) => total + count[gap], 0);
      return { field, notProvided: sum("notProvided"), notReadable: sum("notReadable") };
    })
    .filter(({ notProvided, notReadable }) => notProvided + notReadable > 0);
}

function loadRecords<V>(places: Iterable<Place>, reader: Reader<V>): LoadedFile<V> {
  const { file, source, asGiven } = reader;
  const records: StoredRecord<V>[] = [];
  const counts: UnusableCounts = { notParsed: 0, unknownKind: 0, noUsableTime: 0 };
  /** How many records have the same text, by the ID of the first one. */
  const seen = new Map<string, number>();
  const scopes = new Map<string, ScopeCount>();
  /** Counts a record, and gives the first of all scopes that are written the same. */
  const counted = (scope: EvidenceScope): EvidenceScope => {
    const written = scope === "unknown" ? scope : `${scope.type}:${scope.id}`;
    const count = scopes.get(written) ?? { scope, records: 0 };
    count.records++;
    scopes.set(written, count);
    return count.scope;
  };
  const kept = once();
  // The event of a record is not kept, so its gaps are counted while it is here.
  const gapFields = Object.entries(source.gapFields).map(([name, field]) => ({ field, count: { field: name, notProvided: 0, notReadable: 0 } }));
  for (const place of places) {
    let original: string;
    try {
      original = textAt(place.bytes, place.start, place.end);
    } catch {
      // It is longer than the longest text that Node.js allows.
      counts.notParsed++;
      continue;
    }
    if (!original) continue;
    const raw = parse(original);
    if (!isFields(raw)) {
      counts.notParsed++;
      continue;
    }
    const read = readRecord(raw, asGiven(raw, original), source, asGiven);
    if (!read) throw fault(file, place.name);
    const scope = counted(read.scope);
    if ("unknownKind" in read) {
      counts.unknownKind++;
      continue;
    }
    if (read.time === undefined) counts.noUsableTime++;
    const first = idOf(file, 0, original);
    const sameBefore = seen.get(first) ?? 0;
    seen.set(first, sameBefore + 1);
    const id = sameBefore === 0 ? first : idOf(file, sameBefore, original);
    const record: LoadedRecord = { id, original, file, ...read };
    for (const { field, count } of gapFields) {
      const { gap } = readField(record, field);
      if (gap) count[gap]++;
    }
    records.push(new StoredRecord(id, { ...read, scope }, source.valuesOf(record, kept), place, reader));
  }
  const missingFields = sumMissing(source.gapFields, gapFields.map(({ count }) => count));
  return { records, counts, scopes: [...scopes.values()], missingFields };
}

const nothing = (): LoadedFile<never> => ({
  records: [],
  counts: { notParsed: 0, unknownKind: 0, noUsableTime: 0 },
  scopes: [],
  missingFields: [],
});

function parse(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    // The message of the parser quotes the file, so it is not passed on.
    return undefined;
  }
}

const LINE_BREAK = 0x0a;

/** A file can be larger than the longest text that Node.js allows, so it is read in parts. */
const BLOCK_SIZE = 16 * 1024 * 1024;

/** The parts of a file. Each one ends after a line break, or at the end of the file. */
function* blocksOf(path: string, blockSize: number): Iterable<Buffer> {
  const file = openSync(path, "r");
  try {
    /** The start of a line whose end was not read yet. */
    let rest = Buffer.alloc(0);
    for (;;) {
      // Twice as much for a line longer than a block, so that it is not copied too often.
      const wanted = Math.max(blockSize, rest.length);
      const block = Buffer.allocUnsafe(rest.length + wanted);
      rest.copy(block);
      const count = readSync(file, block, rest.length, wanted, null);
      if (count === 0) break;
      const filled = block.subarray(0, rest.length + count);
      const cut = filled.lastIndexOf(LINE_BREAK) + 1;
      if (cut > 0) yield filled.subarray(0, cut);
      rest = filled.subarray(cut);
    }
    if (rest.length > 0) yield rest;
  } finally {
    closeSync(file);
  }
}

/** The lines of a file. A line break is one byte, which is never part of another character. */
function* linesOf(path: string, blockSize: number): Iterable<Place> {
  let line = 1;
  for (const bytes of blocksOf(path, blockSize)) {
    for (let start = 0; start < bytes.length; line++) {
      const next = bytes.indexOf(LINE_BREAK, start);
      const end = next < 0 ? bytes.length : next;
      yield { bytes, start, end, name: `line ${line}` };
      start = end + 1;
    }
  }
}

/** Reads a file with one record per line. A missing file gives no records. Only tests give a block size. */
export function loadLines<V>(path: string, source: AwsSource<V>, blockSize = BLOCK_SIZE): LoadedFile<V> {
  if (!existsSync(path)) return nothing();
  // The normalizer takes the text. It is written again only for a copy with a stand-in time.
  const asGiven = (raw: Fields, original?: string) => original ?? JSON.stringify(raw);
  return loadRecords(linesOf(path, blockSize), { file: basename(path), source, asGiven });
}

/**
 * The text of each item of a JSON list. Writing a parsed item again would change large numbers
 * and drop repeated names. The text must be a valid JSON list, so only strings and brackets
 * matter here.
 */
export function itemTexts(list: string): string[] {
  const items: string[] = [];
  let depth = 0;
  let start = 0;
  let inString = false;
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    if (inString) {
      if (c === "\\") i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === "[" || c === "{") {
      if (++depth === 1) start = i + 1;
    } else if (c === "]" || c === "}") {
      if (--depth === 0) items.push(list.slice(start, i).trim());
    } else if (c === "," && depth === 1) {
      items.push(list.slice(start, i).trim());
      start = i + 1;
    }
  }
  // Only an empty list has an item without text.
  return items.filter((item) => item !== "");
}

/** Reads findings.json. A missing file gives no records. */
export function loadList<V>(path: string, source: AwsSource<V>): LoadedFile<V> {
  if (!existsSync(path)) return nothing();
  const file = basename(path);
  const list = readFileSync(path, "utf-8");
  const items = parse(list);
  if (!Array.isArray(items)) throw new EvidenceError(`${file} is not a valid JSON list.`);
  const originals = itemTexts(list);
  if (originals.length !== items.length) throw new EvidenceError(`${file} could not be split into items. This is a fault in the tool server.`);
  const places = originals.map((original, i) => {
    const bytes = Buffer.from(original);
    return { bytes, start: 0, end: bytes.length, name: `item ${i + 1}` };
  });
  return loadRecords(places, { file, source, asGiven: (raw) => raw });
}
