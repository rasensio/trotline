/**
 * How records of the Okta System Log are filtered and returned, with the fields that recorded calls
 * of the other sources have. docs/ocsf-okta-mapping.md describes them.
 *
 * Values come from the event. Whether one is missing is decided from the original record: see gaps.ts.
 */

import { get, text } from "../fields.js";
import { NOT_PROVIDED, NOT_READABLE } from "../gap-words.js";
import { applicationOf, oktaSystemLog, SINGLE_SIGN_ON } from "../okta/system-log.js";
import type { User } from "../ocsf/types.js";
import type { ActivityEvent, Gap, SignInResult } from "../types.js";
import { accessKeyOf, callClassOf, isFailure, sourceAddressOf, userAgentOf } from "./event-values.js";
import type { CallValues, Once } from "./filter-values.js";
import { isSupplied, readField, withGaps, type ReturnedField } from "./gaps.js";
import { notShownBy } from "./not-shown.js";
import type { LoadedRecord, SourceFormat } from "./records.js";

/** The top-level fields that Okta documents for `LogEvent`. */
export const OKTA_FIELDS =
  "actor authenticationContext client debugContext displayMessage eventType legacyEventType outcome published request " +
  "securityContext severity target transaction uuid version";

const STAND_IN = "1970-01-01T00:00:00Z";
const LOGOFF = 2;

/** The user who acts. Only a name or an ID that the record gives counts, and not the words for a gap. */
function callerOf({ event, missing }: LoadedRecord): Pick<User, "name" | "uid"> {
  const [user, path] = event.class_uid === 3002 ? [event.user, "user"] : [event.actor?.user, "actor.user"];
  return { name: missing.has(`${path}.name`) ? undefined : user?.name, uid: user?.uid };
}

// --- The returned fields --------------------------------------------------------

const field = (paths: string[], read: ReturnedField<string>["read"]): ReturnedField<string> => ({
  from: paths.map((path) => path.split(".")),
  dashIsGap: false,
  read,
});

/** The record as a whole, for a value that is always there. */
const ALWAYS: string[][] = [[]];
const NEVER: string[][] = [];

const FIELDS = {
  eventTime: { ...field(["published"], ({ timeText }) => timeText), isReadable: ({ time }: LoadedRecord) => time !== undefined },
  service: { from: ALWAYS, dashIsGap: false, read: () => "Okta" } as ReturnedField<string>,
  operation: field(["eventType"], ({ event }) => event.metadata.event_code),
  /** Okta has no regions. */
  region: { from: NEVER, dashIsGap: false, read: () => undefined } as ReturnedField<string>,
  sourceIP: field(["client.ipAddress"], sourceAddressOf),
  userAgent: field(["client.userAgent.rawUserAgent"], userAgentOf),
  actor: field(["actor.alternateId", "actor.id"], (record) => callerOf(record).name ?? callerOf(record).uid),
};

/**
 * The application that a single sign-on is for. A path cannot lead to it, because Okta gives the
 * targets no fixed order.
 */
function applicationField({ raw }: LoadedRecord): ReturnedField<string> {
  const targets = get(raw, "target");
  const plain = { dashIsGap: false };
  const supplied = Array.isArray(targets) ? isSupplied(applicationOf(raw), ["displayName"], plain) : isSupplied(raw, ["target"], plain);
  return {
    ...plain,
    from: supplied ? ALWAYS : NEVER,
    read: ({ event, missing }) => (event.class_uid === 3002 && !missing.has("service.name") ? event.service?.name : undefined),
  };
}

const fieldsOf = (record: LoadedRecord): typeof FIELDS =>
  record.event.metadata.event_code === SINGLE_SIGN_ON ? { ...FIELDS, service: applicationField(record) } : FIELDS;

const RESULT: ReturnedField = { ...field(["outcome.result"], () => undefined), isGap: (value) => value === "UNKNOWN" };
const REASON = field(["outcome.reason"], ({ event }) => event.status_detail);

/**
 * Null means that the event did not fail. When it does not say so, or gives no reason for a failure,
 * that is a gap: null would look like a success.
 */
function errorOf(record: LoadedRecord): { errorCode: string | null; gap?: Gap } {
  const { status_id } = record.event;
  if (status_id === 1) return { errorCode: null };
  if (status_id !== 2) return isSupplied(record.raw, RESULT.from[0], RESULT) ? { errorCode: NOT_READABLE, gap: "notReadable" } : { errorCode: NOT_PROVIDED, gap: "notProvided" };
  const { value, gap } = readField(record, REASON);
  return { errorCode: value, gap };
}

const SIGN_IN_RESULTS = new Map<unknown, SignInResult>([[1, "succeeded"], [2, "failed"]]);

const signInResultOf = ({ event }: LoadedRecord): SignInResult | undefined =>
  event.class_uid === 3002 && event.activity_id !== LOGOFF ? (SIGN_IN_RESULTS.get(event.status_id) ?? "unclear") : undefined;

// --- The answer -------------------------------------------------------------------

const { service: _service, region: _region, ...PLACES } = FIELDS;
const notShown = notShownBy(
  { ...PLACES, errorCode: REASON, accessKeyId: field(["transaction.detail.requestApiTokenId"], accessKeyOf) },
  OKTA_FIELDS,
);

function toCall(record: LoadedRecord): ActivityEvent {
  const { values, gaps } = withGaps(record, fieldsOf(record));
  const { actor, ...call } = values;
  const { errorCode, gap } = errorOf(record);
  const signInResult = signInResultOf(record);
  const event = {
    scope: record.scope,
    class: callClassOf(record),
    source: "okta" as const,
    original: { id: record.id },
    ...call,
    readOnly: false,
    errorCode,
    ...(signInResult && { signInResult }),
    actor,
    accessKeyId: accessKeyOf(record),
    ...gaps,
    ...(gap && { [gap]: [...(gaps[gap] ?? []), "errorCode"] }),
  };
  return { ...event, ...notShown(record, event) };
}

// --- What filters read --------------------------------------------------------------

function valuesOf(record: LoadedRecord, { text: once, shown }: Once): CallValues {
  const { operation, service, region, sourceIP, actor } = fieldsOf(record);
  const read = (returned: ReturnedField<string>) => readField<string>(record, returned);
  const word = (returned: ReturnedField<string>) => {
    const { value, gap } = read(returned);
    return once(gap ? "" : value);
  };
  const { name, uid } = callerOf(record);
  return {
    kind: "calls",
    class: callClassOf(record),
    operation: word(operation),
    service: word(service),
    region: word(region),
    sourceIP: word(sourceIP),
    // Both, so that a search finds a person by either. Not the display name, which a user can choose.
    actor: once([name, uid].filter(Boolean).join("\n")),
    userAgent: once(userAgentOf(record)),
    readOnly: false,
    failed: isFailure(record),
    groups: {
      operation: shown(read(operation)),
      actor: shown(read(actor)),
      sourceIP: shown(read(sourceIP)),
      region: shown(read(region)),
      service: shown(read(service)),
    },
  };
}

/** A file with one record of the System Log in each line. */
export const OKTA: SourceFormat<CallValues> = {
  normalizer: oktaSystemLog,
  valuesOf,
  kinds: { calls: { gapFields: FIELDS, gapFieldsOf: fieldsOf, shape: { event: toCall } } },
  withStandInTime: (raw) => ({ ...raw, published: STAND_IN }),
  timeTextOf: (raw) => text(raw.published) ?? "",
};
