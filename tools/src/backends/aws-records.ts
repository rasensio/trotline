/**
 * Loads exported AWS records as OCSF events, ready to filter.
 *
 * Record content is untrusted. An error names the file and the place, and never quotes it.
 */

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { basename } from "node:path";
import { cloudTrail } from "../aws/cloudtrail.js";
import { resolverDns } from "../aws/dns.js";
import { isFields, text, type Fields } from "../aws/fields.js";
import { vpcFlowLogs } from "../aws/flow-logs.js";
import { guardDuty } from "../aws/guardduty.js";
import { s3Access } from "../aws/s3-access.js";
import { normalizeRecord, type NormalizedEvent, type Normalizer } from "../normalizer.js";
import type { OcsfEvent } from "../ocsf/types.js";

/** One record of the evidence, ready to filter. */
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

export interface LoadedFile {
  records: LoadedRecord[];
  counts: UnusableCounts;
}

export interface AwsSource {
  normalizer: Normalizer;
  /** A copy of the record with a stand-in time. */
  withStandInTime(raw: Fields): Fields;
  timeTextOf(raw: Fields): string;
}

const STAND_IN = "1970-01-01T00:00:00Z";

/** A source whose records have one time, in one field. */
const timedBy = (normalizer: Normalizer, field: string): AwsSource => ({
  normalizer,
  withStandInTime: (raw) => ({ ...raw, [field]: STAND_IN }),
  timeTextOf: (raw) => text(raw[field]) ?? "",
});

/** A finding can have two times, in either of two spellings. This one is read first. */
export const GUARDDUTY: AwsSource = {
  normalizer: guardDuty,
  withStandInTime: (raw) => ({ ...raw, createdAt: STAND_IN }),
  timeTextOf: (raw) => text(raw.createdAt) ?? text(raw.CreatedAt) ?? "",
};
export const CLOUDTRAIL = timedBy(cloudTrail, "eventTime");
export const RESOLVER_DNS = timedBy(resolverDns, "query_timestamp");
export const FLOW_LOGS = timedBy(vpcFlowLogs, "start");
export const S3_ACCESS = timedBy(s3Access, "time");

/** What an event and its record say, before the record has its place in a file. */
type ReadRecord = Omit<LoadedRecord, "id" | "original" | "file">;

/**
 * Read one record. `asGiven` turns it into what the normalizer takes. Returns undefined when
 * the normalizer fails on it, whatever its time.
 */
function readRecord(
  raw: Fields,
  given: unknown,
  source: AwsSource,
  asGiven: (raw: Fields) => unknown,
): ReadRecord | "unknown kind" | undefined {
  // Nothing here knows which account a record without one belongs to, so it is not guessed.
  const convert = (record: unknown): NormalizedEvent | "unknown kind" | undefined => {
    const result = normalizeRecord(source.normalizer, record, { scope: "unknown" });
    if (result.outcome === "unclassified") return "unknown kind";
    return result.outcome === "converted" ? result.events[0] : undefined;
  };
  const converted = convert(given);
  if (converted === "unknown kind") return converted;
  if (converted) {
    const { event, missing } = converted;
    return { event, missing: new Set(missing), time: event.time, timeText: event.metadata.original_time ?? "", raw };
  }
  // The tools return a record without a usable time, so its other fields are still needed.
  const timeless = convert(asGiven(source.withStandInTime(raw)));
  if (timeless === "unknown kind") return timeless;
  return timeless && { event: timeless.event, missing: new Set(timeless.missing), time: undefined, timeText: source.timeTextOf(raw), raw };
}

/** Skipping the record would hide evidence, so a fault of a normalizer stops the search. */
function fault(file: string, place: string): Error {
  return new Error(`${file}, ${place}: the record could not be converted. This is a fault in the tool server.`);
}

/**
 * The position is not part of the ID, because it changes when records are added before this
 * one. `sameBefore` counts the records with the same text before it in the file. The text comes
 * last: the other two parts hold no line break, so no two records give the same input.
 */
function idOf(file: string, sameBefore: number, original: string): string {
  return createHash("sha256").update(`${file}\n${sameBefore}\n${original}`).digest("hex").slice(0, 32);
}

/** One record of a file, before it is converted. */
interface Entry {
  original: string;
  /** The parsed record; undefined when it cannot be parsed. */
  parsed: unknown;
  /** What the normalizer takes: the text or the parsed record. */
  given: unknown;
  /** Where it is in the file, such as "line 3". */
  place: string;
}

/** `asGiven` turns a changed record into what the normalizer takes. */
function loadEntries(file: string, entries: Entry[], source: AwsSource, asGiven: (raw: Fields) => unknown): LoadedFile {
  const records: LoadedRecord[] = [];
  const counts: UnusableCounts = { notParsed: 0, unknownKind: 0, noUsableTime: 0 };
  const seen = new Map<string, number>();
  for (const { original, parsed, given, place } of entries) {
    if (!isFields(parsed)) {
      counts.notParsed++;
      continue;
    }
    const read = readRecord(parsed, given, source, asGiven);
    if (!read) throw fault(file, place);
    if (read === "unknown kind") {
      counts.unknownKind++;
      continue;
    }
    if (read.time === undefined) counts.noUsableTime++;
    const sameBefore = seen.get(original) ?? 0;
    seen.set(original, sameBefore + 1);
    records.push({ id: idOf(file, sameBefore, original), original, file, ...read });
  }
  return { records, counts };
}

const nothing = (): LoadedFile => ({ records: [], counts: { notParsed: 0, unknownKind: 0, noUsableTime: 0 } });

function parse(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    // The message of the parser quotes the file, so it is not passed on.
    return undefined;
  }
}

/** Reads a file with one record per line. A missing file gives no records. */
export function loadLines(path: string, source: AwsSource): LoadedFile {
  if (!existsSync(path)) return nothing();
  const entries = readFileSync(path, "utf-8").split("\n").flatMap((line, i) => {
    // This also removes a byte order mark, which JSON does not allow.
    const original = line.trim();
    return original ? [{ original, parsed: parse(original), given: original, place: `line ${i + 1}` }] : [];
  });
  return loadEntries(basename(path), entries, source, JSON.stringify);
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
export function loadList(path: string, source: AwsSource): LoadedFile {
  if (!existsSync(path)) return nothing();
  const file = basename(path);
  const list = readFileSync(path, "utf-8");
  const items = parse(list);
  if (!Array.isArray(items)) throw new Error(`${file} is not a valid JSON list.`);
  const originals = itemTexts(list);
  if (originals.length !== items.length) throw new Error(`${file} could not be split into items. This is a fault in the tool server.`);
  const entries = items.map((parsed: unknown, i) => ({ original: originals[i], parsed, given: parsed, place: `item ${i + 1}` }));
  return loadEntries(file, entries, source, (copy) => copy);
}
