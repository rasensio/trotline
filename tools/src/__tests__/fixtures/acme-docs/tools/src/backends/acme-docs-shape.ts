// tools/src/backends/acme-docs-shape.ts
/** How records of AcmeDocs are filtered and returned. docs/ocsf-acme-docs-mapping.md describes the fields. */

import { text } from "../fields.js";
import { NOT_PROVIDED, NOT_READABLE } from "../gap-words.js";
import { acmeDocsLog } from "../acme-docs/log.js";
import type { ActivityEvent, Gap, SignInResult } from "../types.js";
import { callClassOf, isFailure, readOnlyOf, sourceAddressOf, userAgentOf } from "./event-values.js";
import type { CallValues, Once } from "./filter-values.js";
import { isSupplied, readField, withGaps, type ReturnedField } from "./gaps.js";
import { notShownBy } from "./not-shown.js";
import type { LoadedRecord, SourceFormat } from "./records.js";

/** Every top-level field that AcmeDocs documents. An answer lists these first when it names what it leaves out. */
const DOCUMENTED = "event at id user ip agent outcome why document";

/** Any valid time. It is used only to read the other fields of a record that has none. */
const STAND_IN = "1970-01-01T00:00:00Z";

/** A returned field: where the record has it, and how to read it. */
const field = (path: string, read: ReturnedField<string>["read"]): ReturnedField<string> => ({ from: [path.split(".")], dashIsGap: false, read });

/** Who acted. A sign-in has the user in another place than the other classes. */
function actorOf({ event, missing }: LoadedRecord): string | undefined {
  const [user, path] = event.class_uid === 3002 ? [event.user, "user"] : [event.actor?.user, "actor.user"];
  return missing.has(`${path}.name`) ? undefined : user?.name;
}

const FIELDS = {
  eventTime: { ...field("at", ({ timeText }) => timeText), isReadable: ({ time }: LoadedRecord) => time !== undefined },
  /** The same for every record: the empty path is the record itself, which is always there. */
  service: { from: [[]], dashIsGap: false, read: () => "AcmeDocs" } as ReturnedField<string>,
  operation: field("event", ({ event }) => event.metadata.event_code),
  /** AcmeDocs has no regions: without a path, the field is always a gap. */
  region: { from: [], dashIsGap: false, read: () => undefined } as ReturnedField<string>,
  sourceIP: field("ip", sourceAddressOf),
  userAgent: field("agent", userAgentOf),
  actor: field("user", actorOf),
};
const RESULT = field("outcome", () => undefined);
const REASON = field("why", ({ event }) => event.status_detail);

/** Null means that the event did not fail. Anything else that gives no reason is a gap, because null would look like a success. */
function errorOf(record: LoadedRecord): { errorCode: string | null; gap?: Gap } {
  const { status_id } = record.event;
  if (status_id === 1) return { errorCode: null };
  if (status_id === 2) {
    const { value, gap } = readField(record, REASON);
    return { errorCode: value, gap };
  }
  return isSupplied(record.raw, RESULT.from[0], RESULT) ? { errorCode: NOT_READABLE, gap: "notReadable" } : { errorCode: NOT_PROVIDED, gap: "notProvided" };
}

/** Only for a Logon. */
function signInResultOf({ event }: LoadedRecord): SignInResult | undefined {
  if (event.class_uid !== 3002 || event.activity_id !== 1) return undefined;
  return event.status_id === 1 ? "succeeded" : event.status_id === 2 ? "failed" : "unclear";
}

/** Names the fields of the record that the answer does not show. */
const { service: _service, region: _region, ...PLACES } = FIELDS;
const notShown = notShownBy({ ...PLACES, errorCode: REASON }, DOCUMENTED);

/** The event that a tool returns. */
function toCall(record: LoadedRecord): ActivityEvent {
  const { values, gaps } = withGaps(record, FIELDS);
  const { errorCode, gap } = errorOf(record);
  const signInResult = signInResultOf(record);
  const event = {
    scope: record.scope,
    class: callClassOf(record),
    source: "acmeDocs" as const,
    original: { id: record.id },
    ...values,
    readOnly: readOnlyOf(record) === true,
    errorCode,
    ...(signInResult && { signInResult }),
    ...gaps,
    ...(gap && { [gap]: [...(gaps[gap] ?? []), "errorCode"] }),
  };
  return { ...event, ...notShown(record, event) };
}

/** What the filters and groups of the tools read. Empty text stands for a gap. */
function valuesOf(record: LoadedRecord, { text: once, shown }: Once): CallValues {
  const read = (name: keyof typeof FIELDS) => readField<string>(record, FIELDS[name]);
  const word = (name: keyof typeof FIELDS) => {
    const { value, gap } = read(name);
    return once(gap ? "" : value);
  };
  return {
    kind: "calls",
    class: callClassOf(record),
    operation: word("operation"),
    service: word("service"),
    region: word("region"),
    sourceIP: word("sourceIP"),
    actor: word("actor"),
    userAgent: word("userAgent"),
    readOnly: readOnlyOf(record) === true,
    failed: isFailure(record),
    groups: {
      operation: shown(read("operation")),
      actor: shown(read("actor")),
      sourceIP: shown(read("sourceIP")),
      region: shown(read("region")),
      service: shown(read("service")),
    },
  };
}

export const ACME_DOCS: SourceFormat<CallValues> = {
  normalizer: acmeDocsLog,
  valuesOf,
  kinds: { calls: { gapFields: FIELDS, shape: { event: toCall } } },
  withStandInTime: (raw) => ({ ...raw, at: STAND_IN }),
  timeTextOf: (raw) => text(raw.at) ?? "",
};
