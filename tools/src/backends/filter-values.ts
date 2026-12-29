/**
 * The values that filters, groups and order read, worked out once for each record at loading.
 *
 * Only these stay in memory, beside the text of the record. event-values.ts and gaps.ts say what
 * each value is; nothing is decided here.
 */

import type { GapWords } from "../gap-words.js";
import type { AggregationMode, Gap } from "../types.js";
import type { LoadedRecord } from "./aws-records.js";
import {
  bucketOf,
  callerOf,
  descriptionOf,
  findingTypeOf,
  flowActionOf,
  flowSourceOf,
  flowTargetOf,
  flowTargetPortOf,
  instanceOf,
  isFailure,
  keyOf,
  operationOf,
  queryNameOf,
  readOnlyOf,
  regionOf,
  resourceTypeOf,
  s3OperationOf,
  s3SourceOf,
  scoreOf,
  serviceOf,
  severityLevelOf,
  sourceAddressOf,
  titleOf,
  userAgentOf,
} from "./event-values.js";
import { CLOUDTRAIL_FIELDS, DNS_FIELDS, FINDING_FIELDS, FLOW_FIELDS, S3_FIELDS, readField, type ReturnedField } from "./gaps.js";

/** What an answer shows for a field: see `readField`. */
export interface Shown {
  value: string | GapWords;
  gap?: Gap;
}

/** Gives the first of all equal texts, so that a log that repeats them keeps each one once. */
export interface Once {
  text<T extends string | null>(value: T): T;
  shown(value: Shown): Shown;
}

export function once(): Once {
  const texts = new Map<string, string>();
  const shown = new Map<string, Shown>();
  const first = <T>(known: Map<string, T>, key: string, value: T): T => {
    const found = known.get(key);
    if (found === undefined) known.set(key, value);
    return found ?? value;
  };
  return {
    text: <T extends string | null>(value: T) => (value === null ? value : (first(texts, value, value) as T)),
    shown: (value) => first(shown, `${value.gap ?? "value"} ${value.value}`, value),
  };
}

const isNotProvided = (record: LoadedRecord, ...fields: ReturnedField[]): boolean =>
  fields.some((field) => readField(record, field).gap === "notProvided");

export interface CloudTrailValues {
  eventName: string;
  eventSource: string;
  region: string;
  sourceIP: string;
  principal: string;
  userAgent: string;
  readOnly: boolean | null;
  failed: boolean;
  /** The group that the event is in, for each field to group by. */
  groups: Record<AggregationMode, Shown>;
}

export const cloudTrailValues = (record: LoadedRecord, { text, shown }: Once): CloudTrailValues => ({
  eventName: text(operationOf(record)),
  eventSource: text(serviceOf(record)),
  region: text(regionOf(record)),
  sourceIP: text(sourceAddressOf(record)),
  principal: text(callerOf(record)),
  userAgent: text(userAgentOf(record)),
  readOnly: readOnlyOf(record),
  failed: isFailure(record),
  groups: {
    eventName: shown(readField<string>(record, CLOUDTRAIL_FIELDS.eventName)),
    principal: shown(readField<string>(record, CLOUDTRAIL_FIELDS.principal)),
    sourceIP: shown(readField<string>(record, CLOUDTRAIL_FIELDS.sourceIPAddress)),
    region: shown(readField<string>(record, CLOUDTRAIL_FIELDS.awsRegion)),
    eventSource: shown(readField<string>(record, CLOUDTRAIL_FIELDS.eventSource)),
  },
});

export interface DnsValues {
  queryName: string;
  source: string;
  instance: string | null;
  sourceNotProvided: boolean;
}

export const dnsValues = (record: LoadedRecord, { text }: Once): DnsValues => ({
  queryName: text(queryNameOf(record)),
  source: text(sourceAddressOf(record)),
  instance: text(instanceOf(record)),
  sourceNotProvided: isNotProvided(record, DNS_FIELDS.srcAddr),
});

export interface FlowValues {
  source: string;
  target: string;
  targetPort: number | null;
  action: string;
  /** For either end of the connection. */
  addressNotProvided: boolean;
}

export const flowValues = (record: LoadedRecord, { text }: Once): FlowValues => ({
  source: text(flowSourceOf(record)),
  target: text(flowTargetOf(record)),
  targetPort: flowTargetPortOf(record),
  action: text(flowActionOf(record)),
  addressNotProvided: isNotProvided(record, FLOW_FIELDS.srcAddr, FLOW_FIELDS.dstAddr),
});

export interface S3Values {
  bucket: string;
  key: string;
  operation: string;
  source: string;
  failed: boolean;
  sourceNotProvided: boolean;
}

export const s3Values = (record: LoadedRecord, { text }: Once): S3Values => ({
  bucket: text(bucketOf(record)),
  key: text(keyOf(record)),
  operation: text(s3OperationOf(record)),
  source: text(s3SourceOf(record)),
  failed: isFailure(record),
  sourceNotProvided: isNotProvided(record, S3_FIELDS.remoteIp),
});

export interface FindingValues {
  region: string;
  regionNotProvided: boolean;
  type: string;
  title: string;
  description: string;
  resourceType: string | null;
  /** The OCSF level, 0 when it is unknown. */
  level: number;
  score: number;
}

export const findingValues = (record: LoadedRecord, { text }: Once): FindingValues => ({
  region: text(regionOf(record)),
  regionNotProvided: isNotProvided(record, FINDING_FIELDS.region),
  type: text(findingTypeOf(record)),
  title: text(titleOf(record)),
  description: text(descriptionOf(record)),
  resourceType: text(resourceTypeOf(record)),
  level: severityLevelOf(record),
  score: scoreOf(record),
});
