/**
 * Converts S3 server access log records, one JSON record per line, as
 * docs/ocsf-aws-mapping.md describes. The log writes "-" for a missing value, and names no
 * account.
 */

import type { NormalizedEvent, Normalizer } from "../normalizer.js";
import type { DatastoreActivity, File } from "../ocsf/types.js";
import {
  NOT_PROVIDED,
  NO_USABLE_TIME,
  cloud,
  get,
  logText,
  metadata,
  plainNumber,
  readDate,
  readEndpoint,
  readLine,
  wholeNumber,
  type Fields,
} from "./fields.js";

const MONTHS = new Map(
  ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((name, i) => [
    name,
    String(i + 1).padStart(2, "0"),
  ]),
);

/**
 * "[28/Aug/2026:16:11:22 +0000]" as ISO 8601. S3 always writes UTC. Other text stays as it is,
 * also when its month is not known.
 */
export function isoOfS3Time(written: string): string {
  const [, day, name, year, hours, minutes, seconds] =
    /\[(\d{2})\/(\w{3})\/(\d{4}):(\d{2}):(\d{2}):(\d{2})\s/.exec(written) ?? [];
  const month = MONTHS.get(name);
  return month ? `${year}-${month}-${day}T${hours}:${minutes}:${seconds}Z` : written;
}

type Activity = Pick<DatastoreActivity, "activity_id" | "activity_name" | "type_uid">;

const READ: Activity = { activity_id: 1, type_uid: 600501 };
const WRITE: Activity = { activity_id: 5, type_uid: 600505 };
const DELETE: Activity = { activity_id: 7, type_uid: 600507 };
const LIST: Activity = { activity_id: 8, type_uid: 600508 };

/** By the whole operation, and then by its second part, which is the method. */
const OPERATIONS = new Map([
  ["REST.GET.BUCKET", LIST],
  ["REST.GET.BUCKETVERSIONS", LIST],
  ["REST.POST.MULTI_OBJECT_DELETE", DELETE],
]);
const METHODS = new Map([
  ["GET", READ],
  ["HEAD", READ],
  ["PUT", WRITE],
  ["POST", WRITE],
  ["COPY", WRITE],
  ["DELETE", DELETE],
]);

function readActivity(operation: string | undefined): Activity {
  if (!operation) return { activity_id: 0, type_uid: 600500 };
  // S3 logs a copy twice. This record is about the object that was read.
  if (/^REST\.COPY\..*_GET$/.test(operation)) return READ;
  return (
    OPERATIONS.get(operation) ??
    METHODS.get(operation.split(".")[1]) ?? { activity_id: 99, activity_name: operation, type_uid: 600599 }
  );
}

function readFile(key: string): File {
  return { name: key.slice(key.lastIndexOf("/") + 1) || key, path: key, type_id: 0 };
}

function convertRequest(record: Fields, line: string, time: number, original_time: string | undefined): NormalizedEvent {
  const missing: string[] = [];
  const requester = logText(get(record, "requester"));
  const bucket = logText(get(record, "bucket"))?.replace(/-$/, "");
  const operation = logText(get(record, "operation"));
  const key = logText(get(record, "key"));
  const code = plainNumber(get(record, "http_status"));
  const body_length = wholeNumber(get(record, "bytes_sent"));
  const status_code = logText(get(record, "error_code"));
  const user_agent = logText(get(record, "user_agent"));
  if (!requester) missing.push("actor.user.uid", "actor.user.name");
  if (!bucket) missing.push("databucket.name");
  if (!operation) missing.push("api.operation");
  if (code === undefined) missing.push("http_response.code");
  const event: DatastoreActivity = {
    class_uid: 6005,
    category_uid: 6,
    ...readActivity(operation),
    time,
    severity_id: 0,
    metadata: metadata("S3", original_time),
    cloud: cloud(undefined),
    api: { operation: operation ?? NOT_PROVIDED },
    actor: { user: requester ? { uid: requester } : { name: NOT_PROVIDED } },
    src_endpoint: readEndpoint(logText(get(record, "remote_ip")), "src_endpoint", missing),
    databucket: { name: bucket || NOT_PROVIDED, type_id: 1, ...(key && { file: readFile(key) }) },
    ...(user_agent && { http_request: { user_agent } }),
    ...(code !== undefined && { http_response: { code, ...(body_length !== undefined && { body_length }) } }),
    status_id: status_code ? 2 : 1,
    ...(status_code && { status_code }),
    raw_data: line,
  };
  return { event, missing };
}

export const s3Access: Normalizer = {
  convert(original) {
    const read = readLine(original);
    if ("problem" in read) return read.problem;
    const { record, line } = read;
    const original_time = logText(get(record, "time"));
    const time = readDate(isoOfS3Time(original_time ?? ""));
    if (time === undefined) return NO_USABLE_TIME;
    return { outcome: "converted", events: [convertRequest(record, line, time, original_time)] };
  },
};
