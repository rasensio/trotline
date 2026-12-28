/**
 * Reads the values that the tools filter, group and order by from OCSF events.
 *
 * A value that the source did not supply is "", as the tools have always answered. Whether it
 * was supplied is read from `missing`, never from the words that stand for a gap: a log can
 * hold the same words.
 */

import type { NetworkEndpoint, OcsfEvent, User } from "../ocsf/types.js";
import type { LoadedRecord } from "./aws-records.js";

const LIST = 5;
const READ = 2;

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

/** The first value that names the caller. */
export function callerOf({ event, missing }: LoadedRecord): string {
  const { user, path } = callerIn(event);
  const role = event.actor?.iam_role;
  const name = missing.has(`${path}.name`) ? undefined : user?.name;
  return user?.uid ?? name ?? role?.uid ?? role?.name ?? user?.uid_alt ?? user?.type ?? "unknown";
}

export const accessKeyOf = ({ event }: LoadedRecord): string | null => callerIn(event).user?.credential_uid ?? null;

export const recordedAccountOf = ({ event }: LoadedRecord): string | null => event.cloud?.account?.uid ?? null;

/** The account an event was recorded in, else the account of the caller. */
export const accountOf = (record: LoadedRecord): string | null =>
  recordedAccountOf(record) ?? callerIn(record.event).user?.account?.uid ?? null;

/** The numbers of an activity mean something else in each class, so the class counts too. */
export function readOnlyOf({ event }: LoadedRecord): boolean | null {
  if (event.activity_id === 0) return null;
  return event.class_uid === 6003 && (event.activity_id === READ || event.activity_id === LIST);
}

/** The error code. A failed sign-in can lack one: see `status_id` for whether an event failed. */
export const errorCodeOf = ({ event }: LoadedRecord): string | null => event.status_code ?? null;
