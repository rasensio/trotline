/**
 * Writes OCSF events back in the AWS shape that the tools return today.
 *
 * Stage 2 removes this file, when the tools return OCSF events. Values come from the event.
 * The original record is used only for what the event cannot hold exactly, and to tell which
 * values are missing: see gaps.ts.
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

/** What every event of a search over all classes starts with. */
const startOf = ({ scope, id }: LoadedRecord, eventClass: EventClass, source: EvidenceSource) => ({ scope, class: eventClass, source, original: { id } });

export function toCallEvent(record: LoadedRecord): ActivityEvent {
  const { values, gaps } = withGaps(record, CLOUDTRAIL_FIELDS);
  const { actor, recipientAccountId, ...call } = values;
  const signInResult = signInResultOf(record);
  return {
    ...startOf(record, callClassOf(record), "cloudTrail"),
    ...call,
    errorCode: errorCodeOf(record),
    ...(signInResult && { signInResult }),
    actor,
    accessKeyId: accessKeyOf(record),
    recipientAccountId,
    ...gaps,
    raw: record.raw,
  };
}

export function toDataAccessEvent(record: LoadedRecord): ActivityEvent {
  const { values, gaps } = withGaps(record, DATA_ACCESS_FIELDS);
  const { httpStatus, userAgent, ...request } = values;
  return {
    ...startOf(record, "data-access", "s3Access"),
    ...request,
    key: keyOf(record),
    httpStatus,
    errorCode: errorCodeOf(record),
    bytesSent: bytesSentOf(record),
    userAgent,
    ...gaps,
    raw: record.raw,
  };
}

export function toDnsLookupEvent(record: LoadedRecord): ActivityEvent {
  const { values, gaps } = withGaps(record, DNS_LOOKUP_FIELDS);
  return { ...startOf(record, "dns-lookup", "dns"), ...values, srcInstance: instanceOf(record), ...gaps, raw: record.raw };
}

export function toConnectionEvent(record: LoadedRecord): ActivityEvent {
  const { values, gaps } = withGaps(record, CONNECTION_FIELDS);
  return { ...startOf(record, "network-connection", "flowLogs"), ...values, ...gaps, raw: record.raw };
}

export function toFinding(record: LoadedRecord): SecurityFinding {
  const { values, gaps } = withGaps(record, FINDING_FIELDS);
  const { id, type, ...rest } = values;
  const severity = SEVERITY_NAMES[severityLevelOf(record)];
  return { scope: record.scope, original: { id: record.id }, id, type, severity, ...rest, ...gaps, raw: record.raw };
}

export function toDnsQuery(record: LoadedRecord): DnsQuery {
  const { values, gaps } = withGaps(record, DNS_FIELDS);
  const { region, ...query } = values;
  return { scope: record.scope, original: { id: record.id }, ...query, srcInstance: instanceOf(record), region, ...gaps, raw: record.raw };
}

export function toFlowLog(record: LoadedRecord): FlowLog {
  const { values, gaps } = withGaps(record, FLOW_FIELDS);
  return { scope: record.scope, original: { id: record.id }, ...values, ...gaps, raw: record.raw };
}

/** OCSF has no response without a status, so then the event does not hold the length. */
function bytesSentOf({ event, raw }: LoadedRecord): number | null {
  const response = event.class_uid === 6005 ? event.http_response : undefined;
  return (response ? response.body_length : wholeNumber(get(raw, "bytes_sent"))) ?? null;
}

export function toS3AccessLog(record: LoadedRecord): S3AccessLog {
  const { values, gaps } = withGaps(record, S3_FIELDS);
  const { httpStatus, userAgent, ...request } = values;
  return {
    scope: record.scope,
    original: { id: record.id },
    ...request,
    key: keyOf(record),
    httpStatus,
    errorCode: errorCodeOf(record),
    bytesSent: bytesSentOf(record),
    userAgent,
    ...gaps,
    raw: record.raw,
  };
}
