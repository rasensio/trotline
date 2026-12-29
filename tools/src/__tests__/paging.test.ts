/**
 * Cut results: what they say, and that the parts together are the uncut result
 * (20261227-compact-results/AC-6, 20261227-compact-results/AC-7, 20261227-compact-results/AC-8, 20261227-compact-results/AC-9, 20261227-compact-results/AC-10).
 */

import { afterAll, describe, expect, it } from "vitest";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { DEFAULT_LIMIT, cursorFor, offsetOf, partField, type Search } from "../paging.js";
import { hideInJson } from "../secrets/hide.js";
import { withServer, type Ask } from "./ask.js";
import type { Json } from "./aws-convert.js";
import { PASSWORD } from "./secret-examples.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-compact-results/AC-${n}`).join(", ");
const evidence = (name: string) => fileURLToPath(new URL(`../../../evidence/${name}`, import.meta.url));
const LISTS = { evidence_search: "events", list_findings: "findings", dns_search: "records", network_search: "records", data_access_search: "records" };
type Tool = keyof typeof LISTS;
const TOOLS = Object.keys(LISTS) as Tool[];
const WRONG = "This cursor does not belong to this search, or it was changed. Start the search again without a cursor.";
const LAST = "This is the last part of a cut result. Nothing follows.";

const folders: string[] = [];
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));
function folder(): string {
  const path = mkdtempSync(join(tmpdir(), "paging-"));
  folders.push(path);
  return path;
}

/** Events of one moment and without a usable time in every log, and findings of one level and score. */
function plantedBundle(): string {
  const path = folder();
  const twelve = <T>(make: (i: number) => T) => Array.from({ length: 12 }, (_, i) => make(i));
  const time = (i: number) => (i % 3 === 0 ? "never" : "2026-08-28T12:00:00Z");
  const files: Record<string, (i: number) => Json> = {
    "cloudtrail-mgmt": (i) => ({ eventTime: time(i), eventName: "X", i, recipientAccountId: "111122223333" }),
    // Equal records, too.
    "cloudtrail-data": (i) => ({ eventTime: time(i), eventName: "Y" }),
    "dns-queries": (i) => ({ query_timestamp: time(i), query_name: "example.com.", i }),
    "flow-logs": (i) => ({ start: i % 3 === 0 ? "never" : 1787918400, srcaddr: "192.0.2.1", i }),
    "s3-access": (i) => ({ time: i % 3 === 0 ? "never" : "[28/Aug/2026:12:00:00 +0000]", bucket: "b", i }),
  };
  for (const [file, make] of Object.entries(files)) writeFileSync(join(path, `${file}.jsonl`), [...twelve((i) => JSON.stringify(make(i))), "{broken"].join("\n"));
  writeFileSync(join(path, "findings.json"), JSON.stringify(twelve((i) => ({ Id: String(i), Severity: i % 2 ? 5 : "none", CreatedAt: time(i) }))));
  return path;
}

const BUNDLES = { sample: evidence("sample-incident"), demo: evidence("demo-incident"), planted: plantedBundle() };
const call = async (ask: Ask, tool: Tool, args: Json = {}): Promise<Json> => JSON.parse(await ask(tool, args));

/** All parts, from the first to the one without a cursor. */
async function partsOf(ask: Ask, tool: Tool, args: Json): Promise<Json[]> {
  const parts = [await call(ask, tool, args)];
  for (let cursor = parts[0].part?.cursor; cursor; cursor = parts.at(-1)!.part.cursor) {
    parts.push(await call(ask, tool, { ...args, cursor }));
    if (parts.length > 2000) throw new Error("The parts do not end");
  }
  return parts;
}

const cases = Object.entries(BUNDLES).flatMap(([name, bundle]) => TOOLS.map((tool) => ({ name, bundle, tool })));

describe("the parts of a cut result", () => {
  it.each(cases)(`hold every event of $tool on $name once, in order (${ac(6, 7, 8, 10)})`, async ({ bundle, tool }) => {
    const backend = new LocalBundleBackend(bundle);
    const list = LISTS[tool];
    await withServer(backend, async (ask) => {
      // Together the bundles have more events than the highest limit, so the uncut search asks the backend.
      const query = { limit: 1_000_000 };
      const uncut =
        tool === "evidence_search" ? await backend.searchEvents(query)
        : tool === "list_findings" ? await backend.listFindings(query).then(({ matched, findings }) => ({ matched, records: findings }))
        : tool === "dns_search" ? await backend.searchDnsQueries(query)
        : tool === "network_search" ? await backend.searchFlowLogs(query)
        : await backend.searchS3AccessLogs(query);
      const ids = uncut.records.map((event) => event.original.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(uncut.matched).toBe(ids.length);

      for (const limit of [1, 7, undefined]) {
        const parts = await partsOf(ask, tool, limit ? { limit } : {});
        const size = limit ?? DEFAULT_LIMIT;
        expect(parts.flatMap((part) => part[list].map((event: Json) => event.original.id)), String(limit)).toEqual(ids);
        expect(parts).toHaveLength(Math.max(1, Math.ceil(ids.length / size)));
        const { part: _part, count: _count, [list]: _list, ...around } = parts[0];
        parts.forEach((answer, i) => {
          const { part, count, [list]: events, ...rest } = answer;
          expect(rest).toEqual(around);
          expect(count).toBe(events.length);
          if (parts.length === 1) return expect(part).toBeUndefined();
          const isLast = i === parts.length - 1;
          expect(part).toEqual({
            matched: ids.length, from: i * size + 1, to: i * size + count, note: isLast ? LAST : expect.stringContaining("This result is cut."),
            ...(!isLast && { cursor: expect.stringMatching(/^\d+\.[0-9a-f]{32}$/) }),
          });
        });
      }
    });
  }, 60_000);

  it(`can have different sizes (${ac(8, 9)})`, async () => {
    await withServer(new LocalBundleBackend(BUNDLES.demo), async (ask) => {
      const whole = (await call(ask, "dns_search", { limit: 20 })).records;
      const first = await call(ask, "dns_search", { limit: 5 });
      const second = await call(ask, "dns_search", { limit: 15, cursor: first.part.cursor });
      expect([...first.records, ...second.records]).toEqual(whole);
      expect(second.part).toMatchObject({ from: 6, to: 20 });
    });
  });

  it(`are the same in every run, so a cursor works after a restart (${ac(8)})`, async () => {
    const first = await withServer(new LocalBundleBackend(BUNDLES.demo), (ask) => ask("evidence_search", { limit: 3 }));
    const { cursor } = JSON.parse(first).part;
    const next = () => withServer(new LocalBundleBackend(BUNDLES.demo), (ask) => ask("evidence_search", { limit: 3, cursor }));
    expect(await next()).toBe(await next());
  });
});

describe("a result that holds every match", () => {
  it(`has no \`part\`, also when it is empty or exactly full (${ac(7)})`, async () => {
    await withServer(new LocalBundleBackend(BUNDLES.planted), async (ask) => {
      for (const tool of TOOLS) {
        const { count } = await call(ask, tool, { limit: 1000 });
        for (const args of [{ limit: 1000 }, { limit: count }, { contains: "no such text" }]) {
          expect(await call(ask, tool, args), tool).not.toHaveProperty("part");
        }
        expect((await call(ask, tool, { limit: count - 1 })).part.matched, tool).toBe(count);
      }
    });
  });

  it(`does not take \`total\` of list_findings for the number of matches (${ac(6)})`, async () => {
    const answer = await withServer(new LocalBundleBackend(BUNDLES.sample), (ask) => call(ask, "list_findings", { type: "S3", limit: 1 }));
    expect(answer.total).toBe(16);
    expect(answer.part.matched).toBeLessThan(16);
    expect(answer.part.matched).toBeGreaterThan(1);
  });
});

describe("a cursor", () => {
  const refused = async (ask: Ask, tool: string, args: Json) => {
    const error = await ask(tool, args).then(() => undefined, (e: Error) => e.message);
    expect(error, JSON.stringify([tool, args])).toBe(WRONG);
  };

  it.each(TOOLS)(`of %s is refused when it was changed, or for another search (${ac(9)})`, async (tool) => {
    await withServer(new LocalBundleBackend(BUNDLES.demo), async (ask) => {
      const args = { limit: 1, contains: "." };
      const { cursor } = (await call(ask, tool, args)).part ?? {};
      expect(cursor).toBeDefined();
      const [offset, digest] = cursor.split(".");
      const changed = [
        "", "x", `${Number(offset) + 1}.${digest}`, `0.${digest}`, `0${offset}.${digest}`, `-${offset}.${digest}`, `${offset}.${digest.slice(1)}`, `${offset}.${digest}0`,
        `${offset}.${digest.toUpperCase().replace(/^\d+$/, "A")}`, ` ${cursor}`, `${cursor}\n`, `1e1.${digest}`, `password=${PASSWORD}`, "9".repeat(100_000),
      ].filter((text) => text !== cursor);
      for (const text of changed) await refused(ask, tool, { ...args, cursor: text });
      // Other filters: one more, one less, another value. The order of the arguments and the limit do not matter.
      await refused(ask, tool, { cursor });
      await refused(ask, tool, { contains: "a", cursor });
      await refused(ask, tool, tool === "list_findings" ? { ...args, region: "us-west-2", cursor } : { ...args, since: "2026-01-01", cursor });
      for (const other of TOOLS.filter((name) => name !== tool)) await refused(ask, other, { ...args, cursor });
      expect((await call(ask, tool, { cursor, contains: ".", limit: 2 })).part.from).toBe(2);
    });
  });

  it(`fits the classes in any order, and no others (${ac(9)})`, async () => {
    await withServer(new LocalBundleBackend(BUNDLES.demo), async (ask) => {
      const { part } = await call(ask, "evidence_search", { classes: ["dns-lookup", "sign-in"], limit: 1 });
      expect((await call(ask, "evidence_search", { classes: ["sign-in", "dns-lookup"], cursor: part.cursor })).part.from).toBe(2);
      await refused(ask, "evidence_search", { classes: ["sign-in"], cursor: part.cursor });
      await refused(ask, "evidence_search", { cursor: part.cursor });
    });
  });

  it(`is refused when the evidence is another one (${ac(9)})`, async () => {
    const { cursor } = JSON.parse(await withServer(new LocalBundleBackend(BUNDLES.demo), (ask) => ask("evidence_search", { limit: 1 }))).part;
    const copy = folder();
    cpSync(BUNDLES.demo, copy, { recursive: true });
    await withServer(new LocalBundleBackend(copy), async (ask) => void (await call(ask, "evidence_search", { limit: 1, cursor })));
    writeFileSync(join(copy, "flow-logs.jsonl"), '{"start":1}');
    await withServer(new LocalBundleBackend(copy), (ask) => refused(ask, "evidence_search", { limit: 1, cursor }));
  });

  it(`is refused by evidence_aggregate, which cuts nothing (${ac(9)})`, async () => {
    await withServer(new LocalBundleBackend(BUNDLES.demo), async (ask) => {
      await expect(ask("evidence_aggregate", { mode: "region", cursor: "x" })).rejects.toThrow("cursor");
    });
  });

  it(`shows no evidence and no filter, and is never taken for a secret (${ac(10)})`, () => {
    const search: Search = { tool: "dns_search", filters: { contains: `password=${PASSWORD}` }, evidence: ["a"] };
    const cursors = Array.from({ length: 5000 }, (_, i) => cursorFor(search, i * 199));
    for (const cursor of cursors) expect(cursor).toMatch(/^\d+\.[0-9a-f]{32}$/);
    const text = JSON.stringify(cursors.map((_, i) => partField(search, i * 199, 1, 10_000_000)), null, 2);
    expect(hideInJson(text)).toEqual({ text, hidden: {} });
    expect(new Set(cursors.map((cursor) => cursor.split(".")[1])).size).toBe(cursors.length);
    expect(offsetOf(search, cursors[7])).toBe(7 * 199);
  });
});
