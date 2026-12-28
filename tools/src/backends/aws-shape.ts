/**
 * Writes OCSF events back in the AWS shape that the tools return today.
 *
 * Stage 2 removes this file, when the tools return OCSF events. Values come from the event.
 * `raw` is used only for what the event cannot hold exactly, and each such place says why.
 */

import type { CloudTrailEvent } from "../types.js";
import type { LoadedRecord } from "./aws-records.js";
import {
  accessKeyOf,
  callerOf,
  errorCodeOf,
  operationOf,
  readOnlyOf,
  recordedAccountOf,
  regionOf,
  serviceOf,
  sourceAddressOf,
  userAgentOf,
} from "./event-values.js";

export function toCloudTrailEvent(record: LoadedRecord): CloudTrailEvent {
  const category = record.event.unmapped?.eventCategory;
  return {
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
