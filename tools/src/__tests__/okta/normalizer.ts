/**
 * A trial of the normalizer interface on Okta System Log records, one JSON record per line.
 * It is test code, not a supported source: it knows five event types.
 *
 * Fields follow the schema `LogEvent` in Okta's API description, where none is required.
 * An absent field, null and blank text all mean that Okta did not supply it.
 */

import { isIP } from "node:net";
import type { Conversion, Normalizer, SourceContext } from "../../normalizer.js";
import type { Authentication, AuthFactor, NetworkEndpoint, User, UserManagement } from "../../ocsf/types.js";
import { OCSF_VERSION } from "../../ocsf/version.js";

const NOT_PROVIDED = "not provided by source";

type SignInKind = Pick<Authentication, "activity_id" | "activity_name" | "type_uid">;

const SIGN_IN_KINDS = new Map<unknown, SignInKind>([
  ["user.session.start", { activity_id: 1, type_uid: 300201 }],
  ["user.session.end", { activity_id: 2, type_uid: 300202 }],
  // Not a Logon, which would count one sign-in twice. Okta writes it for a first factor too.
  ["user.authentication.auth_via_mfa", { activity_id: 99, activity_name: "Factor verification", type_uid: 300299 }],
  ["user.authentication.sso", { activity_id: 1, type_uid: 300201 }],
]);
const ACCOUNT_LOCK = "user.account.lock";

const FACTOR_TYPES = new Map<string, AuthFactor["factor_type_id"]>([
  ["SMS", 1],
  ["OTP", 7],
  ["EMAIL", 8],
  ["PASSWORD", 11],
]);

type Fields = Record<string, unknown>;

const isFields = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Own names only, so that "constructor" is not found on every object. */
function get(value: unknown, ...path: string[]): unknown {
  return path.reduce<unknown>(
    (inner, name) => (isFields(inner) && Object.hasOwn(inner, name) ? inner[name] : undefined),
    value,
  );
}

function text(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

/** Needs a full date and time with a zone. Date.parse alone turns 30 February into 2 March. */
function readTime(value: string | undefined): number | undefined {
  const date = value?.match(/^(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/)?.[1];
  if (!value || !date) return undefined;
  const day = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(day.getTime()) || !day.toISOString().startsWith(date)) return undefined;
  const time = Date.parse(value);
  return Number.isNaN(time) ? undefined : time;
}

/** `path` is where the user goes in the event. */
function readUser(entity: unknown, path: string, missing: string[]): User {
  const uid = text(get(entity, "id"));
  const name = text(get(entity, "alternateId"));
  if (!uid) missing.push(`${path}.uid`);
  if (!name) missing.push(`${path}.name`);
  const display_name = text(get(entity, "displayName"));
  return {
    ...(uid && { uid }),
    ...(name ? { name } : !uid && { name: NOT_PROVIDED }),
    ...(display_name && { display_name }),
  };
}

/** Okta gives the targets no fixed order, so they are searched by type. */
function findTarget(record: Fields, type: string): unknown {
  const targets = get(record, "target");
  return Array.isArray(targets) ? targets.find((target) => get(target, "type") === type) : undefined;
}

function readEndpoint(record: Fields, missing: string[]): NetworkEndpoint {
  const ip = text(get(record, "client", "ipAddress"));
  // An IPv6 zone is free text, and means nothing outside the machine that wrote it.
  if (ip && isIP(ip) && !ip.includes("%")) return { ip };
  missing.push("src_endpoint.ip");
  return { name: NOT_PROVIDED };
}

function readStatus(record: Fields, missing: string[]): Pick<Authentication, "status_id" | "status" | "status_detail"> {
  const status = text(get(record, "outcome", "result"));
  const reason = text(get(record, "outcome", "reason"));
  const detail = reason && { status_detail: reason };
  if (!status) missing.push("status_id");
  if (!status || status === "UNKNOWN") return { status_id: 0, ...detail };
  if (status === "SUCCESS") return { status_id: 1, ...detail };
  if (status === "FAILURE") return { status_id: 2, ...detail };
  return { status_id: 99, status, ...detail };
}

function readSeverity(record: Fields, missing: string[]): Pick<Authentication, "severity_id" | "severity"> {
  const severity = text(get(record, "severity"));
  if (!severity) {
    missing.push("severity_id");
    return { severity_id: 0 };
  }
  if (severity === "INFO" || severity === "DEBUG") return { severity_id: 1 };
  // Okta does not say whether someone has to act, which is what the OCSF levels are about.
  return { severity_id: 99, severity };
}

/** The fields that both classes fill in the same way. */
function readCommon(record: Fields, eventType: string, time: number, context: SourceContext, missing: string[]) {
  const original_time = text(get(record, "published"));
  const original_event_uid = text(get(record, "uuid"));
  if (!original_event_uid) missing.push("metadata.original_event_uid");
  const { scope } = context;
  const tenant_uid = scope !== "unknown" && scope.type === "tenant" ? text(scope.id) : undefined;
  if (!tenant_uid) missing.push("metadata.tenant_uid");
  const message = text(get(record, "displayMessage"));
  return {
    time,
    metadata: {
      version: OCSF_VERSION,
      product: { name: "System Log", vendor_name: "Okta" },
      event_code: eventType,
      ...(original_time && { original_time }),
      ...(original_event_uid && { original_event_uid }),
      ...(tenant_uid && { tenant_uid }),
    } satisfies Authentication["metadata"],
    src_endpoint: readEndpoint(record, missing),
    ...readStatus(record, missing),
    ...readSeverity(record, missing),
    ...(message && { message }),
  };
}

function readService(record: Fields, eventType: string, missing: string[]): Authentication["service"] {
  if (eventType !== "user.authentication.sso") return { name: "Okta" };
  const app = findTarget(record, "AppInstance");
  const uid = text(get(app, "id"));
  const name = text(get(app, "displayName"));
  if (!name) missing.push("service.name");
  return { name: name ?? NOT_PROVIDED, ...(uid && { uid }) };
}

function readFactors(record: Fields, eventType: string, missing: string[]): Pick<Authentication, "auth_factors"> {
  if (eventType !== "user.authentication.auth_via_mfa") return {};
  // The event type does not prove that more than one factor was used.
  missing.push("is_mfa");
  const factor_type = text(get(record, "authenticationContext", "credentialType"));
  if (!factor_type) {
    missing.push("auth_factors[].factor_type_id");
    return {};
  }
  const factor_type_id = FACTOR_TYPES.get(factor_type);
  return { auth_factors: [factor_type_id ? { factor_type_id } : { factor_type_id: 99, factor_type }] };
}

function convertSignIn(record: Fields, eventType: string, kind: SignInKind, time: number, context: SourceContext): Conversion {
  const missing: string[] = [];
  const session = text(get(record, "authenticationContext", "externalSessionId"));
  if (!session) missing.push("session.uid");
  const event: Authentication = {
    class_uid: 3002,
    category_uid: 3,
    ...kind,
    ...readCommon(record, eventType, time, context, missing),
    user: readUser(get(record, "actor"), "user", missing),
    service: readService(record, eventType, missing),
    ...(session && { session: { uid: session } }),
    ...readFactors(record, eventType, missing),
  };
  return { outcome: "converted", events: [{ event, missing }] };
}

function convertLock(record: Fields, eventType: string, time: number, context: SourceContext): Conversion {
  const missing: string[] = [];
  const event: UserManagement = {
    class_uid: 3007,
    category_uid: 3,
    // Lock, "Lock out the user.", in events/iam/user_management.json of the OCSF source at 2d20903.
    activity_id: 6,
    type_uid: 300706,
    ...readCommon(record, eventType, time, context, missing),
    // Never the actor: Okta does not say that the actor is the locked user.
    user: readUser(findTarget(record, "User"), "user", missing),
    actor: { user: readUser(get(record, "actor"), "actor.user", missing) },
  };
  return { outcome: "converted", events: [{ event, missing }] };
}

export const oktaSystemLog: Normalizer = {
  convert(original, context) {
    if (typeof original !== "string") return { outcome: "unparsed", reason: "the record is not text" };
    let record: unknown;
    try {
      record = JSON.parse(original);
    } catch {
      return { outcome: "unparsed", reason: "the record is not valid JSON" };
    }
    if (!isFields(record)) return { outcome: "unparsed", reason: "the record is not a JSON object" };

    const eventType = text(get(record, "eventType"));
    const kind = SIGN_IN_KINDS.get(eventType);
    if (!eventType || (!kind && eventType !== ACCOUNT_LOCK)) {
      return { outcome: "unclassified", reason: "the event type is missing or not known" };
    }
    const time = readTime(text(get(record, "published")));
    if (time === undefined) return { outcome: "unparsed", reason: "the record has no usable time" };

    return kind
      ? convertSignIn(record, eventType, kind, time, context)
      : convertLock(record, eventType, time, context);
  },
};
