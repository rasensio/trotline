/** The counts of missing fields agree with the lists of every event that the search tools return. */

import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { CLOUDTRAIL, FLOW_LOGS, GUARDDUTY, RESOLVER_DNS, S3_ACCESS, loadLines, loadList, sumMissing, type AwsSource } from "../backends/aws-records.js";
import { LocalBundleBackend, SOURCES } from "../backends/local-bundle.js";
import type { EvidenceSource, MissingField, ReturnedEvent } from "../types.js";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const BUNDLES = {
  "sample-incident": at("../../../evidence/sample-incident"),
  "demo-incident": at("../../../evidence/demo-incident"),
  "broken-bundle": at("fixtures/broken-bundle"),
  "incomplete-bundle": at("fixtures/incomplete-bundle"),
};
const AWS: Record<EvidenceSource, AwsSource<never>> = {
  cloudTrail: CLOUDTRAIL, findings: GUARDDUTY, dns: RESOLVER_DNS, flowLogs: FLOW_LOGS, s3Access: S3_ACCESS,
} as never;
const SOURCE_NAMES = Object.keys(AWS) as EvidenceSource[];

/** Counted in the files of the bundle, as the backend loads them. */
function counted(bundle: string, name: EvidenceSource): MissingField[] {
  const load = name === "findings" ? loadList : loadLines;
  const parts = SOURCES[name].files.flatMap((file) => load(join(bundle, file), AWS[name]).missingFields);
  return sumMissing(AWS[name].gapFields, parts);
}

/** Counted in the lists of the returned events. */
async function listed(bundle: string, name: EvidenceSource): Promise<MissingField[]> {
  const backend = new LocalBundleBackend(bundle);
  const limit = Number.MAX_SAFE_INTEGER;
  const events: ReturnedEvent[] =
    name === "findings"
      ? (await backend.listFindings({ limit })).findings
      : (await backend.searchEvents({ limit })).records.filter(({ source }) => source === name);
  const counts = new Map<string, MissingField>();
  for (const event of events) {
    for (const gap of ["notProvided", "notReadable"] as const) {
      for (const field of event[gap] ?? []) {
        const count = counts.get(field) ?? { field, notProvided: 0, notReadable: 0 };
        count[gap]++;
        counts.set(field, count);
      }
    }
  }
  return [...counts.values()];
}

const byName = (a: MissingField, b: MissingField) => (a.field < b.field ? -1 : 1);

describe("the count of missing fields", () => {
  const cases = Object.keys(BUNDLES).flatMap((bundle) => SOURCE_NAMES.map((source) => ({ bundle, source })));

  it.each(cases)("is that of the lists of all events: $source of $bundle (20261227-list-sources/AC-6)", async ({ bundle, source }) => {
    const folder = BUNDLES[bundle as keyof typeof BUNDLES];
    expect(counted(folder, source).sort(byName)).toEqual((await listed(folder, source)).sort(byName));
  });

  it("covers both kinds of gap, so that the comparison is not of empty lists (20261227-list-sources/AC-6)", () => {
    const all = Object.values(BUNDLES).flatMap((folder) => SOURCE_NAMES.flatMap((source) => counted(folder, source)));
    expect(all.some(({ notProvided }) => notProvided > 0)).toBe(true);
    expect(all.some(({ notReadable }) => notReadable > 0)).toBe(true);
  });

  it("is right for the data access of the sample, in the order of the fields (20261227-list-sources/AC-6)", () => {
    expect(counted(BUNDLES["sample-incident"], "s3Access")).toEqual([
      { field: "sourceIP", notProvided: 135, notReadable: 0 },
      { field: "actor", notProvided: 17, notReadable: 0 },
      { field: "userAgent", notProvided: 135, notReadable: 0 },
    ]);
  });
});
