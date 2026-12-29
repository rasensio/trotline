/** The counts of records that could not be read, in the answer of every log tool. */

import { describe, expect, it } from "vitest";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { SOURCES } from "../backends/sources.js";
import type { Normalizer } from "../normalizer.js";
import { registerTools } from "../tools.js";
import type { EvidenceBackend, EvidenceSource } from "../types.js";
import type { Json } from "./aws-convert.js";
import { CALLS } from "./classes.js";

const BROKEN = fileURLToPath(new URL("fixtures/broken-bundle", import.meta.url));
const SAMPLE = fileURLToPath(new URL("../../../evidence/sample-incident", import.meta.url));
const ac = (...numbers: number[]) => numbers.map((n) => `20261227-evidence-honesty/AC-${n}`).join(", ");

const NOTE =
  "These counts are for the whole source, whatever the filters. Records that could not be parsed or are of an unknown kind are not in " +
  "any answer. A time filter cannot find a record without a usable time. Treat them as a visibility gap.";

async function withClient<T>(backend: EvidenceBackend, use: (client: Client) => Promise<T>): Promise<T> {
  const server = new McpServer({ name: "coverage", version: "1.0.0" });
  registerTools(server, backend);
  const client = new Client({ name: "coverage", version: "1.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  await client.connect(clientSide);
  try {
    return await use(client);
  } finally {
    await client.close();
  }
}

/** An error comes back as { error }. */
const ask = (backend: EvidenceBackend, name: string, args: Json = {}): Promise<Json> =>
  withClient(backend, async (client) => {
    const result = await client.callTool({ name, arguments: args });
    const [{ text }] = result.content as { text: string }[];
    return result.isError ? { error: text } : JSON.parse(text);
  });

// Counted by hand in the fixture. The two CloudTrail files are one source.
const TOOLS: [tool: string, args: Json, source: EvidenceSource, counts: Json][] = [
  ["evidence_search", { classes: CALLS }, "cloudTrail", { notParsed: 3, unknownKind: 0, noUsableTime: 2 }],
  ["evidence_aggregate", { mode: "operation", classes: CALLS }, "cloudTrail", { notParsed: 3, unknownKind: 0, noUsableTime: 2 }],
  ["list_findings", {}, "findings", { notParsed: 5, unknownKind: 0, noUsableTime: 2 }],
  ["dns_search", {}, "dns", { notParsed: 4, unknownKind: 0, noUsableTime: 2 }],
  ["network_search", {}, "flowLogs", { notParsed: 1, unknownKind: 0, noUsableTime: 3 }],
  ["data_access_search", {}, "s3Access", { notParsed: 5, unknownKind: 0, noUsableTime: 2 }],
];
/** The two tools that search several sources say which one has the gap. */
const reported = (tool: string, source: EvidenceSource, counts: Json) => {
  const coverage = { complete: false, ...counts, note: NOTE };
  return tool.startsWith("evidence_") ? [{ source, ...coverage }] : coverage;
};
const NOTHING = { contains: "no such text" };

describe("coverage", () => {
  it.each(TOOLS)(`of %s %j has the counts of its source (${ac(10, 11, 12)})`, async (tool, args, source, counts) => {
    const answer = await ask(new LocalBundleBackend(BROKEN), tool, args);
    expect(answer.coverage).toEqual(reported(tool, source, counts));
  });

  it.each(TOOLS)(`of %s %j is the same for every filter, also when nothing is found (${ac(10, 11)})`, async (tool, args, source, counts) => {
    const time = tool === "list_findings" ? {} : { since: "2026-08-28", until: "2026-08-28" };
    for (const filter of [NOTHING, { ...NOTHING, ...time }, { limit: 1 }, time]) {
      const answer = await ask(new LocalBundleBackend(BROKEN), tool, { ...args, ...filter });
      expect(answer.coverage, JSON.stringify(filter)).toEqual(reported(tool, source, counts));
      if ("contains" in filter) expect(answer.buckets ?? answer.count).toEqual(answer.buckets ? [] : 0);
    }
  });

  it.each(TOOLS)(`of %s %j is left out when every record could be read (${ac(14)})`, async (tool, args) => {
    expect(await ask(new LocalBundleBackend(SAMPLE), tool, args)).not.toHaveProperty("coverage");
  });

  it(`belongs to one source only (${ac(10, 14)})`, async () => {
    const folder = mkdtempSync(join(tmpdir(), "coverage-"));
    try {
      cpSync(SAMPLE, folder, { recursive: true });
      writeFileSync(join(folder, "dns-queries.jsonl"), "{broken secret-text");
      for (const [tool, args, source] of TOOLS) {
        const answer = await ask(new LocalBundleBackend(folder), tool, args);
        expect("coverage" in answer, tool).toBe(source === "dns");
        expect(JSON.stringify(answer.coverage) ?? "").not.toContain("secret-text");
      }
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });

  it.each(TOOLS)(`of %s %j counts a record of an unknown kind, and the others are answered (${ac(13)})`, async (tool, args, source, counts) => {
    const { normalizer } = SOURCES[source].format;
    // One record of each source holds one of these texts.
    const odd = /"good-1"|"i-good-1"|"eni-good-1"/;
    const standIn: Normalizer = {
      convert: (original, context) =>
        odd.test(typeof original === "string" ? original : JSON.stringify(original))
          ? { outcome: "unclassified", reason: "the kind is not known" }
          : normalizer.convert(original, context),
    };
    const sources = { ...SOURCES, [source]: { ...SOURCES[source], format: { ...SOURCES[source].format, normalizer: standIn } } };
    const before = await ask(new LocalBundleBackend(BROKEN), tool, args);
    const answer = await ask(new LocalBundleBackend(BROKEN, sources), tool, args);
    expect(answer.coverage).toEqual(reported(tool, source, { ...counts, unknownKind: 1 }));
    const size = (a: Json) => a.count ?? a.buckets.reduce((sum: number, b: Json) => sum + b.count, 0);
    expect(size(answer)).toBe(size(before) - 1);
  });

  it(`does not replace the error for a broken findings.json (${ac(19)})`, async () => {
    const folder = mkdtempSync(join(tmpdir(), "coverage-"));
    try {
      writeFileSync(join(folder, "findings.json"), "{ secret");
      expect(await ask(new LocalBundleBackend(folder), "list_findings")).toEqual({ error: "findings.json is not a valid JSON list." });
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });

  it(`is explained by every tool that can return it (${ac(14)})`, async () => {
    const { tools } = await withClient(new LocalBundleBackend(BROKEN), (client) => client.listTools());
    for (const [name] of TOOLS) {
      expect(tools.find((tool) => tool.name === name)!.description, name).toContain("Without `coverage`, every record");
    }
  });
});
