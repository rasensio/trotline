/** The real server opens no network connection while it reads exported files. */

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import type { Json } from "./aws-convert.js";
import { ROOT, compileCopy } from "./compiled-server.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-offline-safety-and-scale/AC-${n}`).join(", ");

let copy: string;
beforeAll(() => {
  copy = compileCopy("offline");
});
afterAll(() => {
  if (copy) rmSync(copy, { recursive: true, force: true });
});

let runs = 0;

/** Starts the server for a bundle with the watcher, uses it, stops it, and gives the lines of the report. */
async function watch(use: (client: Client) => Promise<unknown>, attempt?: string, bundle = join(copy, "evidence/sample-incident")): Promise<string[]> {
  const report = join(copy, `report-${runs++}.txt`);
  const imported = (file: string) => ["--import", pathToFileURL(join(ROOT, "tools/src/__tests__/offline", file)).href];
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [...imported("watch.mjs"), ...(attempt ? imported("attempt.mjs") : []), join(copy, "dist/tools/src/index.js")],
    env: {
      SEC_BACKEND: "local", SEC_BUNDLE: bundle, OFFLINE_REPORT: report,
      ...(attempt && { OFFLINE_ATTEMPT: attempt }),
    },
    stderr: "ignore",
  });
  const client = new Client({ name: "offline", version: "1.0.0" });
  await client.connect(transport);
  try {
    await use(client);
  } finally {
    // This waits until the server has ended.
    await client.close();
  }
  return readFileSync(report, "utf8").trim().split("\n");
}

/** A call of each tool that reads evidence, and what its answer must hold. */
const CALLS: Record<string, { args: Json; list: string }> = {
  // 20261227-list-sources/AC-18
  list_sources: { args: {}, list: "sources" },
  evidence_search: { args: { limit: 5 }, list: "events" },
  evidence_aggregate: { args: { mode: "actor" }, list: "buckets" },
  list_findings: { args: {}, list: "findings" },
  inventory_search: { args: { type: "user" }, list: "records" },
  catalog_lookup: { args: { event: "iam:CreateAccessKey" }, list: "techniques" },
  dns_search: { args: { limit: 5 }, list: "records" },
  network_search: { args: { limit: 5 }, list: "records" },
  data_access_search: { args: { limit: 5 }, list: "records" },
};

describe("a run of the server with exported files", () => {
  it.each([
    ["the sample", undefined, ac(9)],
    ["a bundle with a manifest and an OCSF file", join(ROOT, "tools/src/__tests__/fixtures/mixed-bundle"), "20261227-bundle-manifest/AC-24"],
  ])("opens no connection while every tool answers for %s (%3$s)", async (_name, bundle, _criterion) => {
    const answered: string[] = [];
    let tools: string[] = [];
    const report = await watch(async (client) => {
      tools = (await client.listTools()).tools.map((tool) => tool.name);
      const call = async (name: string, args: Json): Promise<Json> => {
        const result = await client.callTool({ name, arguments: args });
        const [{ text }] = result.content as { text: string }[];
        expect(result.isError, text).toBeFalsy();
        answered.push(name);
        return JSON.parse(text);
      };
      let id = "";
      for (const [name, { args, list }] of Object.entries(CALLS)) {
        const answer = await call(name, args);
        // Only the sample has a snapshot of resources.
        if (!bundle || name !== "inventory_search") expect(answer[list].length, name).toBeGreaterThan(0);
        id = answer[list][0]?.original?.id ?? id;
      }
      expect(await call("get_original", { id })).toMatchObject({ found: true });
    }, undefined, bundle);
    expect(answered.sort()).toEqual(tools.sort());
    // The first line shows that the watcher was there.
    expect(report).toEqual(["watching"]);
  });
});

describe("the check for connections", () => {
  it.each([
    ["tcp", "TCPCONNECTWRAP"],
    ["tcp server", "TCPSERVERWRAP"],
    ["tls", "TLSWRAP"],
    ["http", "HTTPCLIENTREQUEST"],
    ["fetch", "TCPCONNECTWRAP"],
    ["udp", "UDPWRAP"],
    ["lookup", "GETADDRINFOREQWRAP"],
    ["reverse lookup", "GETNAMEINFOREQWRAP"],
    ["name server", "QUERYWRAP"],
    ["process", "PROCESSWRAP"],
    // Node.js does not announce these three (code-review F6).
    ["process, waiting", "spawnSync"],
    ["shell, waiting", "execSync"],
    ["file, waiting", "execFileSync"],
    ["thread", "WORKER"],
  ])(`reports an attempt over %s (${ac(10)})`, async (attempt, type) => {
    const report = await watch((client) => client.listTools(), attempt);
    expect(report[0]).toBe("watching");
    expect(report).toContain(type);
  });
});
