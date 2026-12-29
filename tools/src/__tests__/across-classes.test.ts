/** One search, and one grouping, over the events of every class. */

import { afterAll, describe, expect, it } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { connect } from "../../../evaluation/reference-results.js";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { EVENT_CLASSES } from "../event-classes.js";
import { readScopePolicy, type ScopePolicy } from "../scope-policy.js";
import { registerTools } from "../tools.js";
import type { Json } from "./aws-convert.js";
import { CALLS } from "./classes.js";
import { recordsOf } from "./originals.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-neutral-tools/AC-${n}`).join(", ");
const evidence = (bundle: string) => fileURLToPath(new URL(`../../../evidence/${bundle}`, import.meta.url));
const SAMPLE = evidence("sample-incident");
const DEMO = evidence("demo-incident");
const NETWORK = ["dns-lookup", "network-connection"];

const folders: string[] = [];
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));

type Logs = Partial<Record<"cloudtrail-mgmt" | "cloudtrail-data" | "dns-queries" | "flow-logs" | "s3-access", Json[]>>;

function folderWith(logs: Logs): string {
  const folder = mkdtempSync(join(tmpdir(), "across-classes-"));
  folders.push(folder);
  for (const [name, records] of Object.entries(logs)) {
    writeFileSync(join(folder, `${name}.jsonl`), records.map((record) => JSON.stringify(record)).join("\n"));
  }
  return folder;
}

async function ask(bundle: string, name: string, args: Json = {}, policy?: ScopePolicy): Promise<Json> {
  const server = new McpServer({ name: "classes", version: "1.0.0" });
  registerTools(server, new LocalBundleBackend(bundle), policy);
  const client = new Client({ name: "classes", version: "1.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  await client.connect(clientSide);
  try {
    const result = await client.callTool({ name, arguments: args });
    const [{ text }] = result.content as { text: string }[];
    return result.isError ? { error: text } : JSON.parse(text);
  } finally {
    await client.close();
  }
}

const search = (bundle: string, args: Json = {}, policy?: ScopePolicy) => ask(bundle, "evidence_search", args, policy);
const group = (bundle: string, args: Json, policy?: ScopePolicy) => ask(bundle, "evidence_aggregate", args, policy);

function countBy(events: Json[], field: string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const event of events) counts[event[field]] = (counts[event[field]] ?? 0) + 1;
  return counts;
}

/** One record of each log, all in one minute. */
const call = (eventTime: string, more: Json = {}): Json => ({
  eventTime, eventSource: "ec2.amazonaws.com", eventName: "RunInstances", awsRegion: "us-east-1", sourceIPAddress: "192.0.2.1",
  userAgent: "cli/1", readOnly: false, recipientAccountId: "111122223333", userIdentity: { type: "IAMUser", arn: "arn:aws:iam::111122223333:user/ana" }, ...more,
});
const access = (time: string, more: Json = {}): Json => ({
  time, bucket: "files", remote_ip: "192.0.2.1", requester: "arn:aws:iam::111122223333:user/ana", operation: "REST.GET.OBJECT",
  key: "a.txt", http_status: "200", error_code: "-", bytes_sent: "10", user_agent: "cli/1", ...more,
});
const lookup = (query_timestamp: string, more: Json = {}): Json => ({
  query_timestamp, query_name: "example.com.", query_type: "A", rcode: "NOERROR", srcaddr: "192.0.2.1", srcids: { instance: "i-1" },
  region: "us-east-1", account_id: "111122223333", ...more,
});
const connection = (start: number, more: Json = {}): Json => ({
  start, end: start + 5, "interface-id": "eni-1", srcaddr: "192.0.2.1", dstaddr: "192.0.2.9", srcport: 1024, dstport: 443, protocol: 6,
  packets: 1, bytes: 60, action: "ACCEPT", "log-status": "OK", "account-id": "111122223333", ...more,
});
/** 2026-08-28T12:00:00Z, in seconds. */
const NOON = Date.parse("2026-08-28T12:00:00Z") / 1000;

// 20261227-neutral-tools/AC-5, 20261227-neutral-tools/AC-6, 20261227-neutral-tools/AC-12
describe("a search without classes", () => {
  it.each([[SAMPLE], [DEMO]])(`finds every record of every log but the findings, in %s (${ac(5, 12)})`, async (bundle) => {
    const { events, searched, notSearched } = await search(bundle, { limit: 1000 });
    const { sources } = (await group(bundle, { mode: "sourceIP" })).buckets.reduce(
      (sum: Json, { count, sources }: Json) => ({ sources: sum.sources + (sources ? Object.values(sources as Record<string, number>).reduce((a, b) => a + b) : count) }),
      { sources: 0 },
    );
    const total = searched.reduce((sum: number, { records }: Json) => sum + records, 0);
    expect(searched.map(({ source }: Json) => source)).toEqual(["cloudTrail", "s3Access", "dns", "flowLogs"]);
    expect(events).toHaveLength(Math.min(total, 1000));
    expect(sources).toBe(total);
    expect(notSearched).toBeUndefined();
    const classes = await Promise.all(EVENT_CLASSES.map(async (name) => (await search(bundle, { classes: [name], limit: 1000 })).count));
    expect(classes.reduce((a, b) => a + b)).toBe(total);
  });

  it(`shows what one person did, in the order it happened (${ac(6)})`, async () => {
    const app = await search(SAMPLE, { actor: "app-backend", limit: 1000 });
    expect(countBy(app.events, "source")).toEqual({ cloudTrail: 7, s3Access: 2 });

    const vendor = await search(DEMO, { actor: "vendor.support", limit: 1000 });
    expect(vendor.count).toBe(116);
    const classes = countBy(vendor.events, "class");
    expect([classes["sign-in"], classes["data-access"]]).toEqual([15, 40]);
    expect(countBy(vendor.events, "source")).toEqual({ cloudTrail: 76, s3Access: 40 });

    for (const { events, notSearched } of [app, vendor]) {
      const times = events.map(({ eventTime }: Json) => Date.parse(eventTime));
      expect(times).toEqual([...times].sort((a, b) => a - b));
      expect(notSearched).toEqual(NETWORK.map((name) => ({ class: name, lacks: ["actor"] })));
    }
    // The logs are mixed, and not one after the other.
    const sources = vendor.events.map(({ source }: Json) => source);
    expect(sources.lastIndexOf("cloudTrail")).toBeGreaterThan(sources.indexOf("s3Access"));
  });
});

// 20261227-neutral-tools/AC-8
describe("classes", () => {
  it.each([["evidence_search"], ["evidence_aggregate"]])(`of %s refuses an unknown one with the list, and an empty list (${ac(7)})`, async (tool) => {
    const mode = tool === "evidence_aggregate" ? { mode: "sourceIP" } : {};
    const { error } = await ask(SAMPLE, tool, { ...mode, classes: ["finding"] });
    for (const name of EVENT_CLASSES) expect(error).toContain(name);
    expect((await ask(SAMPLE, tool, { ...mode, classes: [] })).error).toBeDefined();
  });

  it.each(EVENT_CLASSES.map((name) => [name]))(`limits both tools to %s (${ac(7, 8)})`, async (name) => {
    // The bundles in evidence/ hold no role change.
    const iam = { eventSource: "iam.amazonaws.com" };
    const bundle = folderWith({
      "cloudtrail-mgmt": [
        call("2026-08-28T12:00:00Z", { eventSource: "signin.amazonaws.com", eventName: "ConsoleLogin" }),
        call("2026-08-28T12:00:00Z"),
        call("2026-08-28T12:00:00Z", { ...iam, eventName: "CreateUser" }),
        call("2026-08-28T12:00:00Z", { ...iam, eventName: "CreateRole" }),
      ],
      "s3-access": [access("[28/Aug/2026:12:00:01 +0000]")],
      "dns-queries": [lookup("2026-08-28T12:00:02Z")],
      "flow-logs": [connection(NOON + 3)],
    });
    const { events, searched } = await search(bundle, { classes: [name] });
    expect(events).toHaveLength(1);
    expect(Object.keys(countBy(events, "class"))).toEqual([name]);
    expect(searched).toHaveLength(1);
    expect(Object.keys(countBy(events, "source"))).toEqual([searched[0].source]);
    const { buckets } = await group(bundle, { mode: "sourceIP", classes: [name] });
    expect(buckets.reduce((sum: number, { count }: Json) => sum + count, 0)).toBe(events.length);
  });

  it(`have the shared fields, and the details of the tool for the class (${ac(8)})`, async () => {
    const bundle = folderWith({
      "cloudtrail-mgmt": [call("2026-08-28T12:00:00Z")],
      "s3-access": [access("[28/Aug/2026:12:00:01 +0000]")],
      "dns-queries": [lookup("2026-08-28T12:00:02Z")],
      "flow-logs": [connection(NOON + 3)],
    });
    const { events } = await search(bundle);
    const start = ["scope", "scopeStatus", "class", "source", "original"];
    expect(events.map((event: Json) => Object.keys(event))).toEqual([
      [...start, "eventTime", "service", "operation", "region", "sourceIP", "userAgent", "eventCategory", "readOnly", "errorCode", "actor", "accessKeyId", "recipientAccountId", "notProvided", "notShown"],
      [...start, "eventTime", "operation", "sourceIP", "actor", "bucket", "key", "httpStatus", "errorCode", "bytesSent", "userAgent"],
      [...start, "eventTime", "region", "sourceIP", "queryName", "queryType", "rcode", "srcInstance"],
      [...start, "eventTime", "sourceIP", "end", "interfaceId", "dstAddr", "srcPort", "dstPort", "protocol", "packets", "bytes", "action", "logStatus"],
    ]);
    // Each value is the one that the tool for the class gives, under its own or its shared name.
    const shared: Record<string, string> = { time: "eventTime", queryTimestamp: "eventTime", start: "eventTime", remoteIp: "sourceIP", srcAddr: "sourceIP", requester: "actor" };
    for (const [i, tool] of [[1, "data_access_search"], [2, "dns_search"], [3, "network_search"]] as const) {
      const [record] = (await ask(bundle, tool)).records;
      const renamed = Object.fromEntries(Object.entries(record).map(([name, value]) => [shared[name] ?? name, value]));
      const { class: _class, source: _source, ...event } = events[i];
      expect(event, tool).toEqual(renamed);
    }
  });
});

describe("the order", () => {
  it(`is that of the moment, however a source writes its times, and the same in every call (${ac(9)})`, async () => {
    const bundle = folderWith({
      "cloudtrail-mgmt": [call("2026-08-28T14:00:04+02:00"), call("2026-08-28T12:00:01Z"), call("no time"), call("2026-08-28T12:00:09Z")],
      "s3-access": [access("[28/Aug/2026:12:00:03 +0000]"), access("no time"), access("[28/Aug/2026:12:00:09 +0000]")],
      "dns-queries": [lookup("2026-08-28T12:00:02.500Z"), lookup("2026-08-28T12:00:09Z")],
      "flow-logs": [connection(NOON), connection(NOON + 9)],
    });
    const { events } = await search(bundle);
    expect(events.map(({ source, eventTime }: Json) => `${source} ${eventTime}`)).toEqual([
      "cloudTrail no time",
      "s3Access no time",
      "flowLogs 2026-08-28T12:00:00.000Z",
      "cloudTrail 2026-08-28T12:00:01Z",
      "dns 2026-08-28T12:00:02.500Z",
      expect.stringMatching(/^s3Access 2026-08-28T12:00:03/),
      "cloudTrail 2026-08-28T14:00:04+02:00",
      "cloudTrail 2026-08-28T12:00:09Z",
      expect.stringMatching(/^s3Access 2026-08-28T12:00:09/),
      "dns 2026-08-28T12:00:09Z",
      "flowLogs 2026-08-28T12:00:09.000Z",
    ]);
    const ids = (list: Json[]) => list.map(({ original }) => original.id);
    expect(ids((await search(bundle)).events)).toEqual(ids(events));
    // A limit keeps the first ones.
    expect(ids((await search(bundle, { limit: 4 })).events)).toEqual(ids(events).slice(0, 4));
  });

  it(`puts events without a usable time first, and the description says so (${ac(9)})`, async () => {
    const server = new McpServer({ name: "classes", version: "1.0.0" });
    registerTools(server, new LocalBundleBackend(SAMPLE));
    const client = new Client({ name: "classes", version: "1.0.0" });
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    await server.connect(serverSide);
    await client.connect(clientSide);
    const { tools } = await client.listTools();
    await client.close();
    const text = (name: string) => tools.find((tool) => tool.name === name)!.description!;
    expect(text("evidence_search")).toContain("Events without a usable time come first.");
    for (const name of ["evidence_search", "evidence_aggregate"]) {
      expect(text(name), ac(13)).toContain("Two logs can record the same action: then both records are found");
    }
  });
});

describe("a filter that a class does not have", () => {
  const DATA = ["data-access"];
  const FILTERS: [filter: string, value: unknown, left: string[]][] = [
    ["since", "2020-01-01T00:00:00Z", []],
    ["until", "2030-01-01T00:00:00Z", []],
    ["contains", "e", []],
    ["sourceIP", "192.0.2.1", []],
    ["actor", "ana", NETWORK],
    ["operation", "RunInstances", NETWORK],
    ["mutatingOnly", true, NETWORK],
    ["mutatingOnly", false, NETWORK],
    ["errorsOnly", true, NETWORK],
    ["region", "us-east-1", [...DATA, "network-connection"]],
    ["service", "ec2.amazonaws.com", [...DATA, ...NETWORK]],
    ["sourceIP", "not provided by source", []],
    ["actor", "not provided by source", NETWORK],
    ["operation", "not provided by source", NETWORK],
    ["region", "not provided by source", [...DATA, "network-connection"]],
    ["service", "not provided by source", [...DATA, ...NETWORK]],
    // This one does nothing, so no class lacks it.
    ["errorsOnly", false, []],
  ];

  it.each(FILTERS)(`leaves the class out and says so: %s %j (${ac(10)})`, async (filter, value, left) => {
    for (const answer of [await search(DEMO, { [filter]: value, limit: 1000 }), await group(DEMO, { mode: "sourceIP", [filter]: value })]) {
      expect(answer.notSearched).toEqual(left.length ? left.map((name) => ({ class: name, lacks: [filter] })) : undefined);
      const names = answer.searched.map(({ source }: Json) => source);
      expect(names).toEqual(
        [["cloudTrail", ""], ["s3Access", "data-access"], ["dns", "dns-lookup"], ["flowLogs", "network-connection"]].filter(([, name]) => !left.includes(name)).map(([source]) => source),
      );
      for (const { class: name } of answer.events ?? []) expect(left).not.toContain(name);
    }
  });

  it(`is named with every other one that the class lacks, and only for a class that was asked for (${ac(10)})`, async () => {
    const args = { actor: "ana", region: "us-east-1" };
    expect((await search(DEMO, args)).notSearched).toEqual([
      { class: "data-access", lacks: ["region"] },
      { class: "dns-lookup", lacks: ["actor"] },
      { class: "network-connection", lacks: ["actor", "region"] },
    ]);
    expect((await search(DEMO, { ...args, classes: ["sign-in", "dns-lookup"] })).notSearched).toEqual([{ class: "dns-lookup", lacks: ["actor"] }]);
    const none = await search(DEMO, { ...args, classes: ["dns-lookup"] });
    expect(none).toMatchObject({ searched: [], count: 0, notSearched: [{ class: "dns-lookup", lacks: ["actor"] }] });
  });

  it(`is also the field to group by (${ac(10)})`, async () => {
    const { buckets, notSearched, searched } = await group(DEMO, { mode: "service" });
    expect(notSearched).toEqual(["data-access", ...NETWORK].map((name) => ({ class: name, lacks: ["service"] })));
    expect(searched.map(({ source }: Json) => source)).toEqual(["cloudTrail"]);
    expect(buckets.filter(({ gap }: Json) => gap)).toEqual([]);
    expect((await group(DEMO, { mode: "region" })).searched.map(({ source }: Json) => source)).toEqual(["cloudTrail", "dns"]);
  });

  it(`finds the events without the value in each class that has it (${ac(10)})`, async () => {
    const bundle = folderWith({
      "cloudtrail-mgmt": [call("2026-08-28T12:00:00Z", { awsRegion: undefined, sourceIPAddress: undefined, userIdentity: undefined, eventName: undefined })],
      "s3-access": [access("[28/Aug/2026:12:00:01 +0000]", { requester: "-", remote_ip: "-", operation: "-" })],
      "dns-queries": [lookup("2026-08-28T12:00:02Z", { region: undefined, srcaddr: undefined })],
      "flow-logs": [connection(NOON + 3, { srcaddr: "-", dstaddr: "-" })],
    });
    const found = async (filter: string) =>
      (await search(bundle, { [filter]: "not provided by source" })).events.map(({ source }: Json) => source);
    expect(await found("actor")).toEqual(["cloudTrail", "s3Access"]);
    expect(await found("operation")).toEqual(["cloudTrail", "s3Access"]);
    expect(await found("region")).toEqual(["cloudTrail", "dns"]);
    expect(await found("sourceIP")).toEqual(["cloudTrail", "s3Access", "dns", "flowLogs"]);
    expect((await group(bundle, { mode: "sourceIP" })).buckets).toEqual([
      expect.objectContaining({ gap: "notProvided", count: 4, sources: { cloudTrail: 1, s3Access: 1, dns: 1, flowLogs: 1 } }),
    ]);
  });
});

// 20261227-neutral-tools/AC-11
it(`mutatingOnly tells reads of data from changes, and keeps what does not say it (${ac(11)})`, async () => {
  const operations = ["REST.GET.OBJECT", "REST.HEAD.OBJECT", "REST.GET.BUCKET", "REST.PUT.OBJECT", "REST.DELETE.OBJECT", "SOMETHING.NEW"];
  const bundle = folderWith({ "s3-access": operations.map((operation, i) => access(`[28/Aug/2026:12:00:0${i} +0000]`, { operation })) });
  const found = async (mutatingOnly: boolean) => (await search(bundle, { mutatingOnly })).events.map(({ operation }: Json) => operation);
  expect(await found(false)).toEqual(["REST.GET.OBJECT", "REST.HEAD.OBJECT", "REST.GET.BUCKET", "SOMETHING.NEW"]);
  expect(await found(true)).toEqual(["REST.PUT.OBJECT", "REST.DELETE.OBJECT", "SOMETHING.NEW"]);
  const { buckets } = await group(bundle, { mode: "operation", mutatingOnly: true });
  expect(buckets.map(({ key }: Json) => key)).toEqual(["REST.PUT.OBJECT", "REST.DELETE.OBJECT", "SOMETHING.NEW"]);
});

// 20261227-neutral-tools/AC-12
describe("what was searched", () => {
  it(`names a source without any record, in both tools (${ac(12)})`, async () => {
    const bundle = folderWith({ "cloudtrail-mgmt": [call("2026-08-28T12:00:00Z")] });
    for (const answer of [await search(bundle), await group(bundle, { mode: "sourceIP" })]) {
      expect(answer.searched).toEqual([
        { source: "cloudTrail", records: 1 },
        { source: "s3Access", records: 0 },
        { source: "dns", records: 0 },
        { source: "flowLogs", records: 0 },
      ]);
    }
  });

  it(`has its own coverage for each source with a gap (${ac(12)})`, async () => {
    const bundle = folderWith({ "cloudtrail-mgmt": [call("2026-08-28T12:00:00Z")], "s3-access": [access("no time")], "dns-queries": [lookup("no time"), lookup("no time")] });
    for (const answer of [await search(bundle), await group(bundle, { mode: "sourceIP" })]) {
      expect(answer.coverage).toMatchObject([{ source: "s3Access", noUsableTime: 1 }, { source: "dns", noUsableTime: 2 }]);
    }
    expect((await search(bundle, { classes: CALLS })).coverage).toBeUndefined();
  });

  it(`gives each event the scope status of its own source (${ac(12)})`, async () => {
    const statuses = async (policy: ScopePolicy) => {
      const { events, scopes } = await search(DEMO, { actor: "vendor.support", limit: 1000 }, policy);
      const byName: Record<string, Set<string>> = {};
      for (const { source, scopeStatus } of events) (byName[source] ??= new Set()).add(scopeStatus);
      expect(new Set(scopes.found.map(({ source }: Json) => source))).toEqual(new Set(["cloudTrail", "s3Access"]));
      return Object.fromEntries(Object.entries(byName).map(([name, found]) => [name, [...found]]));
    };
    const [{ scope }] = (await search(DEMO, { classes: CALLS, limit: 1 })).events;
    const declared = `account:${scope.id}`;
    expect(await statuses(readScopePolicy(declared))).toEqual({ cloudTrail: ["inScope"], s3Access: ["blocked"] });
    expect(await statuses(readScopePolicy("account:999999999999", "s3Access"))).toEqual({ cloudTrail: ["outOfScope"], s3Access: ["accepted"] });

    const { buckets } = await group(DEMO, { mode: "actor", actor: "vendor.support" }, readScopePolicy(declared));
    expect(buckets.reduce((sum: number, { blocked = 0 }: Json) => sum + blocked, 0)).toBe(40);
  });
});

describe("the list of scopes", () => {
  it("has none of a source that a filter leaves out, and the descriptions say so (code-review F19 of 20261227-neutral-tools)", async () => {
    const folder = folderWith({
      "cloudtrail-mgmt": [call("2026-08-28T12:00:00Z")],
      "dns-queries": [lookup("2026-08-28T12:00:01Z", { account_id: "999999999999" })],
    });
    const ids = ({ scopes }: Json) => scopes.found.map(({ scope }: Json) => scope.id).sort();
    const actor = "arn:aws:iam::111122223333:user/ana";
    expect(ids(await search(folder))).toEqual(["111122223333", "999999999999"]);
    expect(ids(await search(folder, { actor }))).toEqual(["111122223333"]);
    expect(ids(await group(folder, { mode: "actor" }))).toEqual(["111122223333"]);
    // A filter that every class has hides no scope.
    expect(ids(await search(folder, { contains: "nothing holds this" }))).toEqual(["111122223333", "999999999999"]);

    const client = await connect("sample-incident");
    const { tools } = await client.listTools();
    await client.close();
    const described = Object.fromEntries(tools.map(({ name, description }) => [name, description]));
    for (const name of ["evidence_search", "evidence_aggregate"]) {
      expect(described[name]).toContain("every scope in each searched source as a whole, but none of a source that is not in `searched`");
      expect(described[name]).not.toContain("in the whole source, whatever the filters");
    }
    expect(described.dns_search).toContain("every scope in the whole source, whatever the filters");
  });
});

// 20261227-neutral-tools/AC-13
describe("one action in two logs", () => {
  it(`is returned from both, each with its source, and each group says how many are from which (${ac(13)})`, async () => {
    const { buckets } = await group(DEMO, { mode: "actor", actor: "vendor.support" });
    expect(buckets).toEqual([expect.objectContaining({ count: 116, sources: { cloudTrail: 76, s3Access: 40 } })]);

    const { events } = await search(DEMO, { actor: "vendor.support", limit: 1000 });
    const keys = (source: string, keyOf: (event: Json) => string | undefined) =>
      events.filter((event: Json) => event.source === source).map(keyOf).filter(Boolean).sort();
    const read = keys("s3Access", ({ key }) => key);
    expect(read).toHaveLength(40);
    const calls = events.filter(({ source, operation }: Json) => source === "cloudTrail" && operation === "GetObject");
    const records = await recordsOf(new LocalBundleBackend(DEMO), calls);
    expect(records.map((record) => record.requestParameters.key).sort()).toEqual(read);
  });

  it(`has no split in a group of one source (${ac(13)})`, async () => {
    const { buckets } = await group(DEMO, { mode: "actor", classes: CALLS });
    expect(buckets.filter(({ sources }: Json) => sources)).toEqual([]);
  });
});
