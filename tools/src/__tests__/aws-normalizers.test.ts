/** What holds for all five AWS normalizers, and for every record of the two sample bundles. */

import { describe, expect, it } from "vitest";
import { readdirSync } from "node:fs";
import { cloudTrail } from "../aws/cloudtrail.js";
import { resolverDns } from "../aws/dns.js";
import { vpcFlowLogs } from "../aws/flow-logs.js";
import { guardDuty } from "../aws/guardduty.js";
import { s3Access } from "../aws/s3-access.js";
import { normalizeRecord, type Normalizer } from "../normalizer.js";
import { reasonOf, type Json } from "./aws-convert.js";
import { read } from "./imports.js";
import { validateEvent } from "./ocsf/validate.js";

const SOURCES: [string, Normalizer, classes: number[]][] = [
  ["cloudtrail-mgmt.jsonl", cloudTrail, [3002, 3007, 6003]],
  ["cloudtrail-data.jsonl", cloudTrail, [6003]],
  ["findings.json", guardDuty, [2004]],
  ["dns-queries.jsonl", resolverDns, [4003]],
  ["flow-logs.jsonl", vpcFlowLogs, [4001]],
  ["s3-access.jsonl", s3Access, [6005]],
];

/** The records of a file as a normalizer gets them: lines of text, or items of a list. */
function recordsOf(path: string): unknown[] {
  const content = read(path);
  return path.endsWith(".json") ? JSON.parse(content) : content.split("\n").filter((line) => line.trim());
}

describe("every record of the sample bundles (20261227-aws-normalizers/AC-2)", () => {
  // Counted in requirements.md, so that a file that is not read in full fails.
  it.each([
    ["sample-incident", [114, 16, 129, 193, 167]],
    ["demo-incident", [545, 3, 312, 288, 373]],
  ])("in %s gives exactly one valid event", (bundle, counts) => {
    const found = SOURCES.map(([file, normalizer]) => {
      const records = recordsOf(`evidence/${bundle}/${file}`);
      const events = records.flatMap((record) => {
        const result = normalizeRecord(normalizer, record, { scope: "unknown" });
        return result.outcome === "converted" ? result.events : [];
      });
      expect(events.length, file).toBe(records.length);
      expect(events.flatMap(({ event }) => validateEvent(event)), file).toEqual([]);
      return events.length;
    });
    const [management, data, ...others] = found;
    expect([management + data, ...others]).toEqual(counts);
  });

  it("gives the classes that the document names", () => {
    for (const [file, normalizer, classes] of SOURCES) {
      const found = new Set<number>();
      for (const bundle of ["sample-incident", "demo-incident"]) {
        for (const record of recordsOf(`evidence/${bundle}/${file}`)) {
          const result = normalizeRecord(normalizer, record, { scope: "unknown" });
          if (result.outcome === "converted") found.add(result.events[0].event.class_uid);
        }
      }
      expect([...found].sort(), file).toEqual(classes);
    }
  });
});

/** Every path in a record, also inside its objects and lists. */
function pathsOf(value: unknown, path: string[] = []): string[][] {
  if (typeof value !== "object" || value === null) return path.length ? [path] : [];
  const inner = Object.entries(value).flatMap(([name, item]) => pathsOf(item, [...path, name]));
  return path.length ? [path, ...inner] : inner;
}

function withValue(record: Json, path: string[], value: unknown): Json {
  const copy = structuredClone(record);
  const parent = path.slice(0, -1).reduce((at, name) => at[name], copy);
  if (value === undefined) delete parent[path.at(-1)!];
  else parent[path.at(-1)!] = value;
  return copy;
}

describe("a record with one unusual value (20261227-aws-normalizers/AC-1, 20261227-aws-normalizers/AC-5)", () => {
  const signIn = {
    eventTime: "2026-08-28T12:00:00Z", eventSource: "signin.amazonaws.com", eventName: "ConsoleLogin", readOnly: false,
    awsRegion: "us-east-1", sourceIPAddress: "198.51.100.10", recipientAccountId: "111122223333", userAgent: "a", eventCategory: "Management",
    errorCode: "a", errorMessage: "a", responseElements: { ConsoleLogin: "Success", role: { roleName: "a" } },
    requestParameters: { userName: "a", roleName: "a" },
    userIdentity: {
      type: "a", arn: "a", userName: "a", principalId: "a", accountId: "a", accessKeyId: "a",
      sessionContext: { sessionIssuer: { arn: "a", userName: "a" } },
    },
  };
  const iam = (eventName: string) => ({ ...signIn, eventSource: "iam.amazonaws.com", eventName });
  const finding = (ResourceType: string) => ({
    AccountId: "a", Region: "a", Id: "a", Type: "a", Severity: 5, Title: "a", Description: "a",
    CreatedAt: "2026-08-28T12:00:00Z", UpdatedAt: "2026-08-28T12:05:00Z",
    Resource: {
      ResourceType, InstanceDetails: { InstanceId: "a" }, AccessKeyDetails: { AccessKeyId: "a" }, S3BucketDetails: [{ Name: "a" }],
    },
  });
  const VALUES: unknown[] = [
    undefined, null, "", " ", "-", "text", "not provided by source", 0, -1, 1.5, 70000, 1e300, true, [], ["a"], {}, { a: "b" },
    { toString: null },
  ];

  it.each<[string, Normalizer, Json, (record: Json) => unknown]>([
    ["sign-in", cloudTrail, signIn, JSON.stringify],
    ["API call", cloudTrail, { ...signIn, eventName: "Other" }, JSON.stringify],
    ["user change", cloudTrail, iam("CreateAccessKey"), JSON.stringify],
    ["role change", cloudTrail, iam("CreateServiceLinkedRole"), JSON.stringify],
    ["finding about an instance", guardDuty, finding("Instance"), (record) => record],
    ["finding about a key", guardDuty, finding("AccessKey"), (record) => record],
    ["finding about a bucket", guardDuty, finding("S3Bucket"), (record) => record],
    ["DNS query", resolverDns, JSON.parse(String(recordsOf("evidence/demo-incident/dns-queries.jsonl")[0])), JSON.stringify],
    ["flow", vpcFlowLogs, JSON.parse(String(recordsOf("evidence/demo-incident/flow-logs.jsonl")[0])), JSON.stringify],
    ["S3 request", s3Access, JSON.parse(String(recordsOf("evidence/demo-incident/s3-access.jsonl")[0])), JSON.stringify],
  ])("gives a valid event or has no usable time: %s", (_name, normalizer, record, asGiven) => {
    const paths = pathsOf(record);
    expect(paths.length).toBeGreaterThan(9);
    let converted = 0;
    for (const path of paths) {
      for (const value of VALUES) {
        const changed = withValue(record, path, value);
        const result = normalizeRecord(normalizer, asGiven(changed), { scope: "unknown" });
        const where = `${path.join(".")} = ${JSON.stringify(value)}`;
        if (result.outcome === "converted") {
          converted++;
          for (const { event } of result.events) expect(validateEvent(event), where).toEqual([]);
        } else {
          expect(result, where).toMatchObject({ outcome: "unparsed", reason: "the record has no usable time" });
        }
      }
    }
    // Only a changed time can make a record unusable.
    expect(converted).toBeGreaterThanOrEqual((paths.length - 1) * VALUES.length);
  });

  it("is not changed by the conversion", () => {
    const record = finding("S3Bucket");
    const before = structuredClone(record);
    normalizeRecord(guardDuty, record, { scope: "unknown" });
    expect(record).toEqual(before);
  });
});

describe("a record that gives no event (20261227-aws-normalizers/AC-5)", () => {
  const LINES = SOURCES.filter(([file]) => file !== "findings.json");

  it.each(LINES)("has a fixed reason in %s", (_file, normalizer) => {
    expect(["", "secret", "{secret", undefined, 42, {}].map((original) => reasonOf(normalizer, original))).toEqual(
      Array(6).fill("the record is not valid JSON"),
    );
    expect(["null", "42", '"secret"', '["secret"]', "true"].map((original) => reasonOf(normalizer, original))).toEqual(
      Array(5).fill("the record is not a JSON object"),
    );
    expect(reasonOf(normalizer, "{}")).toBe("the record has no usable time");
  });

  it("has a fixed reason in findings.json", () => {
    expect([null, 42, "secret", ["secret"], undefined].map((original) => reasonOf(guardDuty, original))).toEqual(
      Array(5).fill("the record is not a JSON object"),
    );
    expect(reasonOf(guardDuty, {})).toBe("the record has no usable time");
  });
});

describe("the code of the normalizers (20261227-aws-normalizers/AC-1)", () => {
  const files = readdirSync(new URL("../aws", import.meta.url)).filter((file) => file.endsWith(".ts"));

  it("has no type cast, `any`, or compiler override", () => {
    expect(files.sort()).toEqual(["cloudtrail.ts", "dns.ts", "fields.ts", "flow-logs.ts", "guardduty.ts", "iam-calls.ts", "s3-access.ts"]);
    for (const file of files) {
      const code = read(`tools/src/aws/${file}`).replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "");
      expect(code, file).not.toMatch(/\bas\b|\bany\b|(?<=[\w)\]])!(?!=)/);
      expect(read(`tools/src/aws/${file}`), file).not.toMatch(/@ts-|eslint-disable/);
    }
  });

  it("adds no member to the interface", () => {
    for (const [, normalizer] of SOURCES) expect(Object.keys(normalizer)).toEqual(["convert"]);
  });
});
