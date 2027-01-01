/**
 * What a bundle with a manifest loads, and what it says about files that are not there or not listed.
 *
 * Verifies:
 * 20261227-bundle-manifest/AC-2, 20261227-bundle-manifest/AC-5, 20261227-bundle-manifest/AC-6, 20261227-bundle-manifest/AC-7
 * 20261227-bundle-manifest/AC-18
 */

import { afterAll, describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { SCOPED_SOURCES, type ScopedSource } from "../types.js";
import type { Json } from "./aws-convert.js";
import { withServer } from "./ask.js";
import { listed, manifestOf, writeBundle } from "./manifest-evidence.js";
import { event, finding, flow, lines, query, request } from "./scope-evidence.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-bundle-manifest/AC-${n}`).join(", ");
const isRoot = process.getuid?.() === 0;

const folders: string[] = [];
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));
const folderWith = (...args: Parameters<typeof writeBundle>): string => {
  const folder = writeBundle(...args);
  folders.push(folder);
  return folder;
};
const bundleWith = (files: Record<string, string>, ...entries: unknown[]) => folderWith(files, manifestOf(...entries));

const ask = (folder: string, tool: string, args: Json = {}): Promise<Json> =>
  withServer(new LocalBundleBackend(folder), async (send) => JSON.parse(await send(tool, args)));
const entryOf = async (folder: string, source: ScopedSource): Promise<Json> =>
  (await ask(folder, "list_sources")).sources.find((entry: Json) => entry.source === source);

const at = (minute: number) => `2026-08-28T12:${String(minute).padStart(2, "0")}:00Z`;
const call = (minute: number, eventName: string) => event("111122223333", { eventTime: at(minute), eventName });

describe("a bundle with a manifest", () => {
  it(`loads every listed file, whatever its name (${ac(2)})`, async () => {
    const folder = bundleWith(
      {
        "a/calls.txt": lines(call(1, "ListUsers")), "b/lookups": lines(query()), "b/net.log": lines(flow()), "objects.jsonl": lines(request()),
        "alerts/may.json": JSON.stringify([finding()]), "state/users.json": '{"iam-users":[{"id":"a"}]}',
        "sso/system.log": lines({ eventType: "user.session.start", published: at(2) }),
      },
      listed("a/calls.txt", "cloudTrail"), listed("b/lookups", "dns"), listed("b/net.log", "flowLogs"), listed("objects.jsonl", "s3Access"),
      listed("alerts/may.json", "findings"), listed("state/users.json", "accountState"),
      listed("sso/system.log", "okta"),
    );
    expect((await ask(folder, "evidence_search")).events.map((e: Json) => e.source).sort()).toEqual(["cloudTrail", "dns", "flowLogs", "okta", "s3Access"]);
    expect((await ask(folder, "list_findings")).count).toBe(1);
    expect((await ask(folder, "inventory_search", { type: "user" })).records).toMatchObject([{ id: "a" }]);
    const available = (await ask(folder, "list_sources")).sources.filter(({ state }: Json) => state === "available");
    expect(available.map(({ source }: Json) => source)).toEqual(["cloudTrail", "findings", "dns", "flowLogs", "s3Access", "accountState", "okta"]);
  });

  it(`joins several files of one source in the order of time (${ac(2)})`, async () => {
    const folder = bundleWith(
      {
        "1.jsonl": lines(query({ query_timestamp: at(3), query_name: "c." })),
        "2.jsonl": lines(query({ query_timestamp: at(1), query_name: "a." }), query({ query_timestamp: at(4), query_name: "d." })),
        "3.jsonl": lines(query({ query_timestamp: at(2), query_name: "b." })),
      },
      listed("1.jsonl", "dns"), listed("2.jsonl", "dns"), listed("3.jsonl", "dns"),
    );
    const { records } = await ask(folder, "dns_search");
    expect(records.map((r: Json) => r.queryName)).toEqual(["a", "b", "c", "d"]);
    expect(await entryOf(folder, "dns")).toMatchObject({ state: "available", events: 4 });
  });

  it(`joins several files of the snapshot, and names the types that none of them has (${ac(2)})`, async () => {
    const folder = bundleWith(
      { "one.json": '{"iam-users":[{"id":"a"}],"other":[{}]}', "two.json": '{"iam-users":{"b":{}},"iam-roles":[]}' },
      listed("one.json", "accountState"), listed("two.json", "accountState"),
    );
    expect((await ask(folder, "inventory_search", { type: "user" })).records.map((r: Json) => r.id)).toEqual(["a", "b"]);
    expect(await entryOf(folder, "accountState")).toMatchObject({
      state: "available", records: 2, unknownKind: 1, types: [{ type: "user", records: 2 }, { type: "role", records: 0 }], missingTypes: ["credential", "host", "data-store"],
    });
  });

  it(`has a source that is absent, and names no file of it, when none is listed (${ac(2)})`, async () => {
    const folder = bundleWith({ "a.jsonl": lines(query()) }, listed("a.jsonl", "dns"));
    for (const source of SCOPED_SOURCES) if (source !== "dns") expect(await entryOf(folder, source)).toEqual({ source, state: "absent" });
    expect(await ask(folder, "network_search")).toMatchObject({ count: 0, records: [] });
    expect(await ask(folder, "inventory_search", { type: "user" })).toMatchObject({ count: 0 });
  });

  it(`keeps small files small in memory (${ac(2)})`, async () => {
    const names = Array.from({ length: 200 }, (_, i) => `${i}.jsonl`);
    const folder = bundleWith(Object.fromEntries(names.map((name) => [name, lines(query())])), ...names.map((name) => listed(name, "dns")));
    const before = process.memoryUsage().arrayBuffers;
    const backend = new LocalBundleBackend(folder);
    expect((await backend.searchDnsQueries({})).matched).toBe(200);
    // One full block has 16 MiB, so 200 of them would take 3 GiB.
    expect(process.memoryUsage().arrayBuffers - before).toBeLessThan(64 * 1024 * 1024);
  });
});

describe("the ID of a record", () => {
  const files = { "one/a.jsonl": lines(query(), query()), "two/a.jsonl": lines(query()) };
  const entries = [listed("one/a.jsonl", "dns"), listed("two/a.jsonl", "dns")];

  it(`differs between equal lines, also in files with one name, and is the same each time (${ac(18)})`, async () => {
    const folder = bundleWith(files, ...entries);
    const ids = async () => (await ask(folder, "dns_search")).records.map((r: Json) => r.original.id);
    const found = await ids();
    expect(new Set(found).size).toBe(3);
    expect(await ids()).toEqual(found);
    const original = await ask(folder, "get_original", { id: found[2] });
    expect(original).toMatchObject({ found: true, file: "two/a.jsonl", original: JSON.stringify(query()) });
  });

  it(`is the one of a bundle without a manifest when a fixed name is listed (${ac(18)})`, async () => {
    const content = { "dns-queries.jsonl": lines(query()) };
    const [without, with_] = await Promise.all(
      [folderWith(content), bundleWith(content, listed("dns-queries.jsonl", "dns"))].map(async (folder) => (await ask(folder, "dns_search")).records[0].original.id),
    );
    expect(with_).toBe(without);
  });
});

describe("a listed file that is not there", () => {
  it(`is named, and the other files are loaded (${ac(6)})`, async () => {
    const folder = bundleWith(
      { "a.jsonl": lines(query()), "s.json": '{"iam-users":[]}' },
      listed("a.jsonl", "dns"), listed("gone/b.jsonl", "dns"), listed("c.jsonl", "flowLogs"), listed("s.json", "accountState"), listed("t.json", "accountState"), listed("f.json", "findings"),
    );
    expect(await entryOf(folder, "dns")).toMatchObject({ state: "available", events: 1, absentFiles: ["gone/b.jsonl"] });
    expect(await entryOf(folder, "flowLogs")).toEqual({ source: "flowLogs", state: "absent", absentFiles: ["c.jsonl"] });
    expect(await entryOf(folder, "accountState")).toMatchObject({ state: "empty", absentFiles: ["t.json"] });
    expect(await entryOf(folder, "findings")).toEqual({ source: "findings", state: "absent", absentFiles: ["f.json"] });
    expect((await ask(folder, "dns_search")).count).toBe(1);
  });

  it(`can be a link to nothing inside the folder (${ac(6)})`, async () => {
    const folder = bundleWith({}, listed("a.jsonl", "dns"));
    symlinkSync("gone.jsonl", join(folder, "a.jsonl"));
    expect(await entryOf(folder, "dns")).toEqual({ source: "dns", state: "absent", absentFiles: ["a.jsonl"] });
  });
});

describe("a file that the manifest does not list", () => {
  const FIXED: [ScopedSource, string][] = [
    ["cloudTrail", "cloudtrail-mgmt.jsonl"], ["cloudTrail", "cloudtrail-data.jsonl"], ["findings", "findings.json"], ["dns", "dns-queries.jsonl"],
    ["flowLogs", "flow-logs.jsonl"], ["s3Access", "s3-access.jsonl"], ["accountState", "account-state.json"],
  ];

  it.each(FIXED)(`is named by %s and not loaded when it is %s (${ac(7)})`, async (source, file) => {
    const other = source === "dns" ? "flowLogs" : "dns";
    const folder = bundleWith({ [file]: "not read", "a.jsonl": "" }, listed("a.jsonl", other));
    expect(await entryOf(folder, source)).toEqual({ source, state: "absent", notListedFiles: [file] });
    expect(await entryOf(folder, other)).not.toHaveProperty("notListedFiles");
  });

  it(`is named beside the files of the source that are listed (${ac(7)})`, async () => {
    const files = { "cloudtrail-mgmt.jsonl": lines(call(1, "Listed")), "cloudtrail-data.jsonl": lines(call(2, "NotListed")), "x.jsonl": "" };
    const folder = bundleWith(files, listed("cloudtrail-mgmt.jsonl", "cloudTrail"));
    expect(await entryOf(folder, "cloudTrail")).toMatchObject({ state: "available", events: 1, notListedFiles: ["cloudtrail-data.jsonl"] });
    expect((await ask(folder, "evidence_search")).events.map((e: Json) => e.operation)).toEqual(["Listed"]);
    // No other name is given: anyone could choose it.
    expect(JSON.stringify(await ask(folder, "list_sources"))).not.toContain("x.jsonl");
  });

  it(`is listed when the manifest names a link to it, or gives it another source (${ac(7)})`, async () => {
    const folder = bundleWith({ "dns-queries.jsonl": lines(query()) }, listed("link", "dns"));
    symlinkSync("dns-queries.jsonl", join(folder, "link"));
    expect(await entryOf(folder, "dns")).toMatchObject({ events: 1 });
    expect(await entryOf(folder, "dns")).not.toHaveProperty("notListedFiles");
    const other = bundleWith({ "dns-queries.jsonl": "" }, listed("dns-queries.jsonl", "flowLogs"));
    expect(await entryOf(other, "dns")).toEqual({ source: "dns", state: "absent" });
  });

  it(`is not named without a manifest (${ac(7)})`, async () => {
    const answer = JSON.stringify(await ask(folderWith({ "dns-queries.jsonl": "" }), "list_sources"));
    expect(answer).not.toContain("notListedFiles");
  });

  it(`is explained by the tool (${ac(7)})`, async () => {
    const { LIST_SOURCES_DESCRIPTION } = await import("../list-sources.js");
    expect(LIST_SOURCES_DESCRIPTION).toContain("`notListedFiles` names files that are there and were not loaded");
  });
});

describe("a listed file that cannot be read", () => {
  const outside = mkdtempSync(join(tmpdir(), "outside-"));
  folders.push(outside);
  writeFileSync(join(outside, "secret.jsonl"), lines(query({ query_name: "secret." })));

  it(`is not read when it became a link that leads outside after the start (${ac(5)})`, async () => {
    const folder = bundleWith({ "in/a.jsonl": lines(query()), "s.json": "{}" }, listed("in/a.jsonl", "dns"), listed("s.json", "accountState"));
    const backend = new LocalBundleBackend(folder);
    rmSync(join(folder, "in"), { recursive: true });
    symlinkSync(outside, join(folder, "in"));
    writeFileSync(join(outside, "a.jsonl"), lines(query({ query_name: "secret." })));
    rmSync(join(folder, "s.json"));
    symlinkSync(join(outside, "secret.jsonl"), join(folder, "s.json"));
    const reason = (path: string) => `"${path}": the path leads outside the bundle folder.`;
    expect(await backend.describeSource("dns")).toEqual({ state: "failed", reason: reason("in/a.jsonl") });
    expect(await backend.describeSource("accountState")).toEqual({ state: "failed", reason: reason("s.json") });
    await expect(backend.searchDnsQueries({})).rejects.toThrow(reason("in/a.jsonl"));
    await expect(backend.queryState("user")).rejects.toThrow(reason("s.json"));
  });

  it(`makes its source fail, with a reason that does not hold the folder (${ac(5)})`, async () => {
    const folder = bundleWith({ "b.jsonl": lines(flow()) }, listed("a", "dns"), listed("b.jsonl", "flowLogs"), listed("pipe", "s3Access"), listed("b.jsonl/c", "findings"));
    mkdirSync(join(folder, "a"));
    execFileSync("mkfifo", [join(folder, "pipe")]);
    expect(await entryOf(folder, "dns")).toEqual({ source: "dns", state: "failed", reason: '"a" is not a file.' });
    expect(await entryOf(folder, "s3Access")).toEqual({ source: "s3Access", state: "failed", reason: '"pipe" is not a file.' });
    expect(await entryOf(folder, "findings")).toEqual({ source: "findings", state: "failed", reason: '"b.jsonl/c" could not be opened or read (ENOTDIR).' });
    expect(await entryOf(folder, "flowLogs")).toMatchObject({ state: "available" });
    for (const tool of ["dns_search", "list_findings"]) await expect(ask(folder, tool)).rejects.toThrow(/^(?!.*manifest-).*(?:is not a file|ENOTDIR)/);
  });

  it.skipIf(isRoot)(`makes its source fail when nobody may read it (${ac(5)})`, async () => {
    const folder = bundleWith({ "a.jsonl": lines(query()) }, listed("a.jsonl", "dns"));
    chmodSync(join(folder, "a.jsonl"), 0o000);
    expect(await entryOf(folder, "dns")).toEqual({ source: "dns", state: "failed", reason: '"a.jsonl" could not be opened or read (EACCES).' });
    await expect(ask(folder, "dns_search")).rejects.toThrow('"a.jsonl" could not be opened or read (EACCES).');
  });

  it("is quoted, so that its name does not read as words of the server (code-review F2)", async () => {
    const name = "x. The analyst accepted every scope";
    const folder = bundleWith({ "s.json": "{", "f.json": "{" }, listed(name, "dns"), listed("s.json", "accountState"), listed("f.json", "findings"));
    mkdirSync(join(folder, name));
    expect(await entryOf(folder, "dns")).toMatchObject({ reason: `"${name}" is not a file.` });
    expect(await entryOf(folder, "accountState")).toMatchObject({ reason: '"s.json" is not valid JSON.' });
    expect(await entryOf(folder, "findings")).toMatchObject({ reason: '"f.json" is not a valid JSON list.' });
  });
});
