/**
 * Writes OCSF events back in the AWS shape that the tools return today.
 *
 * Stage 2 removes this file, when the tools return OCSF events. Values come from the event.
 * `raw` is used only for what the event cannot hold exactly, and each such place says why.
 */

import { RESULTS } from "../aws/dns.js";
import { get, text, wholeNumber } from "../aws/fields.js";
import { readSeconds } from "../aws/flow-logs.js";
import { isoOfS3Time } from "../aws/s3-access.js";
import type { OcsfEvent } from "../ocsf/types.js";
import type { CloudTrailEvent, DnsQuery, FlowLog, S3AccessLog, SecurityFinding } from "../types.js";
import type { LoadedRecord } from "./aws-records.js";
import {
  accessKeyOf,
  bucketOf,
  callerOf,
  descriptionOf,
  errorCodeOf,
  findingIdOf,
  findingTypeOf,
  flowActionOf,
  flowSourceOf,
  flowTargetOf,
  flowTargetPortOf,
  instanceOf,
  keyOf,
  operationOf,
  queryNameOf,
  readOnlyOf,
  recordedAccountOf,
  regionOf,
  resourceTypeOf,
  s3OperationOf,
  s3SourceOf,
  scoreOf,
  serviceOf,
  sourceAddressOf,
  titleOf,
  userAgentOf,
  writtenGap,
} from "./event-values.js";

/** The event, when it has the class that its log gives. */
function ofClass<C extends OcsfEvent["class_uid"]>({ event }: LoadedRecord, classUid: C) {
  const isOfClass = (e: OcsfEvent): e is Extract<OcsfEvent, { class_uid: C }> => e.class_uid === classUid;
  return isOfClass(event) ? event : undefined;
}

export function toCloudTrailEvent(record: LoadedRecord): CloudTrailEvent {
  const category = record.event.unmapped?.eventCategory;
  return {
    original: { id: record.id },
    eventTime: record.timeText,
    eventSource: serviceOf(record),
    eventName: operationOf(record),
    awsRegion: regionOf(record),
    sourceIPAddress: sourceAddressOf(record),
    userAgent: userAgentOf(record),
    eventCategory: typeof category === "string" ? category : "Management",
    readOnly: readOnlyOf(record),
    errorCode: errorCodeOf(record),
    principal: callerOf(record),
    accessKeyId: accessKeyOf(record),
    recipientAccountId: recordedAccountOf(record),
    raw: record.raw,
  };
}

export function toFinding(record: LoadedRecord): SecurityFinding {
  // The event holds this time in milliseconds, not how it was written.
  const created = get(record.raw, "createdAt") ?? get(record.raw, "CreatedAt");
  return {
    original: { id: record.id },
    id: findingIdOf(record),
    type: findingTypeOf(record),
    severity: scoreOf(record),
    title: titleOf(record),
    description: descriptionOf(record),
    region: regionOf(record),
    resource: resourceTypeOf(record),
    createdAt: created === "" ? "" : (text(created) ?? null),
    raw: record.raw,
  };
}

const RESULT_NAMES = new Map([...RESULTS].map(([name, { rcode_id }]) => [rcode_id, name]));

export function toDnsQuery(record: LoadedRecord): DnsQuery {
  const event = ofClass(record, 4003);
  const result = event?.rcode_id === undefined ? undefined : RESULT_NAMES.get(event.rcode_id);
  return {
    original: { id: record.id },
    queryTimestamp: record.timeText,
    queryName: queryNameOf(record),
    queryType: event?.query?.type ?? "",
    rcode: result ?? event?.rcode ?? "",
    srcAddr: sourceAddressOf(record),
    srcInstance: instanceOf(record),
    region: regionOf(record),
    raw: record.raw,
  };
}

/** Seconds since 1970 as ISO 8601. Other text was written as a date, and stays as it is. */
function isoOfFlowTime(written: string): string {
  const time = readSeconds(written);
  return time === undefined ? written : new Date(time).toISOString();
}

export function toFlowLog(record: LoadedRecord): FlowLog {
  const event = ofClass(record, 4001);
  const connection = event?.connection_info;
  const end = get(record.raw, "end");
  return {
    original: { id: record.id },
    start: isoOfFlowTime(record.timeText),
    // The event leaves out an end that cannot be read, and does not hold how a date was written.
    end:
      event?.end_time !== undefined && readSeconds(end) !== undefined
        ? new Date(event.end_time).toISOString()
        : (text(end) ?? ""),
    interfaceId: event?.device?.interface_uid ?? writtenGap(record, "interface-id"),
    srcAddr: flowSourceOf(record),
    dstAddr: flowTargetOf(record),
    srcPort: event?.src_endpoint?.port ?? null,
    dstPort: flowTargetPortOf(record),
    protocol: connection?.protocol_num?.toString() ?? connection?.protocol_name ?? writtenGap(record, "protocol"),
    packets: event?.traffic?.packets ?? null,
    bytes: event?.traffic?.bytes ?? null,
    action: flowActionOf(record),
    logStatus: event?.status_code ?? writtenGap(record, "log-status"),
    raw: record.raw,
  };
}

export function toS3AccessLog(record: LoadedRecord): S3AccessLog {
  const event = ofClass(record, 6005);
  const response = event?.http_response;
  return {
    original: { id: record.id },
    time: isoOfS3Time(record.timeText),
    bucket: bucketOf(record),
    remoteIp: s3SourceOf(record),
    requester: event?.actor.user?.uid ?? writtenGap(record, "requester"),
    operation: s3OperationOf(record),
    key: keyOf(record),
    // OCSF takes a status that is a number only, so the event leaves out any other text.
    httpStatus: response?.code.toString() ?? text(get(record.raw, "http_status")) ?? "",
    errorCode: errorCodeOf(record),
    // OCSF has no response without a status, so then the event does not hold the length.
    bytesSent: (response ? response.body_length : wholeNumber(get(record.raw, "bytes_sent"))) ?? null,
    userAgent: userAgentOf(record) || writtenGap(record, "user_agent"),
    raw: record.raw,
  };
}
