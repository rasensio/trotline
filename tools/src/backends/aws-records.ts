/**
 * Loads exported AWS records as OCSF events, ready to filter.
 *
 * Record content is untrusted. An error names the file and the place, and never quotes it.
 */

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

/**
 * Load one record. `asGiven` turns it into what the normalizer takes. Returns undefined when
 * the normalizer fails on it, whatever its time.
 */
function loadRecord(raw: Fields, original: unknown, source: AwsSource, asGiven: (raw: Fields) => unknown): LoadedRecord | undefined {
  // Nothing here knows which account a record without one belongs to, so it is not guessed.
  const convert = (given: unknown): NormalizedEvent | undefined => {
    const result = normalizeRecord(source.normalizer, given, { scope: "unknown" });
    return result.outcome === "converted" ? result.events[0] : undefined;
  };
  const converted = convert(original);
  if (converted) {
    const { event, missing } = converted;
    return { event, missing: new Set(missing), time: event.time, timeText: event.metadata.original_time ?? "", raw };
  }
  // The tools return a record without a usable time, so its other fields are still needed.
  const timeless = convert(asGiven(source.withStandInTime(raw)));
  return timeless && { event: timeless.event, missing: new Set(timeless.missing), time: undefined, timeText: source.timeTextOf(raw), raw };
}

/** Skipping the record would hide evidence, so a fault of a normalizer stops the search. */
function fault(path: string, place: string): Error {
  return new Error(`${basename(path)}, ${place}: the record could not be converted. This is a fault in the tool server.`);
}

/** Reads a file with one record per line. A missing file gives an empty list. */
export function loadLines(path: string, source: AwsSource): LoadedRecord[] {
  if (!existsSync(path)) return [];
  return readFileSync(path, "utf-8").split("\n").flatMap((line, i) => {
    // This also removes a byte order mark, which JSON does not allow.
    const trimmed = line.trim();
    let raw: unknown;
    try {
      raw = JSON.parse(trimmed);
    } catch {
      return []; // a blank or malformed line does not stop the whole investigation
    }
    if (!isFields(raw)) return [];
    const loaded = loadRecord(raw, trimmed, source, JSON.stringify);
    if (!loaded) throw fault(path, `line ${i + 1}`);
    return [loaded];
  });
}

/** Reads findings.json. A missing file gives an empty list. */
export function loadList(path: string, source: AwsSource): LoadedRecord[] {
  if (!existsSync(path)) return [];
  let items: unknown;
  try {
    items = JSON.parse(readFileSync(path, "utf-8"));
  } catch {
    // The message of the parser quotes the file, so it is not passed on.
  }
  if (!Array.isArray(items)) throw new Error(`${basename(path)} is not a valid JSON list.`);
  return items.flatMap((raw: unknown, i) => {
    if (!isFields(raw)) return [];
    const loaded = loadRecord(raw, raw, source, (copy) => copy);
    if (!loaded) throw fault(path, `item ${i + 1}`);
    return [loaded];
  });
}
