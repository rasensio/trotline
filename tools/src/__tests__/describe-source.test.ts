/**
 * What the local bundle says about each source: absent, failed, or what was read from it.
 *
 * Verifies:
 * 20261227-list-sources/AC-4, 20261227-list-sources/AC-5, 20261227-list-sources/AC-9, 20261227-list-sources/AC-10
 * 20261227-list-sources/AC-11, 20261227-list-sources/AC-12, 20261227-list-sources/AC-21
 */

import { afterAll, describe, expect, it } from "vitest";
import { chmodSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { CLOUDTRAIL } from "../backends/aws-records.js";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { reasonOf } from "../backends/load-errors.js";
import { SOURCES } from "../backends/sources.js";
import type { Normalizer } from "../normalizer.js";
import { SCOPED_SOURCES, type EvidenceSource } from "../types.js";
import { TIME, event, finding, flow, lines, query, request, writeEvidence } from "./scope-evidence.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-list-sources/AC-${n}`).join(", ");
const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

const folders: string[] = [];
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));
const folderWith = (files: Record<string, string>): string => {
  const folder = writeEvidence(files);
  folders.push(folder);
  return folder;
};
const inFolder = (folder: string, source: (typeof SCOPED_SOURCES)[number]) => new LocalBundleBackend(folder).describeSource(source);
const inFiles = (files: Record<string, string>, source: (typeof SCOPED_SOURCES)[number]) => inFolder(folderWith(files), source);

/** One log with one file, for what is the same for all of them. */
const FILES: [EvidenceSource, string, string][] = [
  ["dns", "dns-queries.jsonl", lines(query())],
  ["flowLogs", "flow-logs.jsonl", lines(flow())],
  ["s3Access", "s3-access.jsonl", lines(request())],
  ["findings", "findings.json", JSON.stringify([finding()])],
];
const NOON = Date.parse(TIME);
const NOTHING_UNUSABLE = { notParsed: 0, unknownKind: 0, noUsableTime: 0 };
const isRoot = process.getuid?.() === 0;

describe("the description of a source with one file", () => {
  it.each(FILES)(`%s is read (${ac(4, 5)})`, async (source, file, content) => {
    expect(await inFiles({ [file]: content }, source)).toEqual({
      state: "read",
      scopes: [{ scope: "unknown", records: 1 }],
      content: { kind: "events", events: 1, timeRange: { from: NOON, to: NOON }, unusable: NOTHING_UNUSABLE, missingFields: expect.any(Array) },
    });
  });

  it.each(FILES)(`%s is absent without its file (${ac(9)})`, async (source, file) => {
    expect(await inFiles({}, source)).toEqual({ state: "absent", absentFiles: [file] });
  });

  it.each(FILES)(`%s has no record in an empty file (${ac(10)})`, async (source, file) => {
    expect(await inFiles({ [file]: source === "findings" ? "[]" : "\n \n" }, source)).toEqual({
      state: "read", scopes: [], content: { kind: "events", events: 0, timeRange: null, unusable: NOTHING_UNUSABLE, missingFields: [] },
    });
  });

  it.each(FILES)(`%s failed when a folder has the name of its file (${ac(11)})`, async (source, file) => {
    const folder = folderWith({});
    mkdirSync(join(folder, file));
    expect(await inFolder(folder, source)).toEqual({ state: "failed", reason: `${file} could not be opened or read (EISDIR).` });
  });

  it.each(FILES)(`%s failed when its file is a link to nothing, also after another tool read it (${ac(11)})`, async (source, file) => {
    const folder = folderWith({});
    symlinkSync(join(folder, "gone"), join(folder, file));
    const failed = { state: "failed", reason: `${file} could not be opened or read (ENOENT).` };
    const backend = new LocalBundleBackend(folder);
    expect(await backend.scopes(source)).toEqual([]);
    expect(await backend.describeSource(source)).toEqual(failed);
    expect(await inFolder(folder, source)).toEqual(failed);
  });

  // The administrator can read every file.
  it.skipIf(isRoot).each(FILES)(`%s failed when nobody may read its file (${ac(11)})`, async (source, file, content) => {
    const folder = folderWith({ [file]: content });
    chmodSync(join(folder, file), 0o000);
    expect(await inFolder(folder, source)).toEqual({ state: "failed", reason: `${file} could not be opened or read (EACCES).` });
  });

  it.skipIf(isRoot)(`is failed, not absent, when the folder cannot be searched (${ac(11)})`, async () => {
    const folder = folderWith({ "dns-queries.jsonl": lines(query()) });
    // Made before: a folder that cannot be searched at the start could hide a manifest, and stops it.
    const backend = new LocalBundleBackend(folder);
    chmodSync(folder, 0o600);
    try {
      expect(await backend.describeSource("dns")).toEqual({ state: "failed", reason: "dns-queries.jsonl could not be opened or read (EACCES)." });
    } finally {
      chmodSync(folder, 0o700);
    }
  });
});

describe("the reason of a failure", () => {
  it(`names a broken list, and quotes nothing (${ac(11)})`, async () => {
    for (const broken of ['{ "secret": 1', '{"secret":1}', "secret", ""]) {
      expect(await inFiles({ "findings.json": broken }, "findings")).toEqual({ state: "failed", reason: "findings.json is not a valid JSON list." });
    }
  });

  it(`names the place of a record that cannot be converted (${ac(11)})`, async () => {
    const folder = folderWith({ "cloudtrail-mgmt.jsonl": lines(event("1"), event("2")) });
    const normalizer: Normalizer = { convert: () => ({ outcome: "no-event", reason: "hunter2" }) };
    const sources = { ...SOURCES, cloudTrail: { ...SOURCES.cloudTrail, format: { ...CLOUDTRAIL, normalizer } } };
    expect(await new LocalBundleBackend(folder, sources).describeSource("cloudTrail")).toEqual({
      state: "failed",
      reason: "cloudtrail-mgmt.jsonl, line 1: the record could not be converted. This is a fault in the tool server.",
      absentFiles: ["cloudtrail-data.jsonl"],
    });
  });

  it(`holds nothing of an error that nobody expected (${ac(11)})`, async () => {
    const folder = folderWith({});
    for (const thrown of [new Error(`hunter2 in ${folder}`), Object.assign(new Error("x"), { code: `hunter2 ${folder}` }), "hunter2"]) {
      const load = () => {
        throw thrown;
      };
      const backend = new LocalBundleBackend(folder, { ...SOURCES, dns: { ...SOURCES.dns, load } });
      expect(await backend.describeSource("dns")).toMatchObject({ state: "failed", reason: "dns-queries.jsonl could not be opened or read." });
    }
    expect(reasonOf(new Error("hunter2"))).toBe("The source could not be loaded.");
  });

  it(`does not change the error of the other tools (${ac(21)})`, async () => {
    const folder = folderWith({ "findings.json": "{" });
    mkdirSync(join(folder, "dns-queries.jsonl"));
    const backend = new LocalBundleBackend(folder);
    await expect(backend.listFindings()).rejects.toThrow(/^findings\.json is not a valid JSON list\.$/);
    await expect(backend.searchDnsQueries({})).rejects.toThrow(/^EISDIR: illegal operation on a directory, read$/);
  });
});

describe("the description of the two files of cloudTrail", () => {
  const MGMT = "cloudtrail-mgmt.jsonl";
  const DATA = "cloudtrail-data.jsonl";

  it.each([[MGMT, DATA], [DATA, MGMT]])(`has what %s holds, and names %s as absent (${ac(12)})`, async (there, absent) => {
    expect(await inFiles({ [there]: lines(event("1")) }, "cloudTrail")).toMatchObject({ state: "read", absentFiles: [absent], content: { events: 1 } });
    // Also when the other one holds nothing.
    expect(await inFiles({ [there]: "" }, "cloudTrail")).toMatchObject({ state: "read", absentFiles: [absent], content: { events: 0 } });
  });

  it(`names both when both are absent, and none when both are there (${ac(9, 12)})`, async () => {
    expect(await inFiles({}, "cloudTrail")).toEqual({ state: "absent", absentFiles: [MGMT, DATA] });
    const both = await inFiles({ [MGMT]: lines(event("1")), [DATA]: lines(event("1"), event("2")) }, "cloudTrail");
    expect(both).toMatchObject({ state: "read", content: { events: 3 } });
    expect(both).not.toHaveProperty("absentFiles");
  });

  it(`is failed when only one of them can be opened (${ac(11, 12)})`, async () => {
    for (const [broken, good] of [[MGMT, DATA], [DATA, MGMT]]) {
      const folder = folderWith({ [good]: lines(event("1")) });
      symlinkSync(join(folder, "gone"), join(folder, broken));
      expect(await inFolder(folder, "cloudTrail")).toEqual({ state: "failed", reason: `${broken} could not be opened or read (ENOENT).` });
    }
  });
});

describe("the description of records", () => {
  it(`has the earliest and the latest usable time, in any order of the records (${ac(4)})`, async () => {
    const of = (eventTime?: string) => event("1", { eventTime });
    const file = lines(of("2026-08-28T13:00:00+02:00"), of("never"), of("2026-08-28T12:30:00Z"), of(), of("2026-08-28T10:59:59Z"));
    expect(await inFiles({ "cloudtrail-mgmt.jsonl": file }, "cloudTrail")).toMatchObject({
      content: {
        events: 5, unusable: { noUsableTime: 2 },
        timeRange: { from: Date.parse("2026-08-28T10:59:59Z"), to: Date.parse("2026-08-28T12:30:00Z") },
      },
    });
  });

  it(`has no range when no time is usable (${ac(4)})`, async () => {
    const file = lines(query({ query_timestamp: "never" }), query({ query_timestamp: undefined }));
    expect(await inFiles({ "dns-queries.jsonl": file }, "dns")).toMatchObject({ content: { events: 2, timeRange: null, unusable: { noUsableTime: 2 } } });
  });

  it(`counts the unusable records beside the events (${ac(5, 10)})`, async () => {
    const broken = at("fixtures/broken-bundle");
    expect(await inFolder(broken, "cloudTrail")).toMatchObject({ content: { events: 5, unusable: { notParsed: 3, unknownKind: 0, noUsableTime: 2 } } });
    expect(await inFiles({ "s3-access.jsonl": "{broken\n[]\n" }, "s3Access")).toMatchObject({
      state: "read", scopes: [], content: { events: 0, timeRange: null, unusable: { notParsed: 2, unknownKind: 0, noUsableTime: 0 } },
    });
  });

  it(`stays as it was at loading, also when the file is removed (${ac(9)})`, async () => {
    const folder = folderWith({ "dns-queries.jsonl": lines(query()) });
    const backend = new LocalBundleBackend(folder);
    const before = await backend.describeSource("dns");
    rmSync(join(folder, "dns-queries.jsonl"));
    expect(await backend.describeSource("dns")).toEqual(before);
    // A file that is added later does not make its records appear either.
    const empty = folderWith({});
    const late = new LocalBundleBackend(empty);
    await late.describeSource("dns");
    writeFileSync(join(empty, "dns-queries.jsonl"), lines(query()));
    expect(await late.describeSource("dns")).toMatchObject({ state: "absent" });
  });
});
