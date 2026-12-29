/** Checks from the testing phase: the new field names, existing bundles and settings, and hostile arguments. */

import { afterAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { buildBackendFromEnv } from "../config.js";
import { registerTools } from "../tools.js";
import { RESOURCE_TYPES } from "../types.js";
import type { Json } from "./aws-convert.js";

const evidence = (bundle: string) => fileURLToPath(new URL(`../../../evidence/${bundle}`, import.meta.url));
const BUNDLES = ["sample-incident", "demo-incident"];

const clients: Client[] = [];
afterAll(async () => {
  await Promise.all(clients.map((client) => client.close()));
});

/** A server as the settings of its environment make it. */
async function connect(env: NodeJS.ProcessEnv): Promise<Client> {
  const { backend, policy } = buildBackendFromEnv(env);
  const server = new McpServer({ name: "verification", version: "1.0.0" });
  registerTools(server, backend, policy);
  const client = new Client({ name: "verification", version: "1.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  await client.connect(clientSide);
  clients.push(client);
  return client;
}

async function ask(client: Client, name: string, args: Json = {}): Promise<{ isError: boolean; text: string }> {
  const result = await client.callTool({ name, arguments: args });
  const [{ text }] = result.content as { text: string }[];
  return { isError: result.isError === true, text };
}

async function answer(client: Client, name: string, args: Json = {}): Promise<Json> {
  const { isError, text } = await ask(client, name, args);
  expect(isError, text).toBe(false);
  return JSON.parse(text);
}

const sample = await connect({ SEC_BUNDLE: evidence("sample-incident") });

describe("the fields of each event (20261227-neutral-tools/AC-4)", () => {
  const OLD = ["principal", "eventName", "eventSource", "sourceIPAddress", "awsRegion"];

  it.each(BUNDLES)("use the names of the filters and none of the old ones, in %s", async (bundle) => {
    const client = await connect({ SEC_BUNDLE: evidence(bundle) });
    const { events } = await answer(client, "evidence_search", { classes: ["sign-in", "api-activity", "user-change", "role-change"], limit: 1000 });
    expect(events.length).toBeGreaterThan(0);
    for (const event of events) {
      expect(Object.keys(event)).toEqual(expect.arrayContaining(["actor", "operation", "service", "sourceIP", "region"]));
      const named = [...Object.keys(event), ...(event.notProvided ?? []), ...(event.notReadable ?? [])];
      expect(named.filter((name) => OLD.includes(name))).toEqual([]);
    }
  });
});

describe("existing bundles and settings (20261227-neutral-tools/AC-24)", () => {
  it.each(BUNDLES)("answers every type of the inventory from the keys of account-state.json in %s", async (bundle) => {
    const client = await connect({ SEC_BUNDLE: evidence(bundle) });
    const state = JSON.parse(readFileSync(`${evidence(bundle)}/account-state.json`, "utf8")) as Record<string, object>;
    // As the files of a bundle have always named the kinds.
    const KEYS = { user: "iam-users", credential: "iam-access-keys", role: "iam-roles", host: "ec2-instances", "data-store": "s3-buckets" };
    for (const type of RESOURCE_TYPES) {
      const { count } = await answer(client, "inventory_search", { type });
      expect(count, type).toBe(Object.keys(state[KEYS[type]] ?? {}).length);
    }
  });

  it("applies SEC_SCOPES and SEC_ACCEPT_UNKNOWN_SCOPE to every source of a search over all classes", async () => {
    const client = await connect({
      SEC_BUNDLE: evidence("demo-incident"),
      SEC_SCOPES: "account:999999999999",
      SEC_ACCEPT_UNKNOWN_SCOPE: "s3Access,accountState",
    });
    const { events } = await answer(client, "evidence_search", { actor: "vendor.support", limit: 1000 });
    const statuses = new Set(events.map(({ source, scopeStatus }: Json) => `${source} ${scopeStatus}`));
    expect([...statuses].sort()).toEqual(["cloudTrail outOfScope", "s3Access accepted"]);
    const { records } = await answer(client, "inventory_search", { type: "user" });
    for (const { scopeStatus } of records) expect(scopeStatus).toBe("accepted");
  });
});

describe("hostile arguments", () => {
  const REFUSED: [tool: string, args: Json][] = [
    ["evidence_search", { classes: "sign-in" }],
    ["evidence_search", { classes: ["sign-in", "__proto__"] }],
    ["evidence_search", { actor: ["app-backend"] }],
    ["evidence_search", { actor: { $ne: null } }],
    ["evidence_search", { limit: 0 }],
    ["evidence_search", { limit: 1001 }],
    ["evidence_search", { limit: 1.5 }],
    ["evidence_search", { scopes: "account:111122223333" }],
    ["evidence_aggregate", { mode: "__proto__" }],
    ["evidence_aggregate", { mode: "constructor" }],
    ["inventory_search", { type: "iam-users" }],
    ["inventory_search", { type: "__proto__" }],
    ["list_findings", { minSeverity: 8 }],
    ["list_findings", { minSeverity: "Unknown" }],
  ];

  it.each(REFUSED)("are refused without a path or a stack trace: %s %j", async (tool, args) => {
    const { isError, text } = await ask(sample, tool, args);
    expect(isError).toBe(true);
    expect(text).not.toContain(process.cwd());
    expect(text).not.toMatch(/\n\s+at /);
  });

  it.each([".*", "' OR 1=1 --", "../../../../etc/passwd", "$(id)", "x".repeat(100_000)])("are only compared as text: %.30s", async (hostile) => {
    for (const filter of ["actor", "operation", "service", "region", "sourceIP", "contains"]) {
      expect((await answer(sample, "evidence_search", { [filter]: hostile })).count, filter).toBe(0);
    }
    expect((await answer(sample, "inventory_search", { type: "user", selector: hostile })).count).toBe(0);
  });
});
