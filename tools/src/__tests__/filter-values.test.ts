/** What is kept of each record for filters, groups and order, compared with the full record. */

import { afterAll, describe, expect, it } from "vitest";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { CLOUDTRAIL } from "../backends/aws-records.js";
import * as read from "../backends/event-values.js";
import { CLOUDTRAIL_FIELDS, DNS_FIELDS, FINDING_FIELDS, FLOW_FIELDS, S3_FIELDS, readField, type ReturnedField } from "../backends/gaps.js";
import { loadLines, type LoadedRecord, type StoredRecord } from "../backends/records.js";
import { SOURCES } from "../backends/sources.js";

const ROOT = fileURLToPath(new URL("../../..", import.meta.url));
const ac = (...numbers: number[]) => numbers.map((n) => `20261227-offline-safety-and-scale/AC-${n}`).join(", ");
const BUNDLES = [
  ...["sample-incident", "demo-incident"].map((name) => `evidence/${name}`),
  ...["broken-bundle", "incomplete-bundle", "mini-bundle"].map((name) => `tools/src/__tests__/fixtures/${name}`),
];

const lacks = (r: LoadedRecord, ...fields: ReturnedField[]) => fields.some((field) => readField(r, field).gap === "notProvided");

/** The logs and findings of AWS, with the values as the filters read them from the full record before. */
const EXPECTED: Record<"cloudTrail" | "dns" | "flowLogs" | "s3Access" | "findings", (r: LoadedRecord) => unknown> = {
  cloudTrail: (r) => ({
    kind: "calls",
    class: read.callClassOf(r),
    operation: read.operationOf(r), service: read.serviceOf(r), region: read.regionOf(r), sourceIP: read.sourceAddressOf(r),
    actor: read.callerOf(r), userAgent: read.userAgentOf(r), readOnly: read.readOnlyOf(r), failed: read.isFailure(r),
    groups: {
      operation: readField(r, CLOUDTRAIL_FIELDS.operation), actor: readField(r, CLOUDTRAIL_FIELDS.actor),
      sourceIP: readField(r, CLOUDTRAIL_FIELDS.sourceIP), region: readField(r, CLOUDTRAIL_FIELDS.region),
      service: readField(r, CLOUDTRAIL_FIELDS.service),
    },
  }),
  dns: (r) => ({
    kind: "dnsLookups",
    queryName: read.queryNameOf(r), source: read.sourceAddressOf(r), instance: read.instanceOf(r), sourceNotProvided: lacks(r, DNS_FIELDS.srcAddr),
    region: read.regionOf(r), groups: { sourceIP: readField(r, DNS_FIELDS.srcAddr), region: readField(r, DNS_FIELDS.region) },
  }),
  flowLogs: (r) => ({
    kind: "connections",
    source: read.flowSourceOf(r), target: read.flowTargetOf(r), targetPort: read.flowTargetPortOf(r), action: read.flowActionOf(r),
    addressNotProvided: lacks(r, FLOW_FIELDS.srcAddr, FLOW_FIELDS.dstAddr), groups: { sourceIP: readField(r, FLOW_FIELDS.srcAddr) },
  }),
  s3Access: (r) => ({
    kind: "dataAccess",
    bucket: read.bucketOf(r), key: read.keyOf(r), operation: read.s3OperationOf(r), source: read.s3SourceOf(r), failed: read.isFailure(r),
    sourceNotProvided: lacks(r, S3_FIELDS.remoteIp), actor: read.requesterOf(r) ?? "", userAgent: read.userAgentOf(r), readOnly: read.readOnlyOf(r),
    groups: { operation: readField(r, S3_FIELDS.operation), actor: readField(r, S3_FIELDS.requester), sourceIP: readField(r, S3_FIELDS.remoteIp) },
  }),
  findings: (r) => ({
    kind: "findings",
    region: read.regionOf(r), regionNotProvided: lacks(r, FINDING_FIELDS.region), type: read.findingTypeOf(r), title: read.titleOf(r),
    description: read.descriptionOf(r), resourceType: read.resourceTypeOf(r), level: read.severityLevelOf(r), score: read.scoreOf(r),
  }),
};

function load(folder: string, source: keyof typeof EXPECTED): StoredRecord[] {
  const { fixedFiles, load: read, format } = SOURCES[source];
  return fixedFiles.flatMap((file) => read(join(folder, file), format).records);
}

describe("a record that is kept", () => {
  it.each(Object.keys(EXPECTED) as (keyof typeof EXPECTED)[])(`has the values of the full record, in every bundle: %s (${ac(18, 19)})`, (source) => {
    let count = 0;
    for (const bundle of BUNDLES) {
      for (const record of load(join(ROOT, bundle), source)) {
        const full = record.open();
        expect(record.values).toEqual(EXPECTED[source](full));
        expect([record.id, record.file, record.time, record.timeText, record.original]).toEqual([full.id, full.file, full.time, full.timeText, full.original]);
        expect(full.raw).toEqual(JSON.parse(record.original));
        count++;
      }
    }
    // Guards against passing on evidence that was not found.
    expect(count).toBeGreaterThan(20);
  });

  it(`has the text of its line in the file (${ac(18)})`, () => {
    for (const bundle of BUNDLES) {
      for (const file of readdirSync(join(ROOT, bundle)).filter((name) => name.startsWith("cloudtrail-"))) {
        const lines = readFileSync(join(ROOT, bundle, file), "utf8").split("\n").map((line) => line.trim());
        const { records, counts } = loadLines(join(ROOT, bundle, file), CLOUDTRAIL);
        expect(lines).toEqual(expect.arrayContaining(records.map((r) => r.original)));
        expect(records.length + counts.notParsed + counts.unknownKind).toBe(lines.filter(Boolean).length);
      }
    }
  });

  describe("does not keep the event", () => {
    const folder = mkdtempSync(join(tmpdir(), "filter-values-"));
    afterAll(() => rmSync(folder, { recursive: true, force: true }));

    it(`so that each record costs little memory beside its text (${ac(12)})`, () => {
      const file = join(folder, "cloudtrail-mgmt.jsonl");
      const event = { eventTime: "2026-08-28T12:00:00Z", eventName: "X", userIdentity: { arn: "arn:aws:iam::111122223333:user/bob" }, more: "x".repeat(500) };
      writeFileSync(file, Array.from({ length: 300 }, (_, n) => JSON.stringify({ ...event, n })).join("\n"));
      const [first, second] = loadLines(file, CLOUDTRAIL).records;
      expect(JSON.stringify({ ...first, reader: undefined, bytes: undefined })).not.toContain("xxxxx");
      expect(first.values).not.toBe(second.values);
      expect((first.values as { groups: { actor: object } }).groups.actor).toBe(second.values.groups.actor);
      expect(first.open()).not.toBe(first.open());
    });
  });
});
