/** What every tool says about where its evidence comes from. An MCP client asks. */

import { afterAll, describe, expect, it } from "vitest";
import { rmSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { readScopePolicy, type ScopePolicy } from "../scope-policy.js";
import { registerTools } from "../tools.js";
import type { EvidenceBackend } from "../types.js";
import type { Json } from "./aws-convert.js";
import { CALLS } from "./classes.js";
import { backendFor, event, finding, flow, lines, query, request, writeEvidence } from "./scope-evidence.js";

const folders: string[] = [];
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));
const folderWith = (files: Record<string, string>): string => {
  const folder = writeEvidence(files);
  folders.push(folder);
  return folder;
};

async function withClient<T>(backend: EvidenceBackend, policy: ScopePolicy | undefined, use: (client: Client) => Promise<T>): Promise<T> {
  const server = new McpServer({ name: "scopes", version: "1.0.0" });
  registerTools(server, backend, policy);
  const client = new Client({ name: "scopes", version: "1.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  await client.connect(clientSide);
  try {
    return await use(client);
  } finally {
    await client.close();
  }
}

const ask = (backend: EvidenceBackend, policy: ScopePolicy | undefined, name: string, args: Json = {}): Promise<Json> =>
  withClient(backend, policy, async (client) => {
    const result = await client.callTool({ name, arguments: args });
    const [{ text }] = result.content as { text: string }[];
    if (result.isError) throw new Error(text);
    return JSON.parse(text);
  });

const A = "111122223333";
const B = "999988887777";
const account = (id: string) => ({ type: "account", id });
const TENANT = { type: "tenant", id: "example-org" };

/** One record from the tenant, one from the account, one from a third scope and one from none, in each log. */
const mixed = {
  "cloudtrail-mgmt.jsonl": lines(event(A, { scope: ["tenant", "example-org"] }), event(A), event(B), event(undefined)),
  "dns-queries.jsonl": lines(query({ scope: ["tenant", "example-org"] }), query({ account_id: A }), query({ account_id: B }), query()),
  "flow-logs.jsonl": lines(flow({ scope: ["tenant", "example-org"] }), flow({ "account-id": A }), flow({ "account-id": B }), flow()),
  "s3-access.jsonl": lines(request({ scope: ["tenant", "example-org"] }), request({ scope: ["account", A] }), request({ scope: ["account", B] }), request()),
  "findings.json": JSON.stringify([finding({ scope: ["tenant", "example-org"] }), finding({ AccountId: A }), finding({ AccountId: B }), finding()]),
  "account-state.json": JSON.stringify({ "iam-users": [{ id: "a" }], "iam-roles": [{ id: "b" }, { id: "c" }] }),
};
const SCOPES = "tenant:Example-Org,account:111122223333";

const SEARCHES = [
  ["evidence_search", "events", "cloudTrail"],
  ["list_findings", "findings", "findings"],
  ["dns_search", "records", "dns"],
  ["network_search", "records", "flowLogs"],
  ["data_access_search", "records", "s3Access"],
] as const;

describe.each(SEARCHES)("the answer of %s", (tool, list, source) => {
  const backend = () => backendFor(folderWith(mixed), source);
  /** This tool reads several sources, so it is asked for the classes of one. */
  const only = tool === "evidence_search" ? { classes: CALLS } : {};

  it("compares a tenant, an account, a third scope and none (20261227-typed-scopes/AC-2, 20261227-typed-scopes/AC-7, 20261227-typed-scopes/AC-22)", async () => {
    const answer = await ask(backend(), readScopePolicy(SCOPES), tool, only);
    expect(answer[list].map((r: Json) => [r.scope, r.scopeStatus])).toEqual([
      [TENANT, "inScope"], [account(A), "inScope"], [account(B), "outOfScope"], ["unknown", "blocked"],
    ]);
    expect(answer.count).toBe(4);
    expect(answer.scopes).toEqual({
      declared: "tenant:Example-Org, account:111122223333",
      found: [
        { source, scope: account(B), scopeStatus: "outOfScope", records: 1 },
        { source, scope: "unknown", scopeStatus: "blocked", records: 1 },
        { source, scope: TENANT, scopeStatus: "inScope", records: 1 },
        { source, scope: account(A), scopeStatus: "inScope", records: 1 },
      ],
    });
    expect(answer).not.toHaveProperty("account");
  });

  it("says that nothing was compared when no scopes are declared (20261227-typed-scopes/AC-9)", async () => {
    // Without a policy, the answer is the strict one.
    for (const policy of [undefined, readScopePolicy()]) {
      const answer = await ask(backend(), policy, tool, only);
      expect(answer[list].map((r: Json) => r.scopeStatus)).toEqual(["notCompared", "notCompared", "notCompared", "blocked"]);
      expect(answer.scopes).not.toHaveProperty("declared");
      expect(answer.scopes.note).toContain("nothing was compared");
      expect(JSON.stringify(answer)).not.toContain('"inScope"');
    }
  });

  it("accepts unknown scope for this source only (20261227-typed-scopes/AC-12)", async () => {
    const statuses = async (accepted: string) =>
      (await ask(backend(), readScopePolicy(SCOPES, accepted), tool, only))[list].map((r: Json) => r.scopeStatus);
    expect(await statuses(source)).toEqual(["inScope", "inScope", "outOfScope", "accepted"]);
    expect(await statuses(source === "dns" ? "s3Access" : "dns")).toEqual(["inScope", "inScope", "outOfScope", "blocked"]);
  });

  it("lists every scope of the source, whatever the filters and the limit (20261227-typed-scopes/AC-3)", async () => {
    const all = (await ask(backend(), undefined, tool, only)).scopes;
    for (const args of [{ limit: 1 }, { contains: "no such text" }]) {
      const answer = await ask(backend(), undefined, tool, { ...only, ...args });
      expect(answer.count).toBeLessThan(4);
      expect(answer.scopes).toEqual(all);
    }
  });

  it("gives each original record the scope of its event (20261227-typed-scopes/AC-2)", async () => {
    const [from, policy] = [backend(), readScopePolicy(SCOPES)];
    const answer = await ask(from, policy, tool, only);
    for (const { original, scope, scopeStatus } of answer[list]) {
      const record = await ask(from, policy, "get_original", { id: original.id });
      expect(record).toMatchObject({ found: true, scope, scopeStatus, scopes: answer.scopes });
    }
  });
});

describe("the other answers", () => {
  it("of inventory_search count all five types, and are never taken from CloudTrail (20261227-typed-scopes/AC-3, 20261227-typed-scopes/AC-4)", async () => {
    const backend = backendFor(folderWith({ ...mixed, "cloudtrail-mgmt.jsonl": lines(event(A)) }));
    const answer = await ask(backend, readScopePolicy(SCOPES), "inventory_search", { type: "user" });
    expect(answer.records).toEqual([{ scope: "unknown", scopeStatus: "blocked", type: "user", kind: "iam-users", id: "a", region: null, attributes: { id: "a" } }]);
    expect(answer.scopes.found).toEqual([{ source: "accountState", scope: "unknown", scopeStatus: "blocked", records: 3 }]);
    const accepted = await ask(backend, readScopePolicy(SCOPES, "accountState"), "inventory_search", { type: "user" });
    expect(accepted.records[0].scopeStatus).toBe("accepted");
  });

  it("of get_original list all five sources when no record has the ID (20261227-typed-scopes/AC-3)", async () => {
    const { scopes, found } = await ask(backendFor(folderWith(mixed)), readScopePolicy(SCOPES), "get_original", { id: "x" });
    expect(found).toBe(false);
    expect([...new Set(scopes.found.map((f: Json) => f.source))].sort()).toEqual(["cloudTrail", "dns", "findings", "flowLogs", "s3Access"]);
  });

  it("list no scope when the source is missing", async () => {
    const backend = backendFor(folderWith({}));
    for (const [tool] of SEARCHES) expect((await ask(backend, undefined, tool)).scopes.found, tool).toEqual([]);
  });

  it("keep an account called `unknown` apart from an unknown scope (20261227-typed-scopes/AC-5)", async () => {
    const backend = backendFor(folderWith({ "cloudtrail-mgmt.jsonl": lines(event("unknown"), event(undefined)) }));
    const { events } = await ask(backend, readScopePolicy(SCOPES, "cloudTrail"), "evidence_search");
    expect(events.map((e: Json) => [e.scope, e.scopeStatus])).toEqual([[account("unknown"), "outOfScope"], ["unknown", "accepted"]]);
  });

  it("of catalog_lookup hold no scope, because it returns no evidence", async () => {
    expect(await ask(backendFor(folderWith(mixed)), undefined, "catalog_lookup", { event: "iam:CreateUser" })).not.toHaveProperty("scopes");
  });
});

describe("the groups of evidence_aggregate (20261227-typed-scopes/AC-10)", () => {
  const records = [
    event(A), event(B), event(B), event(undefined), event(A, { eventName: "ListRoles" }), event(undefined, { eventName: "ListKeys" }),
    event(B, { eventName: "ListKeys", readOnly: false }),
  ];
  const groups = async (policy: ScopePolicy | undefined, args: Json = {}) =>
    (await ask(backendFor(folderWith({ "cloudtrail-mgmt.jsonl": lines(...records) })), policy, "evidence_aggregate", { mode: "operation", ...args })).buckets;

  it("count their events that are out of scope or blocked, and drop none", async () => {
    expect(await groups(readScopePolicy(SCOPES))).toEqual([
      { key: "ListUsers", count: 4, outOfScope: 2, blocked: 1 },
      { key: "ListKeys", count: 2, outOfScope: 1, blocked: 1 },
      { key: "ListRoles", count: 1 },
    ]);
  });

  it("count only the events that the filters find", async () => {
    expect(await groups(readScopePolicy(SCOPES), { mutatingOnly: true })).toEqual([{ key: "ListKeys", count: 1, outOfScope: 1 }]);
  });

  it("have no such count for accepted events, or for events that nothing was compared with", async () => {
    expect(await groups(readScopePolicy(SCOPES, "cloudTrail"))).toEqual([
      { key: "ListUsers", count: 4, outOfScope: 2 }, { key: "ListKeys", count: 2, outOfScope: 1 }, { key: "ListRoles", count: 1 },
    ]);
    expect(await groups(undefined)).toEqual([
      { key: "ListUsers", count: 4, blocked: 1 }, { key: "ListKeys", count: 2, blocked: 1 }, { key: "ListRoles", count: 1 },
    ]);
  });
});

describe("groups that can mix scopes (20261227-typed-scopes/AC-10, code-review F4)", () => {
  const noteFor = async (policy: ScopePolicy | undefined, ...records: Json[]) =>
    (await ask(backendFor(folderWith({ "cloudtrail-mgmt.jsonl": lines(...records) })), policy, "evidence_aggregate", { mode: "operation", operation: "None" })).note;

  it("say so when several scopes are known and none are declared, whatever the filters", async () => {
    expect(await noteFor(undefined, event(A), event(B))).toContain("a group does not say which of them");
  });

  it("say nothing when the groups count such events, or when there is one known scope", async () => {
    expect(await noteFor(readScopePolicy(SCOPES), event(A), event(B))).toBeUndefined();
    expect(await noteFor(undefined, event(A), event(undefined))).toBeUndefined();
  });
});

describe("a long list of scopes (20261227-typed-scopes/AC-3)", () => {
  // 30 accounts that are not declared, each larger than the declared one and the unknown one.
  const many = lines(
    ...Array.from({ length: 30 }, (_, i) => Array.from({ length: i + 2 }, () => event(String(1000 + i)))).flat(),
    event(A),
    event(undefined),
  );

  it("has 20 entries, says how many are left out, and keeps every status", async () => {
    const { scopes } = await ask(backendFor(folderWith({ "cloudtrail-mgmt.jsonl": many })), readScopePolicy(SCOPES), "evidence_search", { limit: 1 });
    expect(scopes.found).toHaveLength(20);
    expect(scopes.leftOut).toBe(12);
    expect(scopes.found.map((f: Json) => f.records)).toEqual([...Array.from({ length: 18 }, (_, i) => 31 - i), 1, 1]);
    expect(scopes.found.slice(-2).map((f: Json) => f.scopeStatus)).toEqual(["blocked", "inScope"]);
  });

  it("keeps every status of every source", async () => {
    const all = {
      "cloudtrail-mgmt.jsonl": many,
      "dns-queries.jsonl": mixed["dns-queries.jsonl"], "flow-logs.jsonl": mixed["flow-logs.jsonl"], "findings.json": mixed["findings.json"],
      "s3-access.jsonl": lines(request()),
    };
    const { scopes } = await ask(backendFor(folderWith(all)), readScopePolicy(SCOPES), "get_original", { id: "x" });
    const kinds = new Set(scopes.found.map((f: Json) => `${f.source} ${f.scopeStatus}`));
    expect(kinds.size).toBe(4 * 3 + 1);
    expect(scopes.leftOut).toBeGreaterThan(0);
  });
});

describe("a very long ID in the list of scopes (20261227-typed-scopes/AC-3, 20261227-typed-scopes/AC-24)", () => {
  // Planted in one record, it would be in every answer of its source, also when the filters leave the record out.
  const listed = async (id: string) => {
    const folder = folderWith({ "cloudtrail-mgmt.jsonl": lines(event(A), event(id, { eventName: "ListRoles" })) });
    return ask(backendFor(folder), readScopePolicy(SCOPES), "evidence_search", { operation: "ListUsers" });
  };

  it("is replaced by its length, and keeps its status", async () => {
    const answer = await listed("9".repeat(100_000));
    expect(answer.scopes.found).toContainEqual({
      source: "cloudTrail", scope: account("[not listed: an ID of 100000 characters]"), scopeStatus: "outOfScope", records: 1, idLength: 100_000,
    });
    // AC-3: a scope that is not listed is counted as left out (code-review F19).
    expect(answer.scopes.leftOut).toBe(1);
    expect(JSON.stringify(answer).length).toBeLessThan(5_000);
  });

  it("cannot be imitated by a log (code-review F3)", async () => {
    const id = "[not listed: an ID of 300 characters]";
    const entry = (await listed(id)).scopes.found.find((f: Json) => f.scope.id === id);
    expect(entry).not.toHaveProperty("idLength");
  });

  it("cannot make the list long together with others, or displace a short one (code-review F3)", async () => {
    // Each control character takes six in the answer.
    for (const long of ["9".repeat(253), "\u0001".repeat(253)]) {
      const planted = Array.from({ length: 19 }, (_, i) => [1, 2].map(() => event(`${long}${100 + i}`))).flat();
      const backend = backendFor(folderWith({ "cloudtrail-mgmt.jsonl": lines(event(A), event(B), ...planted) }));
      const { scopes } = await ask(backend, readScopePolicy("account:1"), "evidence_search", { limit: 1 });
      expect(scopes.found).toHaveLength(20);
      expect(scopes.found.filter((f: Json) => f.idLength === undefined).map((f: Json) => f.scope.id)).toContain(A);
      expect(scopes.found.filter((f: Json) => f.idLength === 256).length).toBeGreaterThan(15);
      expect(JSON.stringify(scopes.found.map((f: Json) => f.scope.id)).length).toBeLessThan(2_000);
      expect(scopes.leftOut).toBe(21 - scopes.found.filter((f: Json) => f.idLength === undefined).length);
      expect(scopes.found.every((f: Json) => f.scopeStatus === "outOfScope")).toBe(true);
    }
  });

  it("is listed in full up to 256 characters", async () => {
    const id = "9".repeat(256);
    expect((await listed(id)).scopes.found.map((f: Json) => f.scope.id)).toContain(id);
  });
});

describe("the parameters of the tools (20261227-typed-scopes/AC-13)", () => {
  it("cannot declare a scope or accept evidence", async () => {
    const { tools } = await withClient(backendFor(folderWith({})), undefined, (client) => client.listTools());
    const events = ["actor", "classes", "contains", "cursor", "errorsOnly", "limit", "mutatingOnly", "operation", "region", "service", "since", "sourceIP", "until"];
    const logs = ["contains", "cursor", "limit", "since", "sourceIP", "until"];
    // Look at a new parameter before adding it here: text planted in a log can make the agent use it.
    // `cursor` only moves the start of a cut result. It holds a digest of the evidence, so a log cannot contain a valid one.
    expect(Object.fromEntries(tools.map(({ name, inputSchema }) => [name, Object.keys(inputSchema.properties ?? {}).sort()]))).toEqual({
      list_sources: [],
      evidence_search: events,
      evidence_aggregate: [...events.filter((name) => name !== "cursor"), "mode"].sort(),
      list_findings: ["contains", "cursor", "limit", "minSeverity", "region", "resourceType", "type"],
      get_original: ["id"],
      inventory_search: ["region", "selector", "type"],
      catalog_lookup: ["event", "tacticId", "techniqueId"],
      dns_search: logs,
      network_search: ["action", ...logs],
      data_access_search: [...logs, "errorsOnly"].sort(),
    });
  });
});
