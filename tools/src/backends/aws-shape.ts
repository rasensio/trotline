/**
 * Writes OCSF events back in the AWS shape that the tools return today.
 *
 * Stage 2 removes this file, when the tools return OCSF events. Values come from the event.
 * The original record is used only for what the event cannot hold exactly, and to tell which
 * values are missing or not shown: see gaps.ts and not-shown.ts.
 */

import { get, wholeNumber } from "../aws/fields.js";
import { SEVERITY_NAMES } from "../severity.js";
import type { EventClass } from "../event-classes.js";
import type { ActivityEvent, DnsQuery, EvidenceSource, FlowLog, S3AccessLog, SecurityFinding } from "../types.js";
import type { LoadedRecord } from "./aws-records.js";
import { accessKeyOf, callClassOf, errorCodeOf, instanceOf, keyOf, severityLevelOf, signInResultOf } from "./event-values.js";
import {
  CLOUDTRAIL_FIELDS,
  CONNECTION_FIELDS,
  DATA_ACCESS_FIELDS,
  DNS_FIELDS,
  DNS_LOOKUP_FIELDS,
  FINDING_FIELDS,
  FLOW_FIELDS,
  S3_FIELDS,
  withGaps,
} from "./gaps.js";
import { DOCUMENTED, notShownBy, type NotShown, type ShownField } from "./not-shown.js";

/** Adds what the event leaves out of its record. */
const withNotShown = <T extends object>(record: LoadedRecord, event: T, notShown: (record: LoadedRecord, event: object) => NotShown): T & NotShown => ({
  ...event,
  ...notShown(record, event),
});

/** The places of the returned fields that gaps.ts does not hold, because an empty value is an answer there. */
const at = (...paths: string[]): ShownField => ({ from: paths.map((path) => path.split(".")) });
const S3_DETAILS = { key: at("key"), errorCode: at("error_code"), bytesSent: at("bytes_sent") };
const DNS_DETAILS = { scope: at("account_id"), srcInstance: at("srcids.instance") };
const FLOW_DETAILS = { scope: at("account-id") };

const notShownInCall = notShownBy({ ...CLOUDTRAIL_FIELDS, errorCode: at("errorCode"), accessKeyId: at("userIdentity.accessKeyId") }, DOCUMENTED.cloudTrail);
const notShownInDataAccess = notShownBy({ ...DATA_ACCESS_FIELDS, ...S3_DETAILS }, DOCUMENTED.s3Access);
const notShownInS3AccessLog = notShownBy({ ...S3_FIELDS, ...S3_DETAILS }, DOCUMENTED.s3Access);
const notShownInDnsLookup = notShownBy({ ...DNS_LOOKUP_FIELDS, ...DNS_DETAILS }, DOCUMENTED.dns);
const notShownInDnsQuery = notShownBy({ ...DNS_FIELDS, ...DNS_DETAILS }, DOCUMENTED.dns);
const notShownInConnection = notShownBy({ ...CONNECTION_FIELDS, ...FLOW_DETAILS }, DOCUMENTED.flowLogs);
const notShownInFlowLog = notShownBy({ ...FLOW_FIELDS, ...FLOW_DETAILS }, DOCUMENTED.flowLogs);
const notShownInFinding = notShownBy({ ...FINDING_FIELDS, scope: at("accountId", "AccountId") }, DOCUMENTED.findings);

/** What every event of a search over all classes starts with. */
const startOf = ({ scope, id }: LoadedRecord, eventClass: EventClass, source: EvidenceSource) => ({ scope, class: eventClass, source, original: { id } });

export function toCallEvent(record: LoadedRecord): ActivityEvent {
  const { values, gaps } = withGaps(record, CLOUDTRAIL_FIELDS);
  const { actor, recipientAccountId, ...call } = values;
  const signInResult = signInResultOf(record);
  const event = {
    ...startOf(record, callClassOf(record), "cloudTrail"),
    ...call,
    errorCode: errorCodeOf(record),
    ...(signInResult && { signInResult }),
    actor,
    accessKeyId: accessKeyOf(record),
    recipientAccountId,
    ...gaps,
  };
  return withNotShown(record, event, notShownInCall);
}

export function toDataAccessEvent(record: LoadedRecord): ActivityEvent {
  const { values, gaps } = withGaps(record, DATA_ACCESS_FIELDS);
  const { httpStatus, userAgent, ...request } = values;
  const event = {
    ...startOf(record, "data-access", "s3Access"),
    ...request,
    key: keyOf(record),
    httpStatus,
    errorCode: errorCodeOf(record),
    bytesSent: bytesSentOf(record),
    userAgent,
    ...gaps,
  };
  return withNotShown(record, event, notShownInDataAccess);
}

export function toDnsLookupEvent(record: LoadedRecord): ActivityEvent {
  const { values, gaps } = withGaps(record, DNS_LOOKUP_FIELDS);
  const event = { ...startOf(record, "dns-lookup", "dns"), ...values, srcInstance: instanceOf(record), ...gaps };
  return withNotShown(record, event, notShownInDnsLookup);
}

export function toConnectionEvent(record: LoadedRecord): ActivityEvent {
  const { values, gaps } = withGaps(record, CONNECTION_FIELDS);
  const event = { ...startOf(record, "network-connection", "flowLogs"), ...values, ...gaps };
  return withNotShown(record, event, notShownInConnection);
}

export function toFinding(record: LoadedRecord): SecurityFinding {
  const { values, gaps } = withGaps(record, FINDING_FIELDS);
  const { id, type, ...rest } = values;
  const severity = SEVERITY_NAMES[severityLevelOf(record)];
  const event = { scope: record.scope, original: { id: record.id }, id, type, severity, ...rest, ...gaps };
  return withNotShown(record, event, notShownInFinding);
}

export function toDnsQuery(record: LoadedRecord): DnsQuery {
  const { values, gaps } = withGaps(record, DNS_FIELDS);
  const { region, ...query } = values;
  const event = { scope: record.scope, original: { id: record.id }, ...query, srcInstance: instanceOf(record), region, ...gaps };
  return withNotShown(record, event, notShownInDnsQuery);
}

export function toFlowLog(record: LoadedRecord): FlowLog {
  const { values, gaps } = withGaps(record, FLOW_FIELDS);
  const event = { scope: record.scope, original: { id: record.id }, ...values, ...gaps };
  return withNotShown(record, event, notShownInFlowLog);
}

/** OCSF has no response without a status, so then the event does not hold the length. */
function bytesSentOf({ event, raw }: LoadedRecord): number | null {
  const response = event.class_uid === 6005 ? event.http_response : undefined;
  return (response ? response.body_length : wholeNumber(get(raw, "bytes_sent"))) ?? null;
}

export function toS3AccessLog(record: LoadedRecord): S3AccessLog {
  const { values, gaps } = withGaps(record, S3_FIELDS);
  const { httpStatus, userAgent, ...request } = values;
  const event = {
    scope: record.scope,
    original: { id: record.id },
    ...request,
    key: keyOf(record),
    httpStatus,
    errorCode: errorCodeOf(record),
    bytesSent: bytesSentOf(record),
    userAgent,
    ...gaps,
  };
  return withNotShown(record, event, notShownInS3AccessLog);
}
