/** The default answer of each tool is short enough for Claude Code to show it (20261227-compact-results/AC-11, 20261227-read-only-and-injection-tests/AC-21). */

import { describe, expect, it } from "vitest";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { EVENT_CLASSES } from "../event-classes.js";
import { DEFAULT_LIMIT, partField } from "../paging.js";
import { readScopePolicy, type ScopePolicy } from "../scope-policy.js";
import { registerTools } from "../tools.js";
import { listed, manifestOf, writeBundle } from "./manifest-evidence.js";
import { RESOURCE_TYPES } from "../types.js";

const evidence = (bundle: string) => fileURLToPath(new URL(`../../../evidence/${bundle}`, import.meta.url));
const SAMPLE = evidence("sample-incident");
const BUNDLES = ["sample-incident", "demo-incident", "northgate-incident"];
const SHOWN = 50_000;

/** The longest `part` that a bundle of a million events gives. */
const PART = partField({ tool: "evidence_search", filters: {}, evidence: [] }, 900_000, DEFAULT_LIMIT, 1_000_000);
/** What it adds to an answer. The answer is indented by two. */
const PART_LENGTH = JSON.stringify(PART, null, 2).length;

/**
 * The longest list of scopes that an answer can have: four IDs that fill what it lists, and others that it gives
 * the length of (code-review F12). Anyone who can write to a log can plant them.
 */
class PlantedScopes extends LocalBundleBackend {
  override async scopes() {
    return Array.from({ length: 30 }, (_, i) => ({ scope: { type: "subscription" as const, id: `${"9".repeat(i < 4 ? 248 : 100_000)}${10 + i}` }, records: 100_000 }));
  }
}

async function ask(bundle: string, name: string, args: Record<string, unknown>, policy?: ScopePolicy, Backend = LocalBundleBackend): Promise<string> {
  const server = new McpServer({ name: "answer-size", version: "1.0.0" });
  registerTools(server, new Backend(bundle), policy);
  const client = new Client({ name: "answer-size", version: "1.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  await client.connect(clientSide);
  try {
    const result = await client.callTool({ name, arguments: args });
    expect(result.isError).toBeFalsy();
    return (result.content as { text: string }[])[0].text;
  } finally {
    await client.close();
  }
}

describe("list_sources for a bundle with a manifest", () => {
  // Each name is in the answer twice here: none of the files is there, and each has a stated scope.
  it("is short enough with 200 listed files (20261227-bundle-manifest/AC-6, 20261227-bundle-manifest/AC-10)", async () => {
    const paths = Array.from({ length: 200 }, (_, i) => `exports/2026-01/example-product-events-${1000 + i}.jsonl`);
    const bundle = writeBundle({}, manifestOf(...paths.map((path) => listed(path, "ocsf", { type: "account", id: "111122223333" }))));
    try {
      const text = await ask(bundle, "list_sources", {});
      const entry = JSON.parse(text).sources.find(({ source }: { source: string }) => source === "ocsf");
      expect(entry.absentFiles).toEqual(paths);
      expect(entry.scopeFromManifest).toEqual(paths);
      expect(text.length).toBeLessThan(SHOWN);
    } finally {
      rmSync(bundle, { recursive: true, force: true });
    }
  });
});

describe("the default answer of dns_search", () => {
  // "s3" gives some of the longest answers in the sample, because S3 names resolve to many addresses.
  it("keeps an answer with gaps and `coverage` short enough (code-review F4, 20261227-evidence-honesty)", async () => {
    const bundle = mkdtempSync(join(tmpdir(), "answer-size-"));
    try {
      cpSync(SAMPLE, bundle, { recursive: true });
      const file = join(bundle, "dns-queries.jsonl");
      const withGaps = readFileSync(file, "utf8")
        .trim()
        .split("\n")
        .map((line) => JSON.stringify({ ...JSON.parse(line), srcaddr: null, rcode: null }));
      writeFileSync(file, [...withGaps, "{broken"].join("\n"));
      const text = await ask(bundle, "dns_search", { contains: "s3" });
      const answer = JSON.parse(text);
      // Without these, a sample with fewer matches or no gaps would pass whatever the limit (code-review F11).
      expect(answer.count).toBe(DEFAULT_LIMIT);
      expect(answer.part.cursor).toBeDefined();
      expect(answer.coverage).toBeDefined();
      for (const record of answer.records) expect(record.notProvided).toEqual(expect.arrayContaining(["srcAddr", "rcode"]));
      expect(text.length).toBeLessThan(SHOWN);
    } finally {
      rmSync(bundle, { recursive: true, force: true });
    }
  });
});

describe("the longest default answer (20261227-typed-scopes/AC-24, 20261227-compact-results/AC-11)", () => {
  const TOOLS = { evidence_search: "events", list_findings: "findings", dns_search: "records", network_search: "records", data_access_search: "records" };
  const cases = BUNDLES.flatMap((bundle) => Object.entries(TOOLS).map(([tool, list]) => ({ bundle, tool, list })));
  /** Nothing declared, and two scopes declared of which neither is in the evidence. The first adds a note, and the second the longest status. */
  const POLICIES = [undefined, readScopePolicy("tenant:example-org,account:999988887777")];

  it.each(cases)("of $tool on $bundle is short enough, whatever the filters", async ({ bundle, tool, list }) => {
    // The planted scopes are code-review F3.
    for (const [policy, Backend] of POLICIES.flatMap((policy) => [[policy, LocalBundleBackend], [policy, PlantedScopes]] as const)) {
      const parts = async (args: Record<string, unknown>) => {
        const text = await ask(evidence(bundle), tool, { limit: 1000, ...args }, policy, Backend);
        const { [list]: records, ...rest } = JSON.parse(text) as Record<string, unknown[]>;
        // As in the answer: each record is one line after four blanks, and ends with a comma and a line break.
        const sizes = records.map((record) => JSON.stringify(record).length + 6);
        const around = JSON.stringify({ ...rest, [list]: [] }, null, 2).length + 20;
        // The parts add up to the real answer, so they can be used for one that no filter gives.
        const whole = sizes.reduce((sum, size) => sum + size, around);
        expect(Math.abs(whole - text.length)).toBeLessThan(50);
        return { sizes, around, rest };
      };
      const all = await parts({});
      let { sizes, around } = all;
      if (tool === "evidence_search") {
        // A bundle can hold more events than the highest limit, but no single class does (20261227-neutral-tools/AC-26).
        const perClass = await Promise.all(EVENT_CLASSES.map((name) => parts({ classes: [name] })));
        // Otherwise the longest events could be among those that the limit cut (code-review F3).
        for (const part of perClass) expect(part.sizes.length).toBeLessThan(1000);
        sizes = perClass.flatMap((part) => part.sizes);
        // The filters that leave out the most classes, and every source searched all the same: no answer has both.
        const { notSearched } = (await parts({ actor: "x", operation: "x", service: "x", region: "x", mutatingOnly: true, errorsOnly: true })).rest;
        expect(notSearched).toHaveLength(3);
        around += JSON.stringify(notSearched, null, 4).length + 50;
      } else expect(sizes.length).toBeLessThan(1000);
      const longest = sizes.sort((a, b) => b - a).slice(0, DEFAULT_LIMIT).reduce((sum, size) => sum + size, around + PART_LENGTH);
      expect(longest).toBeLessThan(SHOWN);
      // The answer that a call without arguments really gets.
      const text = await ask(evidence(bundle), tool, {}, policy, Backend);
      expect(JSON.parse(text).count).toBe(Math.min(DEFAULT_LIMIT, all.sizes.length));
      expect(text.length).toBeLessThanOrEqual(longest);
    }
  });

  const others = BUNDLES.flatMap((bundle) => [
    ...["operation", "actor", "sourceIP", "region", "service"].map((mode) => ({ bundle, tool: "evidence_aggregate", args: { mode } })),
    ...RESOURCE_TYPES.map((type) => ({ bundle, tool: "inventory_search", args: { type } })),
  ]);

  it.each(others)("of $tool with $args on $bundle is short enough", async ({ bundle, tool, args }) => {
    for (const policy of POLICIES) expect((await ask(evidence(bundle), tool, args, policy, PlantedScopes)).length).toBeLessThan(SHOWN);
  });
});

describe("the answer of list_sources (20261227-list-sources/AC-17)", () => {
  const cases = BUNDLES.flatMap((bundle) => [undefined, readScopePolicy("tenant:example-org,account:999988887777")].map((policy) => ({ bundle, policy, declared: policy?.declared ?? "none" })));

  it.each(cases)("is short enough for $bundle, also with 30 planted scopes in every source, with these declared: $declared", async ({ bundle, policy }) => {
    expect((await ask(evidence(bundle), "list_sources", {}, policy)).length).toBeLessThan(SHOWN);
    const planted = await ask(evidence(bundle), "list_sources", {}, policy, PlantedScopes);
    expect(planted.length).toBeLessThan(SHOWN);
    const { sources } = JSON.parse(planted) as { sources: { state: string; scopes: { found: unknown[]; leftOut: number } }[] };
    // These bundles have no OCSF file.
    const there = sources.filter(({ state }) => state !== "absent");
    expect(there).toHaveLength(6);
    // Otherwise the planted scopes would not be measured.
    for (const { scopes } of there) {
      expect(scopes.found).toHaveLength(10);
      expect(scopes.leftOut).toBeGreaterThanOrEqual(20);
    }
  });
});
