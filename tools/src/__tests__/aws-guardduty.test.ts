/** GuardDuty findings as OCSF. See aws-cloudtrail.test.ts for where the expected values come from. */

import { describe, expect, it } from "vitest";
import { guardDuty } from "../aws/guardduty.js";
import { OCSF_VERSION } from "../ocsf/version.js";
import { NOT_PROVIDED, convertOne, reasonOf, without, type Json } from "./aws-convert.js";
import { read } from "./imports.js";

const CREATED = "2026-08-28T12:00:00.000Z";
const UPDATED = "2026-08-28T12:05:00.000Z";

const finding: Json = {
  AccountId: "111122223333",
  Region: "us-east-1",
  Id: "finding-1",
  Type: "Recon:EC2/Portscan",
  Severity: 5.5,
  Title: "Example title",
  Description: "Example description",
  CreatedAt: CREATED,
  UpdatedAt: UPDATED,
  Resource: { ResourceType: "Instance", InstanceDetails: { InstanceId: "i-example" } },
};
const convert = (record: Json) => convertOne(guardDuty, record);

// Official names: 20261228-aws-event-names/AC-1, 20261228-aws-event-names/AC-2, 20261228-aws-event-names/AC-3
describe("a GuardDuty finding becomes a Detection Finding (20261227-aws-normalizers/AC-3)", () => {
  it("with every value that the document names", () => {
    expect(convert(finding)).toEqual({
      event: {
        class_uid: 2004,
        category_uid: 2,
        activity_id: 2,
        type_uid: 200402,
        time: Date.parse(UPDATED),
        severity_id: 3,
        metadata: {
          version: OCSF_VERSION,
          product: { name: "GuardDuty", vendor_name: "AWS" },
          profiles: ["cloud"],
          original_time: UPDATED,
        },
        cloud: { provider: "AWS", account: { uid: "111122223333" }, region: "us-east-1" },
        finding_info: {
          uid: "finding-1",
          types: ["Recon:EC2/Portscan"],
          title: "Example title",
          desc: "Example description",
          created_time: Date.parse(CREATED),
        },
        resources: [{ name: "i-example", type: "Instance" }],
        unmapped: { Severity: 5.5, Resource: finding.Resource },
        raw_data: JSON.stringify(finding),
      },
      names: { class_uid: "Detection Finding", activity_id: "Update", severity_id: "Medium" },
      missing: [],
      scope: { type: "account", id: "111122223333" },
    });
  });

  it.each<[number | string | undefined, number, string]>([
    [undefined, 0, "Unknown"],
    [0.9, 0, "Unknown"],
    [1, 2, "Low"],
    [3.9, 2, "Low"],
    [4, 3, "Medium"],
    [6.9, 3, "Medium"],
    [7, 4, "High"],
    [8.9, 4, "High"],
    [9, 5, "Critical"],
    [10, 5, "Critical"],
    ["7.5", 4, "High"],
    ["high", 0, "Unknown"],
  ])("with the level of the score %s", (Severity, level, name) => {
    const { event, names, missing } = convert({ ...finding, Severity });
    expect([event.severity_id, names.severity_id]).toEqual([level, name]);
    const score = Number(Severity);
    expect(event.unmapped.Severity).toBe(Number.isNaN(score) ? undefined : score);
    expect(missing).toEqual(Number.isNaN(score) ? ["severity_id"] : []);
  });

  it.each<[string, Json, number, string, string]>([
    ["updated later", {}, 2, "Update", UPDATED],
    ["never updated", { UpdatedAt: undefined }, 1, "Create", CREATED],
    ["updated when it was created", { UpdatedAt: CREATED }, 1, "Create", CREATED],
    ["with an unreadable update", { UpdatedAt: "not-a-time" }, 1, "Create", CREATED],
  ])("with the activity and time of a finding %s", (_name, more, activity, name, time) => {
    const { event, names } = convert({ ...finding, ...more });
    expect([event.activity_id, names.activity_id, event.time]).toEqual([activity, name, Date.parse(time)]);
    expect(event.metadata.original_time).toBe(time);
    expect(event.finding_info.created_time).toBe(Date.parse(CREATED));
  });

  it.each([undefined, "not-a-time"])("with an Unknown activity when the creation time is %s", (CreatedAt) => {
    const { event, names, missing } = convert({ ...finding, CreatedAt });
    expect([event.activity_id, names.activity_id, event.time]).toEqual([0, "Unknown", Date.parse(UPDATED)]);
    expect(event.finding_info).not.toHaveProperty("created_time");
    expect(missing).toEqual(["finding_info.created_time"]);
  });

  it("reads names in lower case first", () => {
    const lower = {
      accountId: "444455556666", region: "us-west-2", id: "lower", type: "lower type", severity: 8, title: "lower title",
      description: "lower description", createdAt: "2026-08-27T12:00:00Z", updatedAt: "2026-08-27T13:00:00Z", resource: "AccessKey",
    };
    const { event, names } = convert({ ...finding, ...lower });
    expect(event).toMatchObject({
      time: Date.parse(lower.updatedAt),
      severity_id: 4,
      cloud: { account: { uid: "444455556666" }, region: "us-west-2" },
      finding_info: { uid: "lower", types: ["lower type"], title: "lower title", desc: "lower description", created_time: Date.parse(lower.createdAt) },
      resources: [{ type: "AccessKey" }],
      unmapped: { Severity: 8 },
    });
    expect(names.severity_id).toBe("High");
  });
});

describe("the resources of a finding (20261227-aws-normalizers/AC-3, 20261227-aws-normalizers/AC-4)", () => {
  const resources = (Resource: unknown) => {
    const { event, missing } = convert({ ...finding, Resource });
    return { resources: event.resources, missing };
  };
  const key = { AccessKeyDetails: { AccessKeyId: "AKIAEXAMPLE" } };
  const buckets = { S3BucketDetails: [{ Name: "bucket-1" }, { Type: "Destination" }, { Name: "bucket-2" }] };

  it("are named by the ID of the resource", () => {
    expect(resources({ ResourceType: "AccessKey", ...key }).resources).toEqual([{ name: "AKIAEXAMPLE", type: "AccessKey" }]);
  });

  it("are one item for each bucket, and none for the key that was used", () => {
    expect(resources({ ResourceType: "S3Bucket", ...buckets, ...key })).toEqual({
      resources: [{ name: "bucket-1", type: "S3Bucket" }, { name: "bucket-2", type: "S3Bucket" }],
      missing: [],
    });
  });

  it.each<[string, unknown, Json]>([
    ["another type", { ResourceType: "EKSCluster", ...key }, { type: "EKSCluster" }],
    ["an instance without an ID", { ResourceType: "Instance", ...key }, { type: "Instance" }],
    ["buckets without a name", { ResourceType: "S3Bucket", S3BucketDetails: [{}] }, { type: "S3Bucket" }],
    ["buckets that are no list", { ResourceType: "S3Bucket", S3BucketDetails: {} }, { type: "S3Bucket" }],
    ["no resource", undefined, {}],
  ])("are one item without a name for %s", (_name, resource, type) => {
    expect(resources(resource)).toEqual({ resources: [{ name: NOT_PROVIDED, ...type }], missing: ["resources[].name"] });
  });
});

describe("a finding with gaps (20261227-aws-normalizers/AC-4, 20261227-aws-normalizers/AC-5)", () => {
  it("lists what is missing, for each finding of the fixture with a time", () => {
    const findings: Json[] = JSON.parse(read("tools/src/__tests__/fixtures/incomplete-bundle/findings.json"));
    const usable = findings.filter((f) => f.Id !== "no-created-no-updated");
    // The fixture has no details of the instance.
    const always = ["resources[].name"];
    expect(Object.fromEntries(usable.map((f) => [f.Id, convert(f).missing]))).toEqual({
      "medium-lower": always,
      "medium-higher": always,
      "high-lower": always,
      "high-higher": always,
      "no-created": ["finding_info.created_time", ...always],
      "no-title": always,
    });
  });

  it("states the gaps in required fields and leaves out the others", () => {
    const { event, names, missing, scope } = convert({ CreatedAt: CREATED });
    expect(without(event, "metadata", "raw_data")).toEqual({
      class_uid: 2004,
      category_uid: 2,
      activity_id: 1,
      type_uid: 200401,
      time: Date.parse(CREATED),
      severity_id: 0,
      cloud: { provider: "AWS" },
      finding_info: { uid: NOT_PROVIDED, created_time: Date.parse(CREATED) },
      resources: [{ name: NOT_PROVIDED }],
    });
    expect([names.activity_id, names.severity_id]).toEqual(["Create", "Unknown"]);
    expect(missing).toEqual([
      "cloud.account.uid", "cloud.region", "finding_info.types", "finding_info.uid", "resources[].name", "severity_id",
    ]);
    expect(scope).toBe("unknown");
  });

  it("gives no event without a usable time", () => {
    for (const time of [undefined, null, "not-a-time"]) {
      expect(reasonOf(guardDuty, { ...finding, CreatedAt: time, UpdatedAt: time })).toBe("the record has no usable time");
    }
  });
});
