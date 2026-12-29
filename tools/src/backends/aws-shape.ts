/**
 * Writes OCSF events back in the AWS shape that the tools return today.
 *
 * Stage 2 removes this file, when the tools return OCSF events. Values come from the event.
 * The original record is used only for what the event cannot hold exactly, and to tell which
 * values are missing: see gaps.ts.
 */

import { get, wholeNumber } from "../aws/fields.js";
import { SEVERITY_NAMES } from "../severity.js";
import type { CloudTrailEvent, DnsQuery, FlowLog, S3AccessLog, SecurityFinding } from "../types.js";
import type { LoadedRecord } from "./aws-records.js";
import { accessKeyOf, errorCodeOf, instanceOf, keyOf, severityLevelOf } from "./event-values.js";
import { CLOUDTRAIL_FIELDS, DNS_FIELDS, FINDING_FIELDS, FLOW_FIELDS, S3_FIELDS, withGaps } from "./gaps.js";

export function toCloudTrailEvent(record: LoadedRecord): CloudTrailEvent {
  const { values, gaps } = withGaps(record, CLOUDTRAIL_FIELDS);
  const { principal, recipientAccountId, ...call } = values;
  return {
    scope: record.scope,
    original: { id: record.id },
    ...call,
    errorCode: errorCodeOf(record),
    principal,
    accessKeyId: accessKeyOf(record),
    recipientAccountId,
    ...gaps,
    raw: record.raw,
  };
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

export function toS3AccessLog(record: LoadedRecord): S3AccessLog {
  const { values, gaps } = withGaps(record, S3_FIELDS);
  const { httpStatus, userAgent, ...request } = values;
  const { event } = record;
  const response = event.class_uid === 6005 ? event.http_response : undefined;
  return {
    scope: record.scope,
    original: { id: record.id },
    ...request,
    key: keyOf(record),
    httpStatus,
    errorCode: errorCodeOf(record),
    // OCSF has no response without a status, so then the event does not hold the length.
    bytesSent: (response ? response.body_length : wholeNumber(get(record.raw, "bytes_sent"))) ?? null,
    userAgent,
    ...gaps,
    raw: record.raw,
  };
}
