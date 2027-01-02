// tools/src/acme-docs/log.ts
/**
 * Converts records of AcmeDocs to OCSF. docs/ocsf-acme-docs-mapping.md gives the rules.
 *
 * Record content is untrusted: every value is checked before use, and no reason quotes it.
 */

import { isAddress } from "../aws/fields.js";
import { get, isFields, type Fields } from "../fields.js";
import { NOT_PROVIDED } from "../gap-words.js";
import type { NormalizedEvent, Normalizer, SourceContext } from "../normalizer.js";
import type { ApiActivity, Authentication, User } from "../ocsf/types.js";
import { OCSF_VERSION } from "../ocsf/version.js";

/** The text in this place of the record. Blank text and other types count as not there. */
function textAt(record: Fields, ...path: string[]): string | undefined {
  const value = get(record, ...path);
  return typeof value === "string" && value.trim() ? value : undefined;
}

/** Milliseconds since 1970. Needs a full date and time with a zone, and refuses a day that does not exist. */
function readTime(value: string | undefined): number | undefined {
  const date = value?.match(/^(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/)?.[1];
  if (!value || !date) return undefined;
  const day = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(day.getTime()) || !day.toISOString().startsWith(date)) return undefined;
  const time = Date.parse(value);
  return Number.isNaN(time) ? undefined : time;
}

/** Who acted. `path` is where the user goes in the event. */
function readUser(record: Fields, path: string, missing: string[]): User {
  const name = textAt(record, "user");
  if (!name) missing.push(`${path}.name`);
  return { name: name ?? NOT_PROVIDED };
}

/** The result, as the words of AcmeDocs say it. */
function readStatus(record: Fields, missing: string[]): Pick<ApiActivity, "status_id" | "status" | "status_detail"> {
  const outcome = textAt(record, "outcome");
  const reason = textAt(record, "why");
  const detail = reason && { status_detail: reason };
  if (!outcome) {
    missing.push("status_id");
    return { status_id: 0, ...detail };
  }
  if (outcome === "ok") return { status_id: 1, ...detail };
  if (outcome === "denied") return { status_id: 2, ...detail };
  return { status_id: 99, status: outcome, ...detail };
}

type Common = Pick<ApiActivity, "time" | "metadata" | "src_endpoint" | "http_request" | "severity_id" | "status_id" | "status" | "status_detail">;

/** What the events of all classes have. */
function readCommon(record: Fields, type: string, time: number, { scope }: SourceContext, missing: string[]): Common {
  const id = textAt(record, "id");
  const address = textAt(record, "ip");
  const ip = address && isAddress(address) ? address : undefined;
  const user_agent = textAt(record, "agent");
  if (!id) missing.push("metadata.original_event_uid");
  if (!ip) missing.push("src_endpoint.ip");
  // AcmeDocs does not say how severe an event is.
  missing.push("severity_id");
  return {
    time,
    metadata: {
      version: OCSF_VERSION,
      product: { name: "AcmeDocs", vendor_name: "AcmeDocs" },
      event_code: type,
      original_time: textAt(record, "at"),
      ...(id && { original_event_uid: id }),
      ...(scope !== "unknown" && scope.type === "tenant" && { tenant_uid: scope.id }),
    },
    src_endpoint: ip ? { ip } : { name: NOT_PROVIDED },
    ...(user_agent && { http_request: { user_agent } }),
    severity_id: 0,
    ...readStatus(record, missing),
  };
}

function signIn(record: Fields, type: string, time: number, context: SourceContext): NormalizedEvent {
  const missing: string[] = [];
  const event: Authentication = {
    category_uid: 3,
    class_uid: 3002,
    activity_id: 1,
    type_uid: 300201,
    ...readCommon(record, type, time, context, missing),
    user: readUser(record, "user", missing),
    service: { name: "AcmeDocs" },
  };
  return { event, missing };
}

/** A new link that opens a document for anyone who has it. The document is the resource. */
function shareLinkCreation(record: Fields, type: string, time: number, context: SourceContext): NormalizedEvent {
  const missing: string[] = [];
  const name = textAt(record, "document");
  if (!name) missing.push("resources[].name");
  const event: ApiActivity = {
    category_uid: 6,
    class_uid: 6003,
    activity_id: 1,
    type_uid: 600301,
    ...readCommon(record, type, time, context, missing),
    actor: { user: readUser(record, "actor.user", missing) },
    api: { operation: type },
    resources: [{ name: name ?? NOT_PROVIDED }],
  };
  return { event, missing };
}

/** Each event type that is converted, with the function that does it. */
export const EVENT_TYPES: ReadonlyMap<string, typeof signIn> = new Map([
  ["user.login", signIn],
  ["share_link.create", shareLinkCreation],
]);

export const acmeDocsLog: Normalizer = {
  convert(original, context) {
    let record = original;
    if (typeof original === "string") {
      try {
        record = JSON.parse(original);
      } catch {
        return { outcome: "unparsed", reason: "the record is not valid JSON" };
      }
    }
    if (!isFields(record)) return { outcome: "unparsed", reason: "the record is not a JSON object" };
    // The type comes before the time: a record of an unknown type is "unclassified", even without a time.
    const type = textAt(record, "event");
    const convert = type === undefined ? undefined : EVENT_TYPES.get(type);
    if (type === undefined || !convert) return { outcome: "unclassified", reason: "the event type is missing or not known" };
    const time = readTime(textAt(record, "at"));
    if (time === undefined) return { outcome: "unparsed", reason: "the record has no usable time" };
    return { outcome: "converted", events: [convert(record, type, time, context)] };
  },
};
