/** S3 access logs as OCSF. See aws-cloudtrail.test.ts for where the expected values come from. */

import { describe, expect, it } from "vitest";
import { s3Access } from "../aws/s3-access.js";
import { OCSF_VERSION } from "../ocsf/version.js";
import { NOT_PROVIDED, convertLine, fixtureLines, reasonOf, without, type Json } from "./aws-convert.js";

const TIME = "[28/Aug/2026:12:00:00 +0000]";
const ARN = "arn:aws:iam::111122223333:user/alex";
const request: Json = {
  bucket: "examplebucket-",
  time: TIME,
  remote_ip: "198.51.100.10",
  requester: ARN,
  operation: "REST.GET.OBJECT",
  key: "2026/report.csv",
  http_status: "200",
  error_code: "-",
  bytes_sent: "300",
  user_agent: "example-agent/1.0",
};
const convert = (record: Json) => convertLine(s3Access, record);

// Official names: 20261228-aws-event-names/AC-1, 20261228-aws-event-names/AC-2, 20261228-aws-event-names/AC-3
describe("an S3 request becomes Datastore Activity (20261227-aws-normalizers/AC-3)", () => {
  it("with every value that the document names", () => {
    expect(convert(request)).toEqual({
      event: {
        class_uid: 6005,
        category_uid: 6,
        activity_id: 1,
        type_uid: 600501,
        time: Date.parse("2026-08-28T12:00:00Z"),
        severity_id: 0,
        metadata: {
          version: OCSF_VERSION,
          product: { name: "S3", vendor_name: "AWS" },
          profiles: ["cloud"],
          original_time: TIME,
        },
        cloud: { provider: "AWS" },
        api: { operation: "REST.GET.OBJECT" },
        actor: { user: { uid: ARN } },
        src_endpoint: { ip: "198.51.100.10" },
        databucket: {
          name: "examplebucket",
          type_id: 1,
          file: { name: "report.csv", path: "2026/report.csv", type_id: 0 },
        },
        http_request: { user_agent: "example-agent/1.0" },
        http_response: { code: 200, body_length: 300 },
        status_id: 1,
        raw_data: JSON.stringify(request),
      },
      names: {
        class_uid: "Datastore Activity",
        activity_id: "Read",
        severity_id: "Unknown",
        "databucket.type_id": "S3",
        "databucket.file.type_id": "Unknown",
        status_id: "Success",
      },
      missing: [],
      // The log names no account.
      scope: "unknown",
    });
  });

  it.each<[string, number, string]>([
    ["REST.GET.OBJECT", 1, "Read"],
    ["REST.HEAD.BUCKET", 1, "Read"],
    ["WEBSITE.GET.OBJECT", 1, "Read"],
    ["REST.GET.BUCKET", 8, "List"],
    ["REST.GET.BUCKETVERSIONS", 8, "List"],
    ["REST.GET.BUCKETPOLICY", 1, "Read"],
    ["REST.PUT.OBJECT", 5, "Write"],
    ["REST.POST.UPLOAD", 5, "Write"],
    ["REST.COPY.OBJECT", 5, "Write"],
    ["REST.COPY.OBJECT_GET", 1, "Read"], // the source of a copy (code-review F2)
    ["REST.COPY.PART_GET", 1, "Read"], // the source of one part of a copy (code-review F13)
    ["REST.COPY.PART", 5, "Write"],
    ["REST.DELETE.OBJECT", 7, "Delete"],
    ["BATCH.DELETE.OBJECT", 7, "Delete"],
    ["REST.POST.MULTI_OBJECT_DELETE", 7, "Delete"],
    ["REST.OPTIONS.PREFLIGHT", 99, "Other"],
    ["S3.EXPIRE.OBJECT", 99, "Other"],
    ["unusual", 99, "Other"],
  ])("with the activity of %s", (operation, activity, name) => {
    const { event, names } = convert({ ...request, operation });
    expect([event.activity_id, event.activity_name]).toEqual([activity, activity === 99 ? operation : undefined]);
    expect(names.activity_id).toBe(name);
  });

  it("as a Failure when it has an error code", () => {
    const { event, names } = convert({ ...request, error_code: "AccessDenied" });
    expect(event).toMatchObject({ status_id: 2, status_code: "AccessDenied" });
    expect(names.status_id).toBe("Failure");
  });

  it("names a folder by its whole key", () => {
    expect(convert({ ...request, key: "2026/" }).event.databucket.file).toEqual({ name: "2026/", path: "2026/", type_id: 0 });
    expect(convert({ ...request, key: "a" }).event.databucket.file).toEqual({ name: "a", path: "a", type_id: 0 });
  });

  it("removes one hyphen from the end of the bucket name", () => {
    expect(convert({ ...request, bucket: "a-b--" }).event.databucket.name).toBe("a-b-");
  });

  it("reads each month", () => {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const times = months.map((name) => convert({ ...request, time: `[03/${name}/2026:01:02:04 +0000]` }).event.time);
    expect(times).toEqual(months.map((_, i) => Date.UTC(2026, i, 3, 1, 2, 4)));
  });
});

// Official names: 20261228-aws-event-names/AC-2
describe("an S3 request with gaps (20261227-aws-normalizers/AC-4, 20261227-aws-normalizers/AC-5)", () => {
  it("lists what is missing, for each record of the fixture with a time", () => {
    const usable = fixtureLines("s3-access.jsonl").filter((r) => r.request_id !== "unreadable-time");
    expect(usable.map((r) => [r.request_id, convert(r).missing])).toEqual([
      ["complete", []],
      ["no-address", ["src_endpoint.ip"]],
      // A request about a whole bucket has no key, and that is no gap.
      ["no-key", []],
    ]);
  });

  it.each([
    ["written as -", Object.fromEntries(Object.keys(request).map((name) => [name, "-"]))],
    ["left out", {}],
  ])("states the gaps in required fields and leaves out the others, when values are %s", (_name, gaps) => {
    const { event, names, missing } = convert({ ...gaps, time: TIME });
    expect(without(event, "metadata", "raw_data", "time")).toEqual({
      class_uid: 6005,
      category_uid: 6,
      activity_id: 0,
      type_uid: 600500,
      severity_id: 0,
      cloud: { provider: "AWS" },
      api: { operation: NOT_PROVIDED },
      actor: { user: { name: NOT_PROVIDED } },
      src_endpoint: { name: NOT_PROVIDED },
      databucket: { name: NOT_PROVIDED, type_id: 1 },
      status_id: 1,
    });
    expect(names.activity_id).toBe("Unknown");
    expect(missing).toEqual([
      "actor.user.name", "actor.user.uid", "api.operation", "databucket.name", "http_response.code", "src_endpoint.ip",
    ]);
  });

  it("has no response without a status that is a plain number", () => {
    for (const http_status of ["abc", "0200", "2.5", null]) {
      const { event, missing } = convert({ ...request, http_status });
      expect(event).not.toHaveProperty("http_response");
      expect(missing).toEqual(["http_response.code"]);
    }
    expect(convert({ ...request, http_status: 404, bytes_sent: "-" }).event.http_response).toEqual({ code: 404 });
  });

  it("gives no event without a usable time", () => {
    for (const time of [undefined, null, "-", "not-a-time", "[28/Foo/2026:12:00:00 +0000]", "[28/Aug/2026:99:00:00 +0000]"]) {
      expect(reasonOf(s3Access, JSON.stringify({ ...request, time }))).toBe("the record has no usable time");
    }
  });

  it("reads a time in another form, as a time filter does", () => {
    expect(convert({ ...request, time: "2026-08-28T12:00:00Z" }).event.time).toBe(Date.parse("2026-08-28T12:00:00Z"));
  });
});
