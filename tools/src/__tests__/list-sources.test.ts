/**
 * The answer of `list_sources`. An MCP client asks.
 *
 * Verifies:
 * 20261227-list-sources/AC-1, 20261227-list-sources/AC-2, 20261227-list-sources/AC-3, 20261227-list-sources/AC-4
 * 20261227-list-sources/AC-5, 20261227-list-sources/AC-6, 20261227-list-sources/AC-7, 20261227-list-sources/AC-8
 * 20261227-list-sources/AC-9, 20261227-list-sources/AC-10, 20261227-list-sources/AC-11, 20261227-list-sources/AC-12
 * 20261227-list-sources/AC-13, 20261227-list-sources/AC-14, 20261227-list-sources/AC-15, 20261227-list-sources/AC-16
 */

import { afterAll, describe, expect, it } from "vitest";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { readScopePolicy, type ScopePolicy } from "../scope-policy.js";
import { registerTools } from "../tools.js";
import { NOT_KNOWN, SCOPED_SOURCES, type EventsDescribed, type EvidenceBackend, type ScopedSource, type SourceDescription } from "../types.js";
import type { Json } from "./aws-convert.js";
import { backendFor, event, finding, flow, lines, query, request, writeEvidence } from "./scope-evidence.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-list-sources/AC-${n}`).join(", ");
const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

const folders: string[] = [];
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));
const folderWith = (files: Record<string, string>): string => {
  const folder = writeEvidence(files);
  folders.push(folder);
  return folder;
};

async function withClient<T>(backend: EvidenceBackend, policy: ScopePolicy | undefined, use: (client: Client) => Promise<T>): Promise<T> {
  const server = new McpServer({ name: "list-sources", version: "1.0.0" });
  registerTools(server, backend, policy);
  const client = new Client({ name: "list-sources", version: "1.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  await client.connect(clientSide);
  try {
    return await use(client);
  } finally {
    await client.close();
  }
}
const call = (backend: EvidenceBackend, name: string, args: Json = {}, policy?: ScopePolicy): Promise<Json> =>
  withClient(backend, policy, async (client) => {
    const result = await client.callTool({ name, arguments: args });
    const [{ text }] = result.content as { text: string }[];
    if (result.isError) throw new Error(text);
    return JSON.parse(text);
  });
const list = (backend: EvidenceBackend, policy?: ScopePolicy) => call(backend, "list_sources", {}, policy);
const entryOf = (answer: Json, source: ScopedSource): Json => answer.sources.find((entry: Json) => entry.source === source);
const entryIn = async (files: Record<string, string>, source: ScopedSource) => entryOf(await list(new LocalBundleBackend(folderWith(files))), source);

/** A backend without evidence, which describes each source as given. */
function standIn(describeSource: (source: ScopedSource) => Promise<SourceDescription>, more: Partial<EvidenceBackend> = {}): EvidenceBackend {
  const none = async () => [];
  const noneFound = async () => ({ matched: 0, records: [] });
  return {
    name: "stand-in", scopes: none, fingerprint: async () => "", describeSource, getOriginal: async () => undefined, selectClasses: () => ({ sources: [], notSearched: [] }), sourcesOf: () => [],
    searchEvents: noneFound, aggregateEvents: none, listFindings: async () => ({ total: 0, unknownSeverityLeftOut: 0, matched: 0, findings: [] }), queryState: none,
    searchDnsQueries: noneFound, searchFlowLogs: noneFound, searchS3AccessLogs: noneFound, ...more,
  };
}
const NOT_COUNTED = ["events", "records", "timeRange", "notParsed", "unknownKind", "noUsableTime", "missingFields", "types", "missingTypes", "scopes"];
const expectNoNumber = (entry: Json) => {
  for (const field of NOT_COUNTED) expect(entry).not.toHaveProperty(field);
};

// --- The table of the requirements ------------------------------------------------------------

const account = (id: string) => ({ type: "account", id });
/** The sources that the bundles below hold. */
type Held = "cloudTrail" | "findings" | "dns" | "flowLogs" | "s3Access" | "accountState";
const TABLE: Record<string, { known: Json; sources: [ScopedSource, number, string | null, string | null, "known" | "unknown"][] }> = {
  "sample-incident": {
    known: account("111122223333"),
    sources: [
      ["cloudTrail", 114, "2026-08-28T15:13:33", "2026-08-28T16:19:36", "known"],
      ["findings", 16, "2026-08-28T16:12:30", "2026-08-28T17:55:30", "known"],
      ["dns", 129, "2026-08-28T16:00:09", "2026-08-28T16:29:35", "unknown"],
      ["flowLogs", 193, "2026-08-28T15:45:23", "2026-08-28T16:16:30", "known"],
      ["s3Access", 167, "2026-08-28T15:08:39", "2026-08-28T15:30:14", "unknown"],
      ["accountState", 10, null, null, "unknown"],
    ],
  },
  "demo-incident": {
    known: account("444455556666"),
    sources: [
      ["cloudTrail", 545, "2026-11-16T00:00:03", "2026-11-17T23:48:21", "known"],
      ["findings", 3, "2026-11-17T21:05:00", "2026-11-17T21:47:48", "known"],
      ["dns", 312, "2026-11-16T00:00:03", "2026-11-17T23:56:02", "known"],
      ["flowLogs", 288, "2026-11-16T00:00:03", "2026-11-17T23:55:56", "known"],
      ["s3Access", 373, "2026-11-16T00:00:03", "2026-11-17T23:48:21", "unknown"],
      ["accountState", 15, null, null, "unknown"],
    ],
  },
};

describe.each(Object.keys(TABLE))("the list for %s", (bundle) => {
  const backend = new LocalBundleBackend(at(`../../../evidence/${bundle}`));

  it(`is the table of the requirements (${ac(1, 2, 4, 5, 6)})`, async () => {
    const { sources } = await list(backend);
    expect(sources.map(({ source }: Json) => source)).toEqual([...SCOPED_SOURCES]);
    for (const [i, [source, count, from, to, scope]] of TABLE[bundle].sources.entries()) {
      const { timeRange, missingFields, scopes, ...entry } = sources[i];
      expect(entry, source).toMatchObject({ source, state: "available", unknownKind: 0, [from ? "events" : "records"]: count });
      expect(entry).not.toHaveProperty("absentFiles");
      const { found } = scopes;
      expect(found.reduce((sum: number, { records }: Json) => sum + records, 0), source).toBe(count);
      expect(found.map((entry: Json) => entry.scope), source).toEqual([scope === "known" ? TABLE[bundle].known : "unknown"]);
      if (!from) continue;
      expect(entry).toMatchObject({ notParsed: 0, noUsableTime: 0 });
      expect([timeRange.from.slice(0, 19), timeRange.to.slice(0, 19)], source).toEqual([from, to]);
      expect(timeRange.to).toMatch(/Z$/);
      expect(missingFields, source).toEqual(
        bundle === "sample-incident" && source === "s3Access"
          ? [
              { field: "sourceIP", notProvided: 135, notReadable: 0 },
              { field: "actor", notProvided: 17, notReadable: 0 },
              { field: "userAgent", notProvided: 135, notReadable: 0 },
            ]
          : "none",
      );
    }
  });

  it(`has the scopes and the statuses of the other tools (${ac(3)})`, async () => {
    const asked: Record<Held, [string, Json]> = {
      cloudTrail: ["evidence_search", { classes: ["api-activity"], limit: 1 }], findings: ["list_findings", {}], dns: ["dns_search", { limit: 1 }],
      flowLogs: ["network_search", { limit: 1 }], s3Access: ["data_access_search", { limit: 1 }], accountState: ["inventory_search", { type: "user" }],
    };
    for (const policy of [undefined, readScopePolicy("account:111122223333", "s3Access,accountState"), readScopePolicy("tenant:example-org")]) {
      const answer = await list(backend, policy);
      for (const source of SCOPED_SOURCES) if (!(source in asked)) expect(entryOf(answer, source)).toEqual({ source, state: "absent" });
      for (const source of Object.keys(asked) as Held[]) {
        const { found, ...declared } = (await call(backend, ...asked[source], policy)).scopes;
        expect(entryOf(answer, source).scopes.found.map((entry: Json) => ({ source, ...entry })), source).toEqual(found);
        expect(answer.scopes).toEqual(declared);
      }
      expect(Object.keys(answer.scopes)).toEqual([policy ? "declared" : "note"]);
    }
  });
});

// --- States ---------------------------------------------------------------------------------------

const MGMT = "cloudtrail-mgmt.jsonl";
const DATA = "cloudtrail-data.jsonl";
const SOURCES: [source: ScopedSource, file: string, empty: string, one: string, absentFiles: string[]][] = [
  ["cloudTrail", MGMT, "", lines(event("1")), [MGMT, DATA]],
  ["findings", "findings.json", "[]", JSON.stringify([finding()]), ["findings.json"]],
  ["dns", "dns-queries.jsonl", "\n", lines(query()), ["dns-queries.jsonl"]],
  ["flowLogs", "flow-logs.jsonl", "", lines(flow()), ["flow-logs.jsonl"]],
  ["s3Access", "s3-access.jsonl", "", lines(request()), ["s3-access.jsonl"]],
  ["accountState", "account-state.json", '{"iam-users":[]}', '{"iam-users":[{"id":"a"}]}', ["account-state.json"]],
];

describe.each(SOURCES)("the state of %s", (source, file, empty, one, absentFiles) => {
  const count = source === "accountState" ? "records" : "events";

  it(`is absent without its files, and has no number (${ac(8, 9)})`, async () => {
    const entry = await entryIn({}, source);
    expect(entry).toEqual({ source, state: "absent", absentFiles });
  });

  it(`is empty when its files hold no record (${ac(8, 10)})`, async () => {
    const entry = await entryIn({ [file]: empty }, source);
    expect(entry).toMatchObject({ source, state: "empty", [count]: 0, unknownKind: 0, scopes: { found: [] } });
    if (count === "events") expect(entry).toMatchObject({ timeRange: "no events", notParsed: 0, noUsableTime: 0, missingFields: "no events" });
  });

  it(`is failed when its file cannot be loaded, and the others are still there (${ac(8, 11)})`, async () => {
    const others = Object.fromEntries(SOURCES.filter(([other]) => other !== source).map(([, name, , content]) => [name, content]));
    const folder = folderWith(others);
    mkdirSync(join(folder, file));
    const answer = await list(new LocalBundleBackend(folder));
    const entry = entryOf(answer, source);
    expect(entry).toMatchObject({ source, state: "failed", reason: `${file} could not be opened or read (EISDIR).` });
    expectNoNumber(entry);
    const stateOf = (name: ScopedSource) => (name === source ? "failed" : SOURCES.some(([held]) => held === name) ? "available" : "absent");
    expect(answer.sources.map((e: Json) => [e.source, e.state])).toEqual(SCOPED_SOURCES.map((name) => [name, stateOf(name)]));
    expect(JSON.stringify(answer.sources)).not.toContain(folder);
  });

  it(`is available with one record (${ac(8)})`, async () => {
    expect(await entryIn({ [file]: one }, source)).toMatchObject({ source, state: "available", [count]: 1 });
  });
});

describe("a source that is not simply there", () => {
  it(`is available, with zero events, when no record can be used (${ac(5, 10)})`, async () => {
    expect(await entryIn({ "dns-queries.jsonl": "{broken\n[]" }, "dns")).toEqual({
      source: "dns", state: "available", events: 0, timeRange: "no events", notParsed: 2, unknownKind: 0, noUsableTime: 0, missingFields: "no events", scopes: { found: [] },
    });
    const odd = backendFor(folderWith({ "dns-queries.jsonl": lines({ odd: true }) }), "dns");
    expect(entryOf(await list(odd), "dns")).toMatchObject({ state: "available", events: 0, unknownKind: 1 });
    expect(await entryIn({ "account-state.json": '{"other":[{}]}' }, "accountState")).toMatchObject({ state: "available", records: 0, unknownKind: 1, types: "none" });
  });

  it(`names the absent file beside what the other one holds (${ac(12)})`, async () => {
    expect(await entryIn({ [MGMT]: lines(event("1")) }, "cloudTrail")).toMatchObject({ state: "available", events: 1, absentFiles: [DATA] });
    expect(await entryIn({ [DATA]: "" }, "cloudTrail")).toMatchObject({ state: "empty", events: 0, absentFiles: [MGMT] });
  });

  it(`says so when no event has a usable time (${ac(4)})`, async () => {
    expect(await entryIn({ "dns-queries.jsonl": lines(query({ query_timestamp: "never" })) }, "dns")).toMatchObject({
      state: "available", events: 1, timeRange: "no usable time", noUsableTime: 1, missingFields: expect.arrayContaining([{ field: "eventTime", notProvided: 0, notReadable: 1 }]),
    });
  });

  it(`names the types that the snapshot does not have (${ac(7)})`, async () => {
    expect(await entryIn({ "account-state.json": '{"iam-users":[{}],"iam-roles":[]}' }, "accountState")).toMatchObject({
      timeRange: "does not apply", types: [{ type: "user", records: 1 }, { type: "role", records: 0 }], missingTypes: ["credential", "host", "data-store"],
    });
    const all = { "iam-users": [], "iam-access-keys": [], "iam-roles": [], "ec2-instances": [], "s3-buckets": [{}] };
    const entry = await entryIn({ "account-state.json": JSON.stringify(all) }, "accountState");
    expect(entry.missingTypes).toBe("none");
    expect(entry).not.toHaveProperty("missingFields");
  });
});

describe("a backend that cannot say everything", () => {
  const UNKNOWN: EventsDescribed = { kind: "events", events: NOT_KNOWN, timeRange: NOT_KNOWN, unusable: NOT_KNOWN, missingFields: NOT_KNOWN };

  it(`says that nothing is known, and never zero or empty (${ac(13)})`, async () => {
    const { sources } = await list(
      standIn(async (source) => ({
        state: "read", scopes: NOT_KNOWN,
        content: source === "accountState" ? { kind: "snapshot", records: NOT_KNOWN, types: NOT_KNOWN, unknownKind: NOT_KNOWN } : UNKNOWN,
      })),
    );
    for (const { source, state, ...entry } of sources) {
      expect(state, source).toBe("available");
      const words = Object.values(entry);
      if (source === "accountState") words.splice(words.indexOf("does not apply"), 1);
      expect(words.length, source).toBeGreaterThanOrEqual(5);
      expect(new Set(words), source).toEqual(new Set([NOT_KNOWN]));
    }
  });

  it(`is not reported as empty while one number is not known (${ac(13)})`, async () => {
    const zero = { notParsed: 0, unknownKind: 0, noUsableTime: 0 };
    const contents: EventsDescribed[] = [
      { ...UNKNOWN, unusable: zero, timeRange: null, missingFields: [] },
      { ...UNKNOWN, events: 0 },
    ];
    for (const content of contents) {
      const { sources } = await list(standIn(async () => ({ state: "read", scopes: [], content })));
      for (const { state } of sources) expect(state).toBe("available");
    }
    const { sources } = await list(standIn(async () => ({ state: "read", scopes: [], content: { kind: "snapshot", records: 0, types: [], unknownKind: NOT_KNOWN } })));
    expect(entryOf({ sources }, "accountState").state).toBe("available");
  });

  it(`has an absent source when it does not provide it, and is not asked about it (${ac(14)})`, async () => {
    const asked: string[] = [];
    const backend = standIn(
      async (source) => {
        asked.push(source);
        return source === "findings" ? { state: "absent" } : { state: "read", scopes: [], content: UNKNOWN };
      },
      { searchDnsQueries: undefined, searchFlowLogs: undefined, searchS3AccessLogs: undefined },
    );
    const answer = await list(backend);
    const notProvided: ScopedSource[] = ["dns", "flowLogs", "s3Access"];
    for (const source of [...notProvided, "findings"] as const) expect(entryOf(answer, source)).toEqual({ source, state: "absent" });
    expect(asked).toEqual(SCOPED_SOURCES.filter((source) => !notProvided.includes(source)));
    for (const tool of ["dns_search", "network_search", "data_access_search"]) expect((await call(backend, tool)).available).toBe(false);
  });
});

// --- Scopes -----------------------------------------------------------------------------------------

describe("the scopes of an entry", () => {
  it(`are at most ten, keep every status, and say how many are left out (${ac(3)})`, async () => {
    const many = Array.from({ length: 30 }, (_, i) => Array.from({ length: i + 2 }, () => event(String(1000 + i)))).flat();
    const folder = folderWith({ [MGMT]: lines(...many, event("111122223333"), event(undefined)), "s3-access.jsonl": lines(request()) });
    const answer = await list(new LocalBundleBackend(folder), readScopePolicy("account:111122223333"));
    const { found, leftOut } = entryOf(answer, "cloudTrail").scopes;
    expect(found).toHaveLength(10);
    expect(leftOut).toBe(22);
    expect(new Set(found.map((entry: Json) => entry.scopeStatus))).toEqual(new Set(["outOfScope", "blocked", "inScope"]));
    // The list of one source takes no place from that of another.
    expect(entryOf(answer, "s3Access").scopes).toEqual({ found: [{ scope: "unknown", scopeStatus: "blocked", records: 1 }] });
  });

  it(`have the length of an ID that is too long (${ac(3)})`, async () => {
    const entry = await entryIn({ [MGMT]: lines(event("9".repeat(300))) }, "cloudTrail");
    expect(entry.scopes).toEqual({
      found: [{ scope: account("[not listed: an ID of 300 characters]"), scopeStatus: "notCompared", records: 1, idLength: 300 }], leftOut: 1,
    });
  });
});

// --- The tool ------------------------------------------------------------------------------------------

describe("the tool", () => {
  const backend = standIn(async () => ({ state: "absent" }));

  it(`is read-only, and takes no argument (${ac(15)})`, async () => {
    await withClient(backend, undefined, async (client) => {
      const { annotations, inputSchema } = (await client.listTools()).tools.find(({ name }) => name === "list_sources")!;
      expect(annotations).toEqual({ readOnlyHint: true, destructiveHint: false, idempotentHint: true });
      expect(inputSchema).toMatchObject({ properties: {}, additionalProperties: false });
      expect((await client.callTool({ name: "list_sources" })).isError).toBeFalsy();
      const refused = await client.callTool({ name: "list_sources", arguments: { source: "dns" } });
      expect(refused.isError).toBe(true);
      expect(JSON.stringify(refused.content)).toContain("source");
    });
  });

  it(`says what each state means, and what the list does not prove (${ac(16)})`, async () => {
    const description = await withClient(backend, undefined, async (client) => (await client.listTools()).tools.find(({ name }) => name === "list_sources")!.description!);
    for (const part of [
      "`empty` (the files are there and hold no record)", "`absent` (the evidence does not have this source)", "`failed` (it is there and could not be loaded",
      "An absent, empty or failed source and a missing field are gaps, never proof that nothing happened.",
      "It does not prove that the source is complete between them.", "`not known` means that the source cannot say, and is not zero.",
      "This tool does not judge whether the evidence is enough: the analyst decides that.",
    ]) expect(description).toContain(part);
  });
});
