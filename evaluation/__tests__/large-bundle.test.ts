/**
 * The script behind `npm run benchmark`, with a small bundle.
 * The bundle with OCSF events is for the performance target of 20261227-bundle-manifest, which has no criterion of its own.
 */

import { afterAll, describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { LocalBundleBackend } from "../../tools/src/backends/local-bundle.js";
import { storedSchema, validateEvent } from "../../tools/src/__tests__/ocsf/validate.js";
import { registerTools } from "../../tools/src/tools.js";
import { FULL_PLAN, PASSWORD, failuresOf, generateBundle, generateOcsfBundle, problemWith, runSearch, type BundlePlan, type Expected, type Measured } from "../large-bundle.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-offline-safety-and-scale/AC-${n}`).join(", ");
const SMALL: BundlePlan = { cloudTrail: 1_400, dns: 180, flowLogs: 140, s3Access: 130, findings: 100 };

const folders: string[] = [];
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));
function generate(plan: BundlePlan = SMALL) {
  const folder = mkdtempSync(join(tmpdir(), "large-bundle-test-"));
  folders.push(folder);
  return { folder, expected: generateBundle(folder, plan) };
}
const lines = (folder: string, file: string) => readFileSync(join(folder, file), "utf8").trimEnd().split("\n");

/** Runs every search on the bundle, and expects no problem. */
async function runAll(folder: string, expected: Expected): Promise<void> {
  const server = new McpServer({ name: "large-bundle-test", version: "1.0.0" });
  registerTools(server, new LocalBundleBackend(folder));
  const client = new Client({ name: "large-bundle-test", version: "1.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  await client.connect(clientSide);
  for (const search of expected) {
    const { times, problems } = await runSearch(search, async (name, args) => {
      const result = await client.callTool({ name, arguments: args });
      return (result.content as { text: string }[])[0].text;
    });
    expect(problems).toEqual([]);
    expect(times).toHaveLength(search.parts ?? 1);
  }
  await client.close();
}

describe("the generated bundle with OCSF events", () => {
  it("gives every search the expected count, with valid events of every class (20261227-bundle-manifest)", async () => {
    const folder = mkdtempSync(join(tmpdir(), "large-bundle-test-"));
    folders.push(folder);
    const expected = generateOcsfBundle(folder, 2_000);
    await runAll(folder, expected);
    expect(new Set(expected.map(({ tool }) => tool)).size).toBe(7);

    const events = lines(folder, "events.jsonl");
    expect(events).toHaveLength(2_000);
    expect(new Set(events.map((line) => JSON.parse(line).class_uid)).size).toBe(8);
    expect(events.filter((line) => line.includes(PASSWORD))).toHaveLength(400);
    // As large as an event of CloudTrail, so that the full file is longer than the longest text.
    expect(events.reduce((sum, line) => sum + line.length + 1, 0) / events.length * 500_000).toBeGreaterThan(537_000_000);
    const schema = storedSchema();
    for (const line of events.slice(0, 20)) expect(validateEvent({ ...JSON.parse(line), exampleRequest: undefined }, schema), line).toEqual([]);
  });
});

describe("the generated bundle", () => {
  it(`gives every search the expected count (${ac(12, 14)})`, async () => {
    const { folder, expected } = generate();
    await runAll(folder, expected);
    const tools = new Set(expected.map((search) => search.tool));
    expect([...tools].sort()).toEqual(["data_access_search", "dns_search", "evidence_aggregate", "evidence_search", "list_findings", "list_sources", "network_search"]);
    for (const tool of tools) {
      // It has no filter, so its only answer covers everything (20261227-list-sources/AC-19).
      if (tool === "list_sources") {
        expect(expected.filter((search) => search.tool === tool)).toEqual([{ tool, arguments: {}, count: Object.values(SMALL).reduce((sum, count) => sum + count) }]);
        continue;
      }
      const counts = expected.filter((search) => search.tool === tool).map((search) => search.count);
      expect(Math.min(...counts), tool).toBe(0);
      expect(Math.max(...counts), tool).toBeGreaterThan(0);
    }
    expect(expected.some((search) => search.hides)).toBe(true);

    // The second part without a filter, and a cut result read to its end (20261227-compact-results/AC-20).
    // These two tools never cut their answer.
    for (const tool of [...tools].filter((name) => name !== "evidence_aggregate" && name !== "list_sources")) {
      const cut = expected.filter((search) => search.tool === tool && (search.parts ?? 1) > 1);
      expect(cut.map(({ parts, count, matched }) => parts! * count >= matched!), tool).toEqual([false, true]);
      expect(cut[0].arguments, tool).toEqual({});
    }

    // Over all classes too, and for one actor (20261227-neutral-tools/AC-27).
    const everyClass = expected.filter(({ tool, arguments: args }) => tool.startsWith("evidence_") && !("classes" in args));
    expect(everyClass.filter(({ arguments: args }) => "actor" in args).map(({ tool }) => tool)).toEqual(["evidence_search", "evidence_search", "evidence_aggregate"]);
    expect(everyClass.find(({ arguments: args }) => args.mode === "sourceIP")?.count).toBe(SMALL.cloudTrail + SMALL.dns + SMALL.flowLogs + SMALL.s3Access);
  });

  it(`has the planned number of records, and the size of those in the sample (${ac(11)})`, () => {
    const { folder } = generate();
    const files = { "cloudtrail-mgmt.jsonl": SMALL.cloudTrail, "dns-queries.jsonl": SMALL.dns, "flow-logs.jsonl": SMALL.flowLogs, "s3-access.jsonl": SMALL.s3Access };
    for (const [file, count] of Object.entries(files)) expect(lines(folder, file), file).toHaveLength(count);
    expect(JSON.parse(readFileSync(join(folder, "findings.json"), "utf8"))).toHaveLength(SMALL.findings);

    const events = lines(folder, "cloudtrail-mgmt.jsonl");
    expect(new Set(events.map((line) => JSON.parse(line).eventID)).size).toBe(SMALL.cloudTrail);
    expect(events.filter((line) => line.includes(PASSWORD))).toHaveLength(SMALL.cloudTrail / 10);
    const sample = ["mgmt", "data"].flatMap((log) => lines("evidence/sample-incident", `cloudtrail-${log}.jsonl`));
    const average = (list: string[]) => list.reduce((sum, line) => sum + Buffer.byteLength(line) + 1, 0) / list.length;
    expect(average(events)).toBeGreaterThanOrEqual(average(sample));
  });

  it(`is the same each time (${ac(11)})`, () => {
    const [first, second] = [generate().folder, generate().folder];
    expect(readdirSync(first).sort()).toEqual(readdirSync(second).sort());
    for (const file of readdirSync(first)) expect(readFileSync(join(first, file)).equals(readFileSync(join(second, file))), file).toBe(true);
  });

  it(`has 500,000 events in the full plan, most of them CloudTrail (${ac(11)})`, () => {
    expect(Object.values(FULL_PLAN).reduce((sum, count) => sum + count)).toBe(500_000);
    expect(FULL_PLAN.cloudTrail).toBeGreaterThanOrEqual(400_000);
    for (const count of Object.values(FULL_PLAN)) expect(count).toBeGreaterThan(0);
  });
});

describe("the measurement", () => {
  const search = { tool: "dns_search", arguments: {}, count: 2 };
  const good: Measured = { loadingMs: 59_999, searches: [{ search, ms: 1_999 }], peakBytes: 1, problems: [] };

  it(`fails for a missed target or a wrong answer (${ac(12)})`, () => {
    expect(failuresOf(good)).toEqual([]);
    expect(failuresOf({ ...good, loadingMs: 60_000 })).toEqual(["Loading took 60.0 seconds. The target is under 60.0 seconds."]);
    expect(failuresOf({ ...good, searches: [...good.searches, { search, ms: 2_000 }] })).toEqual(["dns_search {} took 2.0 seconds. The target is under 2.0 seconds."]);
    expect(failuresOf({ ...good, problems: ["wrong"] })).toEqual(["wrong"]);
  });

  it(`notices a wrong count, unread records, and secrets that were not found (${ac(12, 13)})`, () => {
    const answer = (more: object) => JSON.stringify({ records: [1, 2], ...more });
    expect(problemWith(search, answer({}))).toBeUndefined();
    expect(problemWith(search, answer({ records: [1] }))).toBe("dns_search {}: 1 events, not 2");
    expect(problemWith(search, answer({ coverage: {} }))).toContain("could not be read");
    expect(problemWith(search, answer({ note: PASSWORD }))).toContain("shows an invented secret");
    expect(problemWith({ ...search, hides: true }, answer({}))).toContain("no secret was found");
  });

  it("notices a wrong number of matches, and parts that do not fit together (20261227-compact-results/AC-20)", async () => {
    const cut = { tool: "dns_search", arguments: {}, count: 1, matched: 2, parts: 2 };
    const part = (id: string, matched: number, cursor?: string) => JSON.stringify({ part: { matched, cursor }, records: [{ original: { id } }] });
    const problems = async (...answers: string[]) => (await runSearch(cut, async () => answers.shift()!)).problems;
    expect(await problems(part("a", 2, "c"), part("b", 2))).toEqual([]);
    expect(await problems(part("a", 3, "c"), part("b", 2))).toEqual(["dns_search {}: 3 matches, not 2"]);
    expect(await problems(part("a", 2, "c"), part("a", 2))).toEqual(["dns_search {}: 1 different events in 2 parts, not 2"]);
    expect((await problems(part("a", 2)))[0]).toBe("dns_search {}: part 1 has no cursor, but more follows");
    expect((await problems(part("a", 2, "c"), part("b", 2, "d")))[0]).toBe("dns_search {}: part 2 has a cursor, but nothing follows");
  });

  it(`runs neither in npm test nor in CI (${ac(14)})`, () => {
    const { scripts } = JSON.parse(readFileSync("package.json", "utf8"));
    expect(scripts.benchmark).toContain("large-bundle");
    for (const text of [scripts.test, readFileSync(".github/workflows/ci.yml", "utf8")]) expect(text).not.toMatch(/benchmark|large-bundle/);
  });
});
