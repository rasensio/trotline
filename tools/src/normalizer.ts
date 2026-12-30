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
import { SCOPE_TYPES, type EvidenceScope } from "./scope.js";

/**
 * Where evidence comes from. It is "unknown" when neither the record nor the caller can say.
 * Never guess it, and never leave a part of it blank: a scope with another type, or with a
 * part that is blank or not text, counts as "unknown".
 */
export type { EvidenceScope };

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
   * A field is expected when an analyst could draw a wrong conclusion about this kind of
   * event without knowing that it is absent: the result, the severity, who, how, from where,
   * on what, and the identifiers that lead back to the source. Do not list fields that only
   * add detail, such as a display name or a message.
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
 * A `reason` is fixed text that says why the record gave no event. It never quotes the
 * record, and never holds the message of a parser error, because that can contain part of
 * the record.
 */
export type Conversion = {
  /**
   * The scope that the record itself names. Leave it out when the record names none: the
   * scope from the context is then used, as it is when this one is "unknown". It can be
   * given with every outcome.
   *
   * "unreadable" means that the record names one that cannot be read. The scope is then
   * "unknown", and never the one from the context: the record can be from somewhere else.
   */
  scope?: EvidenceScope | "unreadable";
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
   * Report a bad record through `outcome` instead of throwing, and never return a promise.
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
  /** The scope from the record, else the one from the context, else "unknown". It is "unknown" too when the record names one that cannot be read. */
  scope: EvidenceScope;
};

const FAILED = { outcome: "unparsed", reason: "the normalizer failed on this record" } satisfies Conversion;

/**
 * Run a normalizer on one record. It always returns one result, and never throws because of
 * a record or a normalizer.
 *
 * When the normalizer throws, or returns no known outcome or one without its events or
 * reason, the record is "unparsed" with the reason "the normalizer failed on this record".
 * A count of "unparsed" records can therefore include faults of the normalizer, which this
 * reason tells apart. The content of the events is not checked here.
 */
export function normalizeRecord(
  normalizer: Normalizer,
  original: unknown,
  context: SourceContext,
): NormalizedRecord {
  // The normalizer and the result get the same scope, also when the given one is unusable.
  const given: EvidenceScope = isStated(context.scope) ? context.scope : "unknown";
  try {
    const conversion = { ...normalizer.convert(original, { ...context, scope: given }) };
    if (isComplete(conversion)) {
      const { scope } = conversion;
      return { ...conversion, original, scope: scope === "unreadable" ? "unknown" : isStated(scope) ? scope : given };
    }
  } catch {
    // The error is dropped on purpose: its message may quote the record.
  }
  return { ...FAILED, original, scope: given };
}

/** Checks more than the types promise, because not every normalizer is checked by a compiler. */
function isComplete(conversion: Conversion): boolean {
  switch (conversion.outcome) {
    case "converted":
      return Array.isArray(conversion.events) && conversion.events.length > 0;
    case "no-event":
    case "unparsed":
    case "unclassified":
      return isText(conversion.reason);
    default:
      return false;
  }
}

/** Checks more than the types promise, because a scope can come from parsed JSON. */
function isStated(scope: Conversion["scope"] | null): scope is Exclude<EvidenceScope, "unknown"> {
  return typeof scope === "object" && scope !== null && SCOPE_TYPES.includes(scope.type) && isText(scope.id);
}

function isText(value: unknown): boolean {
  return typeof value === "string" && value.trim() !== "";
}
