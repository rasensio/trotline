/**
 * Converts GuardDuty findings, one parsed item of findings.json at a time, as
 * docs/ocsf-aws-mapping.md describes. Names in lower case, such as `id`, are read before the
 * names that GuardDuty writes, such as `Id`.
 */

import type { NormalizedEvent, Normalizer } from "../normalizer.js";
import type { DetectionFinding, ResourceDetails } from "../ocsf/types.js";
import {
  NOT_AN_OBJECT,
  NOT_PROVIDED,
  NO_USABLE_TIME,
  accountScope,
  cloud,
  get,
  isFields,
  metadata,
  number,
  readDate,
  text,
  type Fields,
} from "./fields.js";

const eitherText = (record: Fields, lower: string, upper: string) => text(get(record, lower)) ?? text(get(record, upper));

const readScore = (record: Fields) => number(get(record, "severity")) ?? number(get(record, "Severity"));
const readAccount = (record: Fields) => eitherText(record, "accountId", "AccountId");

/** The levels of the GuardDuty user guide. It gives none below 1. */
function severityOf(score: number | undefined): DetectionFinding["severity_id"] {
  if (score === undefined || score < 1) return 0;
  if (score < 4) return 2;
  if (score < 7) return 3;
  return score < 9 ? 4 : 5;
}

interface When extends Pick<DetectionFinding, "activity_id" | "type_uid" | "time"> {
  /** The time of the event as the record wrote it. */
  original_time: string | undefined;
  created: number | undefined;
}

function readWhen(record: Fields): When | undefined {
  const createdText = eitherText(record, "createdAt", "CreatedAt");
  const updatedText = eitherText(record, "updatedAt", "UpdatedAt");
  const created = readDate(createdText);
  const updated = readDate(updatedText);
  if (created === undefined) {
    // Whether the finding was changed after it was created cannot be told.
    if (updated === undefined) return undefined;
    return { activity_id: 0, type_uid: 200400, time: updated, original_time: updatedText, created };
  }
  return updated !== undefined && updated > created
    ? { activity_id: 2, type_uid: 200402, time: updated, original_time: updatedText, created }
    : { activity_id: 1, type_uid: 200401, time: created, original_time: createdText, created };
}

/** What identifies the resource, for the types that have one place for it. */
function readResourceNames(type: string | undefined, resource: unknown): string[] {
  const buckets = get(resource, "S3BucketDetails");
  const found =
    type === "Instance" ? [get(resource, "InstanceDetails", "InstanceId")]
    : type === "AccessKey" ? [get(resource, "AccessKeyDetails", "AccessKeyId")]
    : type === "S3Bucket" && Array.isArray(buckets) ? buckets.map((bucket) => get(bucket, "Name"))
    : [];
  return found.flatMap((name) => text(name) ?? []);
}

/** Every item has the one type of the finding, so that a filter finds it under no other. */
function readResources(record: Fields, missing: string[]): ResourceDetails[] {
  const resource = get(record, "Resource");
  const type = text(get(record, "resource")) ?? text(get(resource, "ResourceType"));
  const names = readResourceNames(type, resource);
  if (!names.length) {
    missing.push("resources[].name");
    names.push(NOT_PROVIDED);
  }
  return names.map((name) => ({ name, ...(type && { type }) }));
}

function convertFinding(record: Fields, { created, original_time, ...when }: When): NormalizedEvent {
  const missing: string[] = [];
  const uid = eitherText(record, "id", "Id");
  const type = eitherText(record, "type", "Type");
  const title = eitherText(record, "title", "Title");
  const desc = eitherText(record, "description", "Description");
  const region = eitherText(record, "region", "Region");
  const account = readAccount(record);
  const score = readScore(record);
  const details = get(record, "Resource");

  if (!uid) missing.push("finding_info.uid");
  if (!type) missing.push("finding_info.types");
  if (created === undefined) missing.push("finding_info.created_time");
  if (score === undefined) missing.push("severity_id");
  if (!region) missing.push("cloud.region");
  if (!account) missing.push("cloud.account.uid");

  const unmapped = { ...(score !== undefined && { Severity: score }), ...(details !== undefined && { Resource: details }) };
  const event: DetectionFinding = {
    class_uid: 2004,
    category_uid: 2,
    ...when,
    severity_id: severityOf(score),
    metadata: metadata("GuardDuty", original_time),
    cloud: cloud(account, region),
    finding_info: {
      uid: uid ?? NOT_PROVIDED,
      ...(type && { types: [type] }),
      ...(title && { title }),
      ...(desc && { desc }),
      ...(created !== undefined && { created_time: created }),
    },
    resources: readResources(record, missing),
    raw_data: JSON.stringify(record),
    ...(Object.keys(unmapped).length > 0 && { unmapped }),
  };
  return { event, missing };
}

export const guardDuty: Normalizer = {
  convert(original, context) {
    if (!isFields(original)) return NOT_AN_OBJECT;
    const scope = accountScope(readAccount(original), original, ["accountId", "AccountId"], context);
    const when = readWhen(original);
    if (!when) return { ...NO_USABLE_TIME, scope };
    return { outcome: "converted", scope, events: [convertFinding(original, when)] };
  },
};
