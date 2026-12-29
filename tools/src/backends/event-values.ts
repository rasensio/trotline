/**
 * Reads the values that the tools filter, group and order by from OCSF events.
 *
 * A value that the source did not supply is "" here, or a stand-in such as "unknown", so that
 * filters find the same records as always. gaps.ts names the gaps in the answers. Whether a
 * value was supplied is read from `missing`, never from the words that stand for a gap: a log
 * can hold the same words.
 */

import { SIGN_IN } from "../aws/cloudtrail.js";
import { get } from "../aws/fields.js";
import type { EventClass } from "../event-classes.js";
import type { NetworkEndpoint, OcsfEvent, User } from "../ocsf/types.js";
import { SEVERITY_NAMES, type SeverityLevel } from "../severity.js";
import type { SignInResult } from "../types.js";
import type { LoadedRecord } from "./aws-records.js";

const LIST = 5;
const READ = 2;

/** What each activity on stored data does. Unknown (0) and Other (99) do not say it. */
const READS_DATA = new Map<number, boolean>([[1, true], [8, true], [5, false], [7, false]]);

export const operationOf = ({ event, missing }: LoadedRecord): string =>
  missing.has("api.operation") ? "" : (event.api?.operation ?? "");

export const serviceOf = ({ event }: LoadedRecord): string => event.api?.service?.name ?? "";

export const regionOf = ({ event }: LoadedRecord): string => event.cloud?.region ?? "";

export const userAgentOf = ({ event }: LoadedRecord): string =>
  ("http_request" in event ? event.http_request?.user_agent : undefined) ?? "";

function sourceEndpoint(event: OcsfEvent): NetworkEndpoint | undefined {
  return "src_endpoint" in event ? event.src_endpoint : undefined;
}

const addressIn = (endpoint: NetworkEndpoint | undefined): string => endpoint?.ip ?? endpoint?.svc_name ?? endpoint?.name ?? "";

/** An address, or the name that the source gives instead of one. */
export const sourceAddressOf = ({ event, missing }: LoadedRecord): string =>
  missing.has("src_endpoint.ip") ? "" : addressIn(sourceEndpoint(event));

/** The user who acts, and where the event keeps it. */
function callerIn(event: OcsfEvent): { user: User | undefined; path: string } {
  return event.class_uid === 3002 ? { user: event.user, path: "user" } : { user: event.actor?.user, path: "actor.user" };
}

/** The first value that names the caller, if any does. */
export function namedCallerOf({ event, missing }: LoadedRecord): string | undefined {
  const { user, path } = callerIn(event);
  const role = event.actor?.iam_role;
  const name = missing.has(`${path}.name`) ? undefined : user?.name;
  return user?.uid ?? name ?? role?.uid ?? role?.name ?? user?.uid_alt ?? user?.type;
}

export const callerOf = (record: LoadedRecord): string => namedCallerOf(record) ?? "unknown";

export const accessKeyOf = ({ event }: LoadedRecord): string | null => callerIn(event).user?.credential_uid ?? null;

export const recordedAccountOf = ({ event }: LoadedRecord): string | null => event.cloud?.account?.uid ?? null;

/** The numbers of an activity mean something else in each class, so the class counts too. */
export function readOnlyOf({ event }: LoadedRecord): boolean | null {
  if (event.activity_id === 0) return null;
  if (event.class_uid === 6005) return READS_DATA.get(event.activity_id) ?? null;
  return event.class_uid === 6003 && (event.activity_id === READ || event.activity_id === LIST);
}

/** The error code. A failed sign-in can lack one: see `status_id` for whether an event failed. */
export const errorCodeOf = ({ event }: LoadedRecord): string | null => event.status_code ?? null;

const SIGN_IN_RESULTS = new Map<number, SignInResult>([[1, "succeeded"], [2, "failed"]]);

/** The result of a sign-in, or undefined for an event of another service. A read-only sign-in event counts too. */
export const signInResultOf = (record: LoadedRecord): SignInResult | undefined =>
  serviceOf(record) === SIGN_IN ? (SIGN_IN_RESULTS.get(record.event.status_id ?? 0) ?? "unclear") : undefined;

const CALL_CLASSES = new Map<number, EventClass>([[3002, "sign-in"], [3007, "user-change"], [3008, "role-change"]]);

/** The class of a recorded call. */
export const callClassOf = ({ event }: LoadedRecord): EventClass => CALL_CLASSES.get(event.class_uid) ?? "api-activity";

// --- DNS, flow and S3 access logs ---

/**
 * What stands in the record for a value that it does not have. S3 and flow logs write "-",
 * which the event never holds. The tools find these records by "-".
 */
const writtenGap = ({ raw }: LoadedRecord, field: string): string => (get(raw, field) === "-" ? "-" : "");

export const queryNameOf = ({ event, missing }: LoadedRecord): string =>
  event.class_uid === 4003 && !missing.has("query.hostname") ? (event.query?.hostname ?? "") : "";

export const instanceOf = ({ event }: LoadedRecord): string | null => sourceEndpoint(event)?.instance_uid ?? null;

export const flowSourceOf = (record: LoadedRecord): string => sourceAddressOf(record) || writtenGap(record, "srcaddr");

export const flowTargetOf = (record: LoadedRecord): string => {
  const { event, missing } = record;
  if (missing.has("dst_endpoint.ip")) return writtenGap(record, "dstaddr");
  return addressIn(event.class_uid === 4001 ? event.dst_endpoint : undefined);
};

export const flowTargetPortOf = ({ event }: LoadedRecord): number | null =>
  (event.class_uid === 4001 ? event.dst_endpoint?.port : undefined) ?? null;

/** ACCEPT or REJECT, or the text of any other action. */
export function flowActionOf(record: LoadedRecord): string {
  const { event } = record;
  if (event.action_id === 1) return "ACCEPT";
  if (event.action_id === 2) return "REJECT";
  return event.action_id === 99 && event.action ? event.action : writtenGap(record, "action");
}

export const s3SourceOf = (record: LoadedRecord): string => sourceAddressOf(record) || writtenGap(record, "remote_ip");

export const requesterOf = ({ event }: LoadedRecord): string | undefined =>
  event.class_uid === 6005 ? event.actor.user?.uid : undefined;

/** Never "-", because the hyphen at the end of a bucket name is removed. */
export const bucketOf = ({ event, missing }: LoadedRecord): string =>
  event.class_uid === 6005 && !missing.has("databucket.name") ? (event.databucket?.name ?? "") : "";

export const keyOf = (record: LoadedRecord): string =>
  (record.event.class_uid === 6005 ? record.event.databucket?.file?.path : undefined) ?? writtenGap(record, "key");

export const s3OperationOf = (record: LoadedRecord): string => operationOf(record) || writtenGap(record, "operation");

export const isFailure = ({ event }: LoadedRecord): boolean => event.status_id === 2;

// --- Findings ---

const findingInfo = ({ event }: LoadedRecord) => (event.class_uid === 2004 ? event.finding_info : undefined);

export const findingIdOf = (record: LoadedRecord): string =>
  record.missing.has("finding_info.uid") ? "" : (findingInfo(record)?.uid ?? "");

export const findingTypeOf = (record: LoadedRecord): string => findingInfo(record)?.types?.[0] ?? "";

export const titleOf = (record: LoadedRecord): string => findingInfo(record)?.title ?? "";

export const descriptionOf = (record: LoadedRecord): string => findingInfo(record)?.desc ?? "";

/** The level of OCSF. Other (99) has no place in the order, so it counts as Unknown. */
export const severityLevelOf = ({ event }: LoadedRecord): SeverityLevel => {
  const level = event.severity_id;
  return level in SEVERITY_NAMES ? (level as SeverityLevel) : 0;
};

/** The score of the source. It orders the findings of one level. */
export function recordedScoreOf({ event }: LoadedRecord): number | undefined {
  const score = event.unmapped?.Severity;
  return typeof score === "number" ? score : undefined;
}

export const scoreOf = (record: LoadedRecord): number => recordedScoreOf(record) ?? 0;

/** Every resource of a finding has the same type. */
export const resourceTypeOf = ({ event }: LoadedRecord): string | null =>
  (event.class_uid === 2004 ? event.resources?.[0]?.type : undefined) ?? null;
