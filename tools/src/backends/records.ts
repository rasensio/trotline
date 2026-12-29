/**
 * Loads the records of any source as OCSF events, ready to filter. sources.ts names the sources.
 *
 * The event of a record is large, so it is not kept: the record keeps the values that filters
 * read, and its text. The event is made again when the record is returned.
 *
 * Record content is untrusted. An error names the file and the place, and never quotes it.
 */

import { createHash } from "node:crypto";
import { closeSync, existsSync, openSync, readFileSync, readSync, statSync } from "node:fs";
import { basename } from "node:path";
import type { Kind } from "../event-classes.js";
import { isFields, type Fields } from "../fields.js";
import { normalizeRecord, type NormalizedEvent, type Normalizer } from "../normalizer.js";
import type { OcsfEvent } from "../ocsf/types.js";
import type { ActivityEvent, DnsQuery, EvidenceScope, FlowLog, Gap, MissingField, S3AccessLog, ScopeCount, SecurityFinding } from "../types.js";
import { once, type KindValues, type Once, type ValuesOf } from "./filter-values.js";
import { readField, type ReturnedField } from "./gaps.js";
import { EvidenceError } from "./load-errors.js";

/** One record of the evidence, with its event. */
export interface LoadedRecord {
  /** Different for every record of a bundle, and the same each time the evidence is loaded. */
  id: string;
  /** The record exactly as the source wrote it, without white space around it. */
  original: string;
  /** The file it is in: its name, or its path in the manifest of the bundle. */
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
  /** Where it comes from: what the record itself says, else what the manifest states for its file. */
  scope: EvidenceScope;
  /** The parsed original. */
  raw: Fields;
}

/** Records that an answer cannot show, or that a time filter cannot find. */
export interface UnusableCounts {
  /** Not JSON, not an object, or without the version that its format needs. */
  notParsed: number;
  unknownKind: number;
  /** These are loaded too. */
  noUsableTime: number;
}

export interface LoadedFile<V extends KindValues = KindValues> {
  records: StoredRecord<V>[];
  counts: UnusableCounts;
  /** The scopes of all records that were parsed, also of those of an unknown kind. Each spelling is one entry. */
  scopes: ScopeCount[];
  /** Only the fields that at least one record lacks, in the order of `gapFields`. */
  missingFields: MissingField[];
}

/** How the records of each kind are written in an answer: in a search over all classes, and in the tool of the kind. */
export interface Shapes {
  calls: { event(record: LoadedRecord): ActivityEvent };
  dataAccess: { event(record: LoadedRecord): ActivityEvent; own(record: LoadedRecord): S3AccessLog };
  dnsLookups: { event(record: LoadedRecord): ActivityEvent; own(record: LoadedRecord): DnsQuery };
  connections: { event(record: LoadedRecord): ActivityEvent; own(record: LoadedRecord): FlowLog };
  findings: { own(record: LoadedRecord): SecurityFinding };
}

/** What a kind needs of its source. */
interface KindFormat<K extends Kind> {
  /** The fields whose gaps are counted, under the names of evidence_search, or of list_findings. */
  gapFields: Record<string, ReturnedField>;
  /** Only when the classes of the kind have a field in different places. It has the names of `gapFields`. */
  gapFieldsOf?(record: LoadedRecord): Record<string, ReturnedField>;
  shape: Shapes[K];
}

/** How the records of a source are read, filtered and returned. */
export interface SourceFormat<V extends KindValues = KindValues> {
  normalizer: Normalizer;
  /**
   * Runs before the normalizer, for a format that states its version. `refused` says why no record
   * of the file may be used, in words that quote nothing from it but the version.
   */
  check?(raw: Fields): "usable" | "notParsed" | { refused: string };
  /** What filters, groups and order read. Its kind is one of `kinds`. */
  valuesOf(record: LoadedRecord, once: Once): V;
  /** A copy of the record with a stand-in time. */
  withStandInTime(raw: Fields): Fields;
  timeTextOf(raw: Fields): string;
  /** The kinds of event that the source can hold. */
  kinds: { [K in Kind]?: KindFormat<K> };
}

/** The format of a kind that this source can hold. */
export function formatOf<K extends Kind>(source: SourceFormat, kind: K): KindFormat<K> {
  const found = source.kinds[kind];
  if (!found) throw new EvidenceError("A record is of a kind that its source does not have. This is a fault in the tool server.");
  return found;
}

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
  { source, scope: stated, asGiven }: Pick<Reader, "source" | "scope" | "asGiven">,
): ReadRecord | UnknownKind | undefined {
  // Without a manifest, nothing knows where a record that does not say it comes from, so it is not guessed.
  const convert = (record: unknown): (NormalizedEvent & { scope: EvidenceScope }) | UnknownKind | undefined => {
    const result = normalizeRecord(source.normalizer, record, { scope: stated });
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

/** What the caller knows about a file. */
export interface FileOrigin {
  /** As answers show it. It is in the ID of each record. */
  name: string;
  /** For the records that name none. */
  scope: EvidenceScope;
}

/** How the records of a file are read. */
interface Reader<V extends KindValues = KindValues> {
  file: string;
  scope: EvidenceScope;
  source: SourceFormat<V>;
  /** Turns a parsed record, and its text, into what the normalizer takes. */
  asGiven(raw: Fields, original?: string): unknown;
}

/** This also removes a byte order mark, which JSON does not allow. */
const textAt = (bytes: Buffer, start: number, end: number): string => bytes.toString("utf8", start, end).trim();

/** One record as it is kept, ready to filter. */
export class StoredRecord<V extends KindValues = KindValues> {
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
    const read = readRecord(raw, reader.asGiven(raw, original), reader);
    // It gave an event at loading, so this is only for the compiler.
    if (!read || "unknownKind" in read) throw fault(file, `record ${id}`);
    return { id, original, file, ...read };
  }
}

/** The names of all fields whose gaps a source counts, in the order in which they are listed. */
const gapNamesOf = ({ kinds }: SourceFormat): string[] => [...new Set(Object.values(kinds).flatMap(({ gapFields }) => Object.keys(gapFields)))];

/** Adds up counts of the same fields, and leaves out the fields that no record lacks. */
export function sumMissing(source: SourceFormat, counts: MissingField[]): MissingField[] {
  return gapNamesOf(source)
    .map((field) => {
      const same = counts.filter((count) => count.field === field);
      const sum = (gap: Gap) => same.reduce((total, count) => total + count[gap], 0);
      return { field, notProvided: sum("notProvided"), notReadable: sum("notReadable") };
    })
    .filter(({ notProvided, notReadable }) => notProvided + notReadable > 0);
}

function loadRecords<V extends KindValues>(places: Iterable<Place>, reader: Reader<V>): LoadedFile<V> {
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
  const missing = new Map<string, MissingField>(gapNamesOf(source).map((field) => [field, { field, notProvided: 0, notReadable: 0 }]));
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
    const checked = source.check?.(raw) ?? "usable";
    if (typeof checked === "object") throw new EvidenceError(`${file}: ${checked.refused}`);
    if (checked === "notParsed") {
      counts.notParsed++;
      continue;
    }
    const read = readRecord(raw, asGiven(raw, original), reader);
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
    const values = source.valuesOf(record, kept);
    const { gapFields, gapFieldsOf } = formatOf(source, values.kind);
    const fields = gapFieldsOf?.(record) ?? gapFields;
    for (const name in fields) {
      const { gap } = readField(record, fields[name]);
      if (gap) missing.get(name)![gap]++;
    }
    records.push(new StoredRecord(id, { ...read, scope }, values, place, reader));
  }
  const missingFields = sumMissing(source, [...missing.values()]);
  return { records, counts, scopes: [...scopes.values()], missingFields };
}

/** A file that gave nothing. */
export const nothing = (): LoadedFile<never> => ({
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

/** A file that no manifest describes. */
const originOf = (path: string): FileOrigin => ({ name: basename(path), scope: "unknown" });

/** Reads a file with one record per line. A missing file gives no records. Only tests give a block size. */
export function loadLines<V extends KindValues>(path: string, source: SourceFormat<V>, origin = originOf(path), blockSize = BLOCK_SIZE): LoadedFile<V> {
  if (!existsSync(path)) return nothing();
  // A block stays in memory as a whole, so many small files must not take a full one each.
  const size = Math.min(blockSize, statSync(path).size + 1);
  // The normalizer takes the text. It is written again only for a copy with a stand-in time.
  const asGiven = (raw: Fields, original?: string) => original ?? JSON.stringify(raw);
  return loadRecords(linesOf(path, size), { file: origin.name, scope: origin.scope, source, asGiven });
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

/** As `loadLines`, for a file with one JSON list of records. */
export function loadList<V extends KindValues>(path: string, source: SourceFormat<V>, { name: file, scope } = originOf(path)): LoadedFile<V> {
  if (!existsSync(path)) return nothing();
  const list = readFileSync(path, "utf-8");
  const items = parse(list);
  if (!Array.isArray(items)) throw new EvidenceError(`${file} is not a valid JSON list.`);
  const originals = itemTexts(list);
  if (originals.length !== items.length) throw new EvidenceError(`${file} could not be split into items. This is a fault in the tool server.`);
  const places = originals.map((original, i) => {
    const bytes = Buffer.from(original);
    return { bytes, start: 0, end: bytes.length, name: `item ${i + 1}` };
  });
  return loadRecords(places, { file, scope, source, asGiven: (raw) => raw });
}
