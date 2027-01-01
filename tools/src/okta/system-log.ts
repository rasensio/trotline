/**
 * Converts records of the Okta System Log to OCSF. docs/ocsf-okta-mapping.md gives the rules.
 *
 * Fields follow the schema `LogEvent` in Okta's API description, where none is required. An absent
 * field, null, blank text and a value of another type all mean that Okta did not supply it.
 *
 * Record content is untrusted: every value is checked before use, and no reason quotes it.
 */

import { isAddress } from "../aws/fields.js";
import { get, isFields, type Fields } from "../fields.js";
import { NOT_PROVIDED } from "../gap-words.js";
import type { Conversion, NormalizedEvent, Normalizer, SourceContext } from "../normalizer.js";
import type {
  Actor,
  ApiActivity,
  Authentication,
  AuthFactor,
  HttpRequest,
  IamRole,
  Location,
  Metadata,
  NetworkEndpoint,
  ResourceDetails,
  RoleManagement,
  User,
  UserManagement,
} from "../ocsf/types.js";
import { OCSF_VERSION } from "../ocsf/version.js";
import { EVENT_TYPES, type Kind, type SignInKind } from "./event-types.js";

export const SINGLE_SIGN_ON = "user.authentication.sso";
const FACTOR_CHECK = "user.authentication.auth_via_mfa";

const FACTOR_TYPES = new Map<string, AuthFactor["factor_type_id"]>([
  ["SMS", 1],
  ["OTP", 7],
  ["EMAIL", 8],
  ["PASSWORD", 11],
]);

/** Okta writes names and IDs as text only, so a number is no ID here. */
function text(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

const textAt = (value: unknown, ...path: string[]): string | undefined => text(get(value, ...path));
const finite = (value: unknown): number | undefined => (typeof value === "number" && Number.isFinite(value) ? value : undefined);
const address = (value: unknown): string | undefined => {
  const found = text(value);
  return found && isAddress(found) ? found : undefined;
};

/** Needs a full date and time with a zone. Date.parse alone turns 30 February into 2 March. */
function readTime(value: string | undefined): number | undefined {
  const date = value?.match(/^(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/)?.[1];
  if (!value || !date) return undefined;
  const day = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(day.getTime()) || !day.toISOString().startsWith(date)) return undefined;
  const time = Date.parse(value);
  return Number.isNaN(time) ? undefined : time;
}

// --- Who acted, and what was changed ------------------------------------------

/** `path` is where the user goes in the event. */
function readUser(entity: unknown, path: string, missing: string[]): User {
  const uid = textAt(entity, "id");
  const name = textAt(entity, "alternateId");
  const display_name = textAt(entity, "displayName");
  if (!uid) missing.push(`${path}.uid`);
  if (!name) missing.push(`${path}.name`);
  return {
    ...(uid && { uid }),
    ...(name ? { name } : !uid && { name: NOT_PROVIDED }),
    ...(display_name && { display_name }),
  };
}

/** The user who acts, with the ID of the API token that was used. */
function readCaller(record: Fields, path: string, missing: string[]): User {
  const type = textAt(record, "actor", "type");
  const credential_uid = textAt(record, "transaction", "detail", "requestApiTokenId");
  return { ...readUser(get(record, "actor"), path, missing), ...(type && { type }), ...(credential_uid && { credential_uid }) };
}

function targetsOf(record: Fields): unknown[] {
  const targets = get(record, "target");
  return Array.isArray(targets) ? targets : [];
}

/** The application of a single sign-on. Okta gives the targets no fixed order, so they are searched by type. */
export const applicationOf = (record: Fields): unknown => targetsOf(record).find((target) => get(target, "type") === "AppInstance");

/** An AppUser is the account inside an application, and not the user of Okta. */
const findUser = (targets: unknown[]): unknown => targets.find((target) => get(target, "type") === "User");

/** Okta does not document how it names the type of a role. When more than one fits, none is taken. */
function findRole(targets: unknown[]): unknown {
  const roles = targets.filter((target) => /role/i.test(textAt(target, "type") ?? ""));
  return roles.length === 1 ? roles[0] : undefined;
}

function readRole(target: unknown, missing: string[]): IamRole {
  const uid = textAt(target, "id");
  const name = textAt(target, "displayName") ?? textAt(target, "alternateId");
  if (!name) missing.push("iam_role.name");
  return { ...(uid && { uid }), ...(name ? { name } : !uid && { name: NOT_PROVIDED }) };
}

/** Every target but the changed one, when it has an ID or a name. */
function readResources(targets: unknown[], changed?: unknown): { resources?: ResourceDetails[] } {
  const resources = targets
    .filter((target) => target !== changed)
    .flatMap((target): ResourceDetails[] => {
      const type = textAt(target, "type");
      const uid = textAt(target, "id");
      const name = textAt(target, "displayName") ?? textAt(target, "alternateId");
      return uid || name ? [{ ...(type && { type }), ...(uid && { uid }), ...(name && { name }) }] : [];
    });
  return resources.length > 0 ? { resources } : {};
}

// --- The parts that all classes have --------------------------------------------

/** OCSF takes no location that is only a position. The country is left out: Okta writes a name, and OCSF wants a code. */
function readLocation(record: Fields): Location | undefined {
  const place = get(record, "client", "geographicalContext");
  const city = textAt(place, "city");
  const region = textAt(place, "state");
  const postal_code = textAt(place, "postalCode");
  if (!city && !region && !postal_code) return undefined;
  const lat = finite(get(place, "geolocation", "lat"));
  const long = finite(get(place, "geolocation", "lon"));
  return {
    ...(city && { city }),
    ...(region && { region }),
    ...(postal_code && { postal_code }),
    ...(lat !== undefined && long !== undefined && { lat, long }),
  };
}

function readEndpoint(record: Fields, missing: string[]): NetworkEndpoint {
  const ip = address(get(record, "client", "ipAddress"));
  if (!ip) missing.push("src_endpoint.ip");
  const zone = textAt(record, "client", "zone");
  const location = readLocation(record);
  const security = get(record, "securityContext");
  const number = finite(get(security, "asNumber"));
  const name = textAt(security, "asOrg");
  const isp = textAt(security, "isp");
  const domain = textAt(security, "domain");
  const system = { ...(Number.isInteger(number) && { number }), ...(name && { name }) };
  return {
    ...(ip ? { ip } : { name: NOT_PROVIDED }),
    ...(zone && { zone }),
    ...(location && { location }),
    ...(Object.keys(system).length > 0 && { autonomous_system: system }),
    ...(isp && { isp }),
    ...(domain && { domain }),
  };
}

function readRequest(record: Fields): { http_request?: HttpRequest } {
  const user_agent = textAt(record, "client", "userAgent", "rawUserAgent");
  const chain = get(record, "request", "ipChain");
  const x_forwarded_for = Array.isArray(chain) ? chain.flatMap((step) => address(get(step, "ip")) ?? []) : [];
  if (!user_agent && x_forwarded_for.length === 0) return {};
  return { http_request: { ...(user_agent && { user_agent }), ...(x_forwarded_for.length > 0 && { x_forwarded_for }) } };
}

const STATUS = new Map<string, 0 | 1 | 2>([
  ["SUCCESS", 1],
  ["ALLOW", 1],
  ["FAILURE", 2],
  ["DENY", 2],
  ["UNKNOWN", 0],
]);

function readStatus(record: Fields, missing: string[]): Pick<Authentication, "status_id" | "status" | "status_detail"> {
  const status = textAt(record, "outcome", "result");
  const reason = textAt(record, "outcome", "reason");
  const detail = reason && { status_detail: reason };
  if (!status) {
    missing.push("status_id");
    return { status_id: 0, ...detail };
  }
  const status_id = STATUS.get(status);
  return status_id === undefined ? { status_id: 99, status, ...detail } : { status_id, ...detail };
}

function readSeverity(record: Fields, missing: string[]): Pick<Authentication, "severity_id" | "severity"> {
  const severity = textAt(record, "severity");
  if (!severity) {
    missing.push("severity_id");
    return { severity_id: 0 };
  }
  if (severity === "INFO" || severity === "DEBUG") return { severity_id: 1 };
  // Okta does not say whether someone has to act, which is what the OCSF levels are about.
  return { severity_id: 99, severity };
}

function readMetadata(record: Fields, eventType: string, { scope }: SourceContext, missing: string[]): Metadata {
  const original_time = textAt(record, "published");
  const original_event_uid = textAt(record, "uuid");
  const log_version = textAt(record, "version");
  const correlation_uid = textAt(record, "transaction", "id");
  const tenant_uid = scope !== "unknown" && scope.type === "tenant" ? text(scope.id) : undefined;
  if (!original_event_uid) missing.push("metadata.original_event_uid");
  if (!tenant_uid) missing.push("metadata.tenant_uid");
  return {
    version: OCSF_VERSION,
    product: { name: "System Log", vendor_name: "Okta" },
    event_code: eventType,
    ...(log_version && { log_version }),
    ...(original_time && { original_time }),
    ...(original_event_uid && { original_event_uid }),
    ...(correlation_uid && { correlation_uid }),
    ...(tenant_uid && { tenant_uid }),
  };
}

function readCommon(record: Fields, eventType: string, time: number, context: SourceContext, missing: string[]) {
  const message = textAt(record, "displayMessage");
  return {
    time,
    metadata: readMetadata(record, eventType, context, missing),
    src_endpoint: readEndpoint(record, missing),
    ...readRequest(record),
    ...readStatus(record, missing),
    ...readSeverity(record, missing),
    ...(message && { message }),
  };
}

// --- Sign-in events ---------------------------------------------------------------

function readService(record: Fields, eventType: string, missing: string[]): Authentication["service"] {
  if (eventType !== SINGLE_SIGN_ON) return { name: "Okta" };
  const app = applicationOf(record);
  const uid = textAt(app, "id");
  const name = textAt(app, "displayName");
  if (!name) missing.push("service.name");
  return { name: name ?? NOT_PROVIDED, ...(uid && { uid }) };
}

function readFactors(record: Fields, eventType: string, factor: SignInKind["factor"], missing: string[]): Pick<Authentication, "auth_factors"> {
  if (factor) return { auth_factors: [{ factor_type_id: factor }] };
  if (eventType !== FACTOR_CHECK) return {};
  const factor_type = textAt(record, "authenticationContext", "credentialType");
  if (!factor_type) {
    missing.push("auth_factors[].factor_type_id");
    return {};
  }
  const factor_type_id = FACTOR_TYPES.get(factor_type);
  return { auth_factors: [factor_type_id ? { factor_type_id } : { factor_type_id: 99, factor_type }] };
}

// --- The event ----------------------------------------------------------------------

function convertRecord(record: Fields, eventType: string, kind: Kind, time: number, context: SourceContext): NormalizedEvent {
  const missing: string[] = [];
  const common = readCommon(record, eventType, time, context, missing);
  const session = textAt(record, "authenticationContext", "externalSessionId");
  const app_uid = textAt(record, "client", "id");

  if (kind.class_uid === 3002) {
    const { factor, ...activity } = kind;
    if (!session) missing.push("session.uid");
    const event: Authentication = {
      category_uid: 3,
      ...activity,
      ...common,
      user: readCaller(record, "user", missing),
      service: readService(record, eventType, missing),
      ...(session && { session: { uid: session } }),
      ...(app_uid && { actor: { app_uid } }),
      ...readFactors(record, eventType, factor, missing),
    };
    return { event, missing };
  }

  const targets = targetsOf(record);
  const actor: Actor = {
    user: readCaller(record, "actor.user", missing),
    ...(session && { session: { uid: session } }),
    ...(app_uid && { app_uid }),
  };
  // What was changed is never read from the actor: Okta does not say that they are the same.
  if (kind.class_uid === 3007) {
    const changed = findUser(targets);
    const event: UserManagement = { category_uid: 3, ...kind, ...common, actor, user: readUser(changed, "user", missing), ...readResources(targets, changed) };
    return { event, missing };
  }
  if (kind.class_uid === 3008) {
    const changed = findRole(targets);
    const event: RoleManagement = { category_uid: 3, ...kind, ...common, actor, iam_role: readRole(changed, missing), ...readResources(targets, changed) };
    return { event, missing };
  }
  const changed = readResources(targets);
  if (!changed.resources) missing.push("resources[].name");
  const event: ApiActivity = { category_uid: 6, ...kind, ...common, actor, api: { operation: eventType }, ...changed };
  return { event, missing };
}

/** The record in a line, or the record itself: records.ts gives it when it is nested too deep to be written again. */
function readRecord(original: unknown): { record: Fields } | { problem: Conversion } {
  let record = original;
  if (typeof original === "string") {
    try {
      record = JSON.parse(original);
    } catch {
      return { problem: { outcome: "unparsed", reason: "the record is not valid JSON" } };
    }
  }
  return isFields(record) ? { record } : { problem: { outcome: "unparsed", reason: "the record is not a JSON object" } };
}

export const oktaSystemLog: Normalizer = {
  convert(original, context) {
    const read = readRecord(original);
    if ("problem" in read) return read.problem;
    const { record } = read;
    const eventType = textAt(record, "eventType");
    const kind = eventType && EVENT_TYPES.get(eventType);
    if (!eventType || !kind) return { outcome: "unclassified", reason: "the event type is missing or not known" };
    const time = readTime(textAt(record, "published"));
    if (time === undefined) return { outcome: "unparsed", reason: "the record has no usable time" };
    return { outcome: "converted", events: [convertRecord(record, eventType, kind, time, context)] };
  },
};
