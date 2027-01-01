/**
 * Converts CloudTrail events, one JSON record per line, as docs/ocsf-aws-mapping.md
 * describes.
 */

import type { NormalizedEvent, Normalizer } from "../normalizer.js";
import type {
  Actor,
  ApiActivity,
  Authentication,
  IamRole,
  NetworkEndpoint,
  OcsfEvent,
  RoleManagement,
  User,
  UserManagement,
} from "../ocsf/types.js";
import {
  NOT_PROVIDED,
  NO_USABLE_TIME,
  accountScope,
  cloud,
  get,
  isAddress,
  isFields,
  metadata,
  readDate,
  readLine,
  text,
  type Fields,
} from "./fields.js";
import { ACTS_ON_CALLER, ROLE_CALLS, USER_CALLS } from "./iam-calls.js";

const ARN_ACCOUNT = /^arn:aws[a-z-]*:[^:]*:[^:]*:(\d{12}):/;
export const SIGN_IN = "signin.amazonaws.com";
const IAM = "iam.amazonaws.com";

type ApiKind = Pick<ApiActivity, "activity_id" | "activity_name" | "type_uid">;

/** `path` is where the caller goes in the event. */
function readCaller(identity: unknown, path: string, missing: string[]): User {
  const uid = text(get(identity, "arn"));
  const name = text(get(identity, "userName"));
  if (!uid) missing.push(`${path}.uid`);
  if (!uid && !name) missing.push(`${path}.name`);
  const uid_alt = text(get(identity, "principalId"));
  const type = text(get(identity, "type"));
  const credential_uid = text(get(identity, "accessKeyId"));
  const account = text(get(identity, "accountId")) ?? ARN_ACCOUNT.exec(uid ?? "")?.[1];
  return {
    ...(uid && { uid }),
    ...(name ? { name } : !uid && { name: NOT_PROVIDED }),
    ...(uid_alt && { uid_alt }),
    ...(type && { type }),
    ...(credential_uid && { credential_uid }),
    ...(account && { account: { uid: account } }),
  };
}

/** The role behind the session of the caller. */
function readRole(identity: unknown): IamRole | undefined {
  const uid = text(get(identity, "sessionContext", "sessionIssuer", "arn"));
  const name = text(get(identity, "sessionContext", "sessionIssuer", "userName"));
  return uid || name ? { ...(uid && { uid }), ...(name && { name }) } : undefined;
}

function readActor(identity: unknown, missing: string[]): Actor {
  const iam_role = readRole(identity);
  return { user: readCaller(identity, "actor.user", missing), ...(iam_role && { iam_role }) };
}

/** CloudTrail can give the name of an AWS service instead of an address. */
function readSource(record: Fields, missing: string[]): NetworkEndpoint {
  const source = text(get(record, "sourceIPAddress"));
  if (source) return isAddress(source) ? { ip: source } : { svc_name: source };
  missing.push("src_endpoint.ip");
  return { name: NOT_PROVIDED };
}

function readStatus(record: Fields, source: string | undefined, missing: string[]) {
  const status_code = text(get(record, "errorCode"));
  const status_detail = text(get(record, "errorMessage"));
  const response = get(record, "responseElements");
  const results = source === SIGN_IN && isFields(response) ? Object.values(response) : [];
  const failed = status_code !== undefined || results.includes("Failure");
  const unknown = !failed && source === SIGN_IN && !results.includes("Success");
  if (unknown) missing.push("status_id");
  return {
    status_id: failed ? 2 : unknown ? 0 : 1,
    ...(status_code && { status_code }),
    ...(status_detail && { status_detail }),
  } satisfies Pick<ApiActivity, "status_id" | "status_code" | "status_detail">;
}

/** Without a `readOnly` value nothing says whether the call changed something. */
function apiKind(name: string | undefined, readOnly: unknown): ApiKind {
  if (typeof readOnly !== "boolean") return { activity_id: 0, type_uid: 600300 };
  if (readOnly) {
    return /^(List|Describe)/.test(name ?? "") ? { activity_id: 5, type_uid: 600305 } : { activity_id: 2, type_uid: 600302 };
  }
  if (name?.startsWith("Create")) return { activity_id: 1, type_uid: 600301 };
  if (/^(Update|Modify)/.test(name ?? "")) return { activity_id: 3, type_uid: 600303 };
  if (name?.startsWith("Delete")) return { activity_id: 4, type_uid: 600304 };
  return { activity_id: 99, activity_name: name ?? NOT_PROVIDED, type_uid: 600399 };
}

/** The user that a call changes. */
function readChangedUser(record: Fields, name: string, failed: boolean, missing: string[]): User {
  const parameters = get(record, "requestParameters");
  const named = text(get(parameters, "userName"));
  if (named) return { name: named };
  // A refused call can lack its parameters, so their absence does not prove that it named no user.
  const saysSo = !failed || (isFields(parameters) && Object.keys(parameters).length > 0);
  if (ACTS_ON_CALLER.has(name) && saysSo) {
    const uid = text(get(record, "userIdentity", "arn"));
    const caller = text(get(record, "userIdentity", "userName"));
    if (uid || caller) return { ...(uid && { uid }), ...(caller && { name: caller }) };
  }
  missing.push("user.name");
  return { name: NOT_PROVIDED };
}

/** The role that a call changes. */
function readChangedRole(record: Fields, name: string, missing: string[]): IamRole {
  const named =
    name === "CreateServiceLinkedRole"
      ? text(get(record, "responseElements", "role", "roleName"))
      : text(get(record, "requestParameters", "roleName"));
  if (!named) missing.push("iam_role.name");
  return { name: named ?? NOT_PROVIDED };
}

function convertEvent(record: Fields, line: string, time: number, original_time: string | undefined): NormalizedEvent {
  const missing: string[] = [];
  const name = text(get(record, "eventName"));
  const source = text(get(record, "eventSource"));
  const region = text(get(record, "awsRegion"));
  const account = text(get(record, "recipientAccountId"));
  const user_agent = text(get(record, "userAgent"));
  const eventCategory = text(get(record, "eventCategory"));
  const identity = get(record, "userIdentity");
  const readOnly = get(record, "readOnly");

  if (typeof readOnly !== "boolean") missing.push("activity_id");
  if (!name) missing.push("api.operation");
  if (!source) missing.push("api.service.name");
  if (!region) missing.push("cloud.region");
  if (!account) missing.push("cloud.account.uid");

  const common = {
    time,
    severity_id: 0,
    metadata: metadata("CloudTrail", original_time),
    cloud: cloud(account, region),
    api: { operation: name ?? NOT_PROVIDED, ...(source && { service: { name: source } }) },
    src_endpoint: readSource(record, missing),
    ...(user_agent && { http_request: { user_agent } }),
    ...readStatus(record, source, missing),
    raw_data: line,
    ...(eventCategory && { unmapped: { eventCategory } }),
  } satisfies Partial<OcsfEvent>;

  // A call that is marked as read-only changed nothing, so it is no change to a user or a role.
  if (readOnly !== true && name && source === SIGN_IN && name === "ConsoleLogin") {
    const iam_role = readRole(identity);
    const event: Authentication = {
      class_uid: 3002,
      category_uid: 3,
      ...(readOnly === false ? { activity_id: 1, type_uid: 300201 } : { activity_id: 0, type_uid: 300200 }),
      ...common,
      user: readCaller(identity, "user", missing),
      service: { name: source },
      ...(iam_role && { actor: { iam_role } }),
    };
    return { event, missing };
  }

  const userCall = readOnly !== true && name && source === IAM ? USER_CALLS.get(name) : undefined;
  if (name && userCall) {
    const event: UserManagement = {
      class_uid: 3007,
      category_uid: 3,
      ...(readOnly === false ? userCall : { activity_id: 0, type_uid: 300700 }),
      ...common,
      actor: readActor(identity, missing),
      user: readChangedUser(record, name, common.status_id === 2, missing),
    };
    return { event, missing };
  }

  const roleCall = readOnly !== true && name && source === IAM ? ROLE_CALLS.get(name) : undefined;
  if (name && roleCall) {
    const event: RoleManagement = {
      class_uid: 3008,
      category_uid: 3,
      ...(readOnly === false ? roleCall : { activity_id: 0, type_uid: 300800 }),
      ...common,
      actor: readActor(identity, missing),
      iam_role: readChangedRole(record, name, missing),
    };
    return { event, missing };
  }

  const event: ApiActivity = {
    class_uid: 6003,
    category_uid: 6,
    ...apiKind(name, readOnly),
    ...common,
    actor: readActor(identity, missing),
  };
  return { event, missing };
}

export const cloudTrail: Normalizer = {
  convert(original, context) {
    const read = readLine(original);
    if ("problem" in read) return read.problem;
    const { record, line } = read;
    const scope = accountScope(text(get(record, "recipientAccountId")), record, ["recipientAccountId"], context);
    const written = get(record, "eventTime");
    // Only text is a time here: a number such as 2026 would be read as a year.
    const original_time = typeof written === "string" ? text(written) : undefined;
    const time = readDate(original_time);
    if (time === undefined) return { ...NO_USABLE_TIME, scope };
    return { outcome: "converted", scope, events: [convertEvent(record, line, time, original_time)] };
  },
};
