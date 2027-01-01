/**
 * Says which returned values a source did not supply, and which cannot be read.
 *
 * This is decided from the original record, never from the words that stand for a gap: an
 * attacker can write the same words into a log. The `missing` list of an event is not enough.
 * It leaves out fields that only add detail, and does not tell a missing value from an
 * unreadable one.
 */

import { RESULTS } from "../aws/dns.js";
import { readDate } from "../aws/fields.js";
import { readSeconds } from "../aws/flow-logs.js";
import { isoOfS3Time } from "../aws/s3-access.js";
import { FIRST, get, isFields, text } from "../fields.js";
import { NOT_PROVIDED, NOT_READABLE, type GapWords } from "../gap-words.js";
import type { OcsfEvent } from "../ocsf/types.js";
import type { Gap } from "../types.js";
import type { LoadedRecord } from "./records.js";
import {
  bucketOf,
  descriptionOf,
  findingIdOf,
  findingTypeOf,
  flowActionOf,
  flowSourceOf,
  flowTargetOf,
  flowTargetPortOf,
  namedCallerOf,
  operationOf,
  queryNameOf,
  readOnlyOf,
  recordedAccountOf,
  recordedScoreOf,
  regionOf,
  requesterOf,
  resourceTypeOf,
  s3OperationOf,
  s3SourceOf,
  serviceOf,
  sourceAddressOf,
  titleOf,
  userAgentOf,
} from "./event-values.js";

type Value = string | number | boolean;

/** A field of an answer in which an empty value would hide a gap. */
export interface ReturnedField<V extends Value = Value> {
  /** Every place where the record can hold the value, as a path. */
  from: string[][];
  /** The log writes "-" for a missing value. */
  dashIsGap: boolean;
  /** The value. Null, undefined and empty text mean that it cannot be read. */
  read(record: LoadedRecord): V | null | undefined;
  /** Only for times: they are returned as written, also when they cannot be read. */
  isReadable?(record: LoadedRecord): boolean;
  /** Only for numbers that stand for "Unknown": whether this value says that there is none. */
  isGap?(value: unknown): boolean;
  /** Only for values that are returned in another form: whether `shown` says all that `written` does. */
  rewrites?(written: string, shown: string): boolean;
}

// --- The rule ---------------------------------------------------------------

/** Whether the record has anything in this place, also something that cannot be read. */
export function isSupplied(raw: unknown, path: string[], field: Pick<ReturnedField, "dashIsGap" | "isGap">): boolean {
  const isGap = (value: unknown) =>
    value === undefined || value === null || value === "" || (field.dashIsGap && value === "-") || field.isGap?.(value) === true;
  let value = raw;
  for (const name of path) {
    if (isGap(value)) return false;
    // Something stands where an object should be, so the value may be in it.
    if (!isFields(value) && !(name === FIRST && Array.isArray(value))) return true;
    value = get(value, name);
  }
  return !isGap(value);
}

/** What an answer shows for a field, and what is wrong with it. */
export function readField<V extends Value>(record: LoadedRecord, field: ReturnedField<V>): { value: V | GapWords; gap?: Gap } {
  if (!field.from.some((path) => isSupplied(record.raw, path, field))) return { value: NOT_PROVIDED, gap: "notProvided" };
  const value = field.read(record);
  if (value === undefined || value === null || value === "") return { value: NOT_READABLE, gap: "notReadable" };
  return field.isReadable && !field.isReadable(record) ? { value, gap: "notReadable" } : { value };
}

type Values<F> = { [K in keyof F]: (F[K] extends ReturnedField<infer V> ? V : never) | GapWords };

/** The names of the fields with a gap. A list without names is left out. */
export type GapLists = { [K in Gap]?: string[] };

/** The values of all fields, and the lists that name those with a gap. */
export function withGaps<F extends Record<string, ReturnedField>>(record: LoadedRecord, fields: F): { values: Values<F>; gaps: GapLists } {
  const read = Object.entries(fields).map(([name, field]) => ({ name, ...readField(record, field) }));
  const named = (gap: Gap) => read.filter((field) => field.gap === gap).map(({ name }) => name);
  const [notProvided, notReadable] = [named("notProvided"), named("notReadable")];
  return {
    values: Object.fromEntries(read.map(({ name, value }) => [name, value])) as Values<F>,
    gaps: { ...(notProvided.length > 0 && { notProvided }), ...(notReadable.length > 0 && { notReadable }) },
  };
}

// --- The fields of each answer ----------------------------------------------

type Read<V extends Value> = ReturnedField<V>["read"];

/** A field that the record holds under one name, or under one of several. */
const field = <V extends Value>(names: string | string[], read: Read<V>): ReturnedField<V> => ({
  from: [names].flat().map((name) => name.split(".")),
  dashIsGap: false,
  read,
});

/** As `field`, for S3 access and flow logs. */
const logField = <V extends Value>(name: string, read: Read<V>): ReturnedField<V> => ({ ...field(name, read), dashIsGap: true });

const hasTime = (record: LoadedRecord) => record.time !== undefined;

/** The event, when it has the class that its log gives. */
function ofClass<C extends OcsfEvent["class_uid"]>({ event }: LoadedRecord, classUid: C) {
  const isOfClass = (e: OcsfEvent): e is Extract<OcsfEvent, { class_uid: C }> => e.class_uid === classUid;
  return isOfClass(event) ? event : undefined;
}

export const CLOUDTRAIL_FIELDS = {
  eventTime: { ...field("eventTime", (r) => r.timeText), isReadable: hasTime },
  service: field("eventSource", serviceOf),
  operation: field("eventName", operationOf),
  region: field("awsRegion", regionOf),
  sourceIP: field("sourceIPAddress", sourceAddressOf),
  userAgent: field("userAgent", userAgentOf),
  eventCategory: field("eventCategory", ({ event }) => text(event.unmapped?.eventCategory)),
  readOnly: field("readOnly", readOnlyOf),
  actor: field(
    [
      "userIdentity.arn",
      "userIdentity.userName",
      "userIdentity.sessionContext.sessionIssuer.arn",
      "userIdentity.sessionContext.sessionIssuer.userName",
      "userIdentity.principalId",
      "userIdentity.type",
    ],
    namedCallerOf,
  ),
  recipientAccountId: field("recipientAccountId", recordedAccountOf),
};

/** The event holds the creation time in milliseconds, not how it was written. */
const createdText = ({ raw }: LoadedRecord) => text(get(raw, "createdAt")) ?? text(get(raw, "CreatedAt"));

export const FINDING_FIELDS = {
  id: field(["id", "Id"], findingIdOf),
  type: field(["type", "Type"], findingTypeOf),
  vendorScore: field(["severity", "Severity"], recordedScoreOf),
  title: field(["title", "Title"], titleOf),
  description: field(["description", "Description"], descriptionOf),
  region: field(["region", "Region"], regionOf),
  resource: field(["resource", "Resource.ResourceType"], resourceTypeOf),
  createdAt: { ...field(["createdAt", "CreatedAt"], createdText), isReadable: (r: LoadedRecord) => readDate(createdText(r)) !== undefined },
};

/** The names that DNS answers use, by number. */
export const RESULT_NAMES: ReadonlyMap<number, string> = new Map([...RESULTS].map(([name, { rcode_id }]) => [rcode_id, name]));

export const DNS_FIELDS = {
  queryTimestamp: { ...field("query_timestamp", (r) => r.timeText), isReadable: hasTime },
  // The event has no text for the root name, because the dot at the end is removed.
  queryName: {
    ...field("query_name", (r) => (get(r.raw, "query_name") === "." ? "." : queryNameOf(r))),
    rewrites: (written: string, shown: string) => written === `${shown}.`,
  },
  queryType: field("query_type", (r) => ofClass(r, 4003)?.query?.type),
  rcode: field("rcode", (r) => {
    const event = ofClass(r, 4003);
    return (event?.rcode_id === undefined ? undefined : RESULT_NAMES.get(event.rcode_id)) ?? event?.rcode;
  }),
  srcAddr: field("srcaddr", sourceAddressOf),
  region: field("region", regionOf),
};

/** Seconds since 1970, written as ISO 8601. */
const isSecondsOf = (written: string, shown: string) => Number(written) * 1000 === Date.parse(shown);

/** Seconds since 1970 as ISO 8601. Other text was written as a date, and stays as it is. */
function isoOfFlowTime(written: string): string {
  const time = readSeconds(written);
  return time === undefined ? written : new Date(time).toISOString();
}

export const FLOW_FIELDS = {
  start: { ...logField("start", (r) => isoOfFlowTime(r.timeText)), isReadable: hasTime, rewrites: isSecondsOf },
  // The event does not hold how an end that is a date was written.
  end: {
    ...logField("end", ({ raw }) => isoOfFlowTime(text(get(raw, "end")) ?? "")),
    isReadable: (r: LoadedRecord) => ofClass(r, 4001)?.end_time !== undefined,
    rewrites: isSecondsOf,
  },
  interfaceId: logField("interface-id", (r) => ofClass(r, 4001)?.device?.interface_uid),
  srcAddr: logField("srcaddr", flowSourceOf),
  dstAddr: logField("dstaddr", flowTargetOf),
  srcPort: logField("srcport", (r) => ofClass(r, 4001)?.src_endpoint?.port),
  dstPort: logField("dstport", flowTargetPortOf),
  protocol: logField("protocol", (r) => {
    const connection = ofClass(r, 4001)?.connection_info;
    return connection?.protocol_num?.toString() ?? connection?.protocol_name;
  }),
  packets: logField("packets", (r) => ofClass(r, 4001)?.traffic?.packets),
  bytes: logField("bytes", (r) => ofClass(r, 4001)?.traffic?.bytes),
  action: logField("action", flowActionOf),
  logStatus: logField("log-status", (r) => ofClass(r, 4001)?.status_code),
};

/** Text around the time, or another time zone, is not in the answer. */
const isS3TimeOf = (written: string, shown: string) => /^\[[^\s[\]]+ \+0000\]$/.test(written) && isoOfS3Time(written) === shown;

export const S3_FIELDS = {
  time: { ...logField("time", (r) => (hasTime(r) ? isoOfS3Time(r.timeText) : r.timeText)), isReadable: hasTime, rewrites: isS3TimeOf },
  bucket: { ...logField("bucket", bucketOf), rewrites: (written: string, shown: string) => written === `${shown}-` },
  remoteIp: logField("remote_ip", s3SourceOf),
  requester: logField("requester", requesterOf),
  operation: logField("operation", s3OperationOf),
  // OCSF takes a status that is a number only, so the event leaves out any other text.
  httpStatus: logField("http_status", (r) => ofClass(r, 6005)?.http_response?.code.toString() ?? text(get(r.raw, "http_status"))),
  userAgent: logField("user_agent", userAgentOf),
};

// --- The fields of each class in a search over all of them ------------------
// The shared fields have one name in every class, and the others keep theirs.

export const DATA_ACCESS_FIELDS = {
  eventTime: S3_FIELDS.time,
  operation: S3_FIELDS.operation,
  sourceIP: S3_FIELDS.remoteIp,
  actor: S3_FIELDS.requester,
  bucket: S3_FIELDS.bucket,
  httpStatus: S3_FIELDS.httpStatus,
  userAgent: S3_FIELDS.userAgent,
};

export const DNS_LOOKUP_FIELDS = {
  eventTime: DNS_FIELDS.queryTimestamp,
  region: DNS_FIELDS.region,
  sourceIP: DNS_FIELDS.srcAddr,
  queryName: DNS_FIELDS.queryName,
  queryType: DNS_FIELDS.queryType,
  rcode: DNS_FIELDS.rcode,
};

const { start, srcAddr, ...connection } = FLOW_FIELDS;
export const CONNECTION_FIELDS = { eventTime: start, sourceIP: srcAddr, ...connection };
