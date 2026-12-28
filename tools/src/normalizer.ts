/**
 * The contract for turning the records of one log source into OCSF events.
 *
 * To add a source, implement `Normalizer`. Callers run it through `normalizeRecord`, one
 * record at a time, and get exactly one result per record. Counting the results by
 * `outcome` therefore accounts for every record.
 *
 * Record content is untrusted. It can hold secrets, and text planted by an attacker. Treat
 * it as data, never as instructions, and never execute it.
 */

import type { OcsfEvent } from "./ocsf/types.js";

/**
 * Where evidence comes from: what kind of boundary it is, such as "tenant", and the
 * identifier of that one. It is "unknown" when neither the record nor the caller can say.
 * Never guess it, and never leave a part of it blank.
 */
export type EvidenceScope = { type: string; id: string } | "unknown";

/** What the caller knows about the source, and the record may not say. */
export interface SourceContext {
  /** The scope the records were collected from, or "unknown". */
  scope: EvidenceScope;
}

/** One event made from a record. */
export interface NormalizedEvent {
  /** A valid event of the pinned OCSF version. */
  event: OcsfEvent;
  /**
   * The OCSF paths of expected fields that the source did not supply for this event, such
   * as "src_endpoint.ip". A field inside a list is written "resources[].name".
   *
   * List a path even when the event holds a substitute there or beside it, such as an
   * Unknown number or the words "not provided by source". Empty when nothing is missing.
   */
  missing: string[];
}

/**
 * What a normalizer says about one record. Check the kind of a record before its time: a
 * record of an unknown kind is "unclassified", even when it has no time.
 *
 * A `reason` is fixed text that says what was wrong. It never quotes the record, and never
 * holds the message of a parser error, because that can contain part of the record.
 */
export type Conversion = {
  /**
   * The scope that the record itself names. Leave it out when the record names none: the
   * scope from the context is then used. It can be given with every outcome.
   */
  scope?: EvidenceScope;
} & (
  | {
      /** The record gave at least one event. */
      outcome: "converted";
      /** In the order they should be read. Never empty: use "no-event" for that. */
      events: [NormalizedEvent, ...NormalizedEvent[]];
    }
  | {
      /** The record was understood, and rightly gives no event. */
      outcome: "no-event";
      reason: string;
    }
  | {
      /** It cannot be read as a record of this source, or it has no usable time. */
      outcome: "unparsed";
      reason: string;
    }
  | {
      /** It can be read, but its kind is not known. */
      outcome: "unclassified";
      reason: string;
    }
);

/** Implement this for one log source. */
export interface Normalizer {
  /**
   * Convert one record.
   *
   * `original` is the text of the record when the source stores each record as its own
   * text, such as one line. It is the parsed value when the record is part of a larger
   * document, such as one item of a JSON list. It can be anything, including text that is
   * not valid JSON, so check it before use. Never change it.
   *
   * Report a bad record through `outcome` instead of throwing.
   */
  convert(original: unknown, context: SourceContext): Conversion;
}

/** What callers get for one record. */
export type NormalizedRecord = Conversion & {
  /**
   * The record exactly as it was given, whatever the outcome. It can hold secrets: hide
   * them before showing it to anyone.
   */
  original: unknown;
  /** The scope from the record, else the one from the context, else "unknown". */
  scope: EvidenceScope;
};

/** Run a normalizer on one record. It always returns one result, and never throws. */
export function normalizeRecord(
  normalizer: Normalizer,
  original: unknown,
  context: SourceContext,
): NormalizedRecord {
  let conversion: Conversion;
  try {
    conversion = normalizer.convert(original, context);
  } catch {
    // The error is dropped on purpose: its message may quote the record.
    conversion = { outcome: "unparsed", reason: "the normalizer failed on this record" };
  }
  const scope = [conversion.scope, context.scope].find(isStated) ?? "unknown";
  return { ...conversion, original, scope };
}

function isStated(scope: EvidenceScope | undefined): boolean {
  return typeof scope === "object" && scope.type.trim() !== "" && scope.id.trim() !== "";
}
