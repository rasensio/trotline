/**
 * What the tools answer TODAY for incomplete and unusual AWS records.
 *
 * These are the current answers, not the right ones. They are here so that no answer
 * changes unnoticed. An answer may be changed when docs/ocsf-aws-mapping.md, "Where
 * results would differ from today", lists the difference with its reason. Update the
 * test in the same change.
 *
 * The records are in fixtures/incomplete-bundle. The ID of each one says what is
 * unusual about it.
 */

import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { CALLS } from "./classes.js";
import { registerTools } from "../tools.js";
import { withRecords } from "./originals.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const BUNDLE = join(HERE, "fixtures", "incomplete-bundle");
/** The criteria a test covers, as they appear in its name. */
const ac = (...numbers: number[]) => numbers.map((n) => `20261228-incomplete-record-answers/AC-${n}`).join(", ");

type Fields = Record<string, any>;

const FILES = ["cloudtrail-mgmt.jsonl", "flow-logs.jsonl", "s3-access.jsonl", "dns-queries.jsonl", "findings.json"];

const read = (file: string) => readFileSync(join(BUNDLE, file), "utf-8");

const readLines = (file: string): Fields[] =>
  read(file)
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));

const isMissing = (value: unknown) => value === undefined || value === "-";

/** The fields that `complete` has and `record` does not, as paths. */
function gaps(record: Fields, complete: Fields): string[] {
  return Object.entries(complete).flatMap(([key, value]) => {
    if (isMissing(value)) return [];
    if (isMissing(record[key])) return [key];
    if (typeof value !== "object") return [];
    return gaps(record[key], value).map((path) => `${key}.${path}`);
  });
}

const cloudTrail = readLines("cloudtrail-mgmt.jsonl");
const flows = readLines("flow-logs.jsonl");
const s3 = readLines("s3-access.jsonl");
const dns = readLines("dns-queries.jsonl");
const findings: Fields[] = JSON.parse(read("findings.json"));

const NO_FLOW_DATA = ["srcaddr", "dstaddr", "srcport", "dstport", "protocol", "packets", "bytes", "action"];

// 20261228-incomplete-record-answers/AC-1, 20261228-incomplete-record-answers/AC-2
describe("the incomplete-records fixture", () => {
  it.each<[string, Fields[], (r: Fields) => string, Record<string, string[]>]>([
    [
      "CloudTrail",
      cloudTrail,
      (r) => r.eventID,
      {
        "complete-read": [],
        "complete-failed-change": [],
        "no-caller": ["userIdentity"],
        "no-name-region-service-address": ["eventSource", "eventName", "awsRegion", "sourceIPAddress"],
        "no-readonly": ["readOnly"],
        "failed-signin-no-error-code": [],
        "iam-change-marked-readonly": [],
        "unreadable-time": [],
      },
    ],
    [
      "flow log",
      flows,
      (r) => r["interface-id"],
      { "eni-complete": [], "eni-nodata": NO_FLOW_DATA, "eni-skipdata": NO_FLOW_DATA, "eni-unreadable-time": [] },
    ],
    [
      "S3 access",
      s3,
      (r) => r.request_id,
      { complete: [], "no-address": ["remote_ip"], "no-key": ["key", "object_size"], "unreadable-time": [] },
    ],
    [
      "DNS",
      dns,
      (r) => r.srcids.instance,
      { "i-complete": [], "i-no-name": ["query_name"], "i-unreadable-time": [] },
    ],
    [
      "finding",
      findings,
      (r) => r.Id,
      {
        "medium-lower": [],
        "medium-higher": [],
        "high-lower": [],
        "high-higher": [],
        "no-created": ["CreatedAt"],
        "no-created-no-updated": ["CreatedAt", "UpdatedAt"],
        "no-title": ["Title"],
      },
    ],
  ])(`has the %s records, each with only its own gap (${ac(1)})`, (_source, records, idOf, expected) => {
    // The first record of every file is a complete one.
    expect(records.map((r) => [idOf(r), gaps(r, records[0])])).toEqual(Object.entries(expected));
  });

  it(`has the unusual values that are not gaps (${ac(1)})`, () => {
    const event = (id: string) => cloudTrail.find((r) => r.eventID === id)!;
    const failedSignin = event("failed-signin-no-error-code");
    expect(gaps(failedSignin, event("complete-failed-change"))).toEqual(["errorCode"]);
    expect(failedSignin).toMatchObject({
      eventSource: "signin.amazonaws.com",
      eventName: "CheckMfa",
      responseElements: { CheckMfa: "Failure" },
    });
    expect(event("iam-change-marked-readonly")).toMatchObject({
      eventSource: "iam.amazonaws.com",
      eventName: "AttachUserPolicy",
      readOnly: true,
    });
    expect(flows.map((r) => [r["log-status"], r.dstport])).toEqual([
      ["OK", "443"],
      ["NODATA", "-"],
      ["SKIPDATA", "-"],
      ["OK", "22"],
    ]);
    // In file order, the lower score of each level comes first.
    expect(findings.map((r) => r.Severity)).toEqual([4.5, 6.5, 7.2, 8.5, 3, 2, 1]);
  });

  it(`has one unreadable time in each log, and no other (${ac(1)})`, () => {
    const isReadable = (time: string) => !Number.isNaN(Date.parse(time));
    const s3Time = (time: string) => time.replace(/^\[(\d+)\/(\w+)\/(\d+):(.+)\]$/, "$1 $2 $3 $4");
    const epoch = (seconds: string) => (/^\d+$/.test(seconds) ? new Date(Number(seconds) * 1000).toISOString() : seconds);

    const unreadable = (records: Fields[], timeOf: (r: Fields) => string) =>
      records.filter((r) => !isReadable(timeOf(r)));
    expect(unreadable(cloudTrail, (r) => r.eventTime).map((r) => r.eventID)).toEqual(["unreadable-time"]);
    expect(unreadable(flows, (r) => epoch(r.start)).map((r) => r["interface-id"])).toEqual(["eni-unreadable-time"]);
    expect(unreadable(flows, (r) => epoch(r.end))).toEqual([]);
    expect(unreadable(s3, (r) => s3Time(r.time)).map((r) => r.request_id)).toEqual(["unreadable-time"]);
    expect(unreadable(dns, (r) => r.query_timestamp).map((r) => r.srcids.instance)).toEqual(["i-unreadable-time"]);
    const findingTimes = findings.flatMap((r) => [r.CreatedAt, r.UpdatedAt]).filter((time) => time !== undefined);
    expect(findingTimes.filter((time) => !isReadable(time))).toEqual([]);
  });

  it(`holds fictional identifiers only (${ac(2)})`, () => {
    const text = FILES.map(read).join("\n");
    const found = (pattern: RegExp) => [...new Set(text.match(pattern))].sort();

    const addresses = found(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g);
    expect(addresses).not.toEqual([]);
    expect(addresses.filter((ip) => !/^(192\.0\.2|198\.51\.100|203\.0\.113)\./.test(ip))).toEqual([]);
    expect(found(/\b\d{12}\b/g)).toEqual(["111122223333"]);
    expect(found(/\b(?:AKIA|ASIA)\w*/g)).toEqual(["AKIAEXAMPLE"]);
    // Everything written like a domain name. Only example.com is one.
    const dotted = found(/\b(?:[a-z0-9-]+\.)+[a-z]{2,}\b/gi).filter((name) => !name.endsWith(".amazonaws.com"));
    expect(dotted).toEqual(["REST.GET.BUCKET", "REST.GET.OBJECT", "example.com", "report.csv"]);
  });
});

type Args = Record<string, unknown>;

/** A client of a server that reads the bundle in `root`. */
async function connect(root: string): Promise<Client> {
  const server = new McpServer({ name: "incomplete-records", version: "1.0.0" });
  registerTools(server, new LocalBundleBackend(root));
  const connected = new Client({ name: "incomplete-records", version: "1.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  await connected.connect(clientSide);
  return connected;
}

let client: Client;

beforeAll(async () => {
  client = await connect(BUNDLE);
});

afterAll(() => client.close());

/** Call a tool as a client does and return the parsed answer. An error fails the test. */
async function call(tool: string, args: Args): Promise<any> {
  const result = await client.callTool({ name: tool, arguments: args });
  const [{ text }] = result.content as { text: string }[];
  if (result.isError) throw new Error(`${tool} ${JSON.stringify(args)}: ${text}`);
  return withRecords(client, JSON.parse(text));
}

/** Where each tool lists its records, and where a record holds its ID. */
const RECORDS: Record<string, { list: string; idOf: (record: Fields) => string }> = {
  evidence_search: { list: "events", idOf: (record) => record.eventID },
  network_search: { list: "records", idOf: (record) => record["interface-id"] },
  data_access_search: { list: "records", idOf: (record) => record.request_id },
  dns_search: { list: "records", idOf: (record) => record.srcids.instance },
  list_findings: { list: "findings", idOf: (record) => record.Id },
};

/** The IDs of the returned records, in the order of the answer. */
async function ids(tool: string, args: Args): Promise<string[]> {
  const { list, idOf } = RECORDS[tool];
  const answer = await call(tool, args);
  return answer[list].map((event: Fields) => idOf(event.record));
}

/** evidence_aggregate as { key: count }. */
async function groups(mode: string, args: Args = {}): Promise<Record<string, number>> {
  const { buckets } = await call("evidence_aggregate", { mode, classes: CALLS, ...args });
  return Object.fromEntries(buckets.map((b: { key: string; count: number }) => [b.key, b.count]));
}

const NOT_PROVIDED = "not provided by source";
const SINCE = { since: "2026-08-01" };
const UNTIL = { until: "2026-08-31" };

const ALL_EVENTS = cloudTrail.map((r) => r.eventID as string);
const READABLE_EVENTS = ALL_EVENTS.filter((id) => id !== "unreadable-time");
/** Events without a usable time come first (20261227-neutral-tools/AC-9). */
const IN_ORDER = ["unreadable-time", ...READABLE_EVENTS];

// 20261228-incomplete-record-answers/AC-3, 20261228-incomplete-record-answers/AC-4, 20261228-incomplete-record-answers/AC-5, 20261228-incomplete-record-answers/AC-6, 20261228-incomplete-record-answers/AC-7, 20261228-incomplete-record-answers/AC-9, 20261228-incomplete-record-answers/AC-13
describe("today's answers: CloudTrail events", () => {
  const cases: [string, Args, string[]][] = [
    [ac(3), { actor: "unknown" }, ["no-caller"]],
    [ac(3), { contains: "unknown" }, ["no-caller"]],
    [
      ac(5, 7),
      { mutatingOnly: true },
      [
        "unreadable-time",
        "complete-failed-change",
        "no-name-region-service-address",
        "no-readonly",
        "failed-signin-no-error-code",
      ],
    ],
    [
      ac(5, 7),
      { mutatingOnly: false },
      ["complete-read", "no-caller", "no-readonly", "iam-change-marked-readonly"],
    ],
    // Changed on purpose by 20261228-failed-sign-ins-in-errors-only/AC-6: a failed sign-in is found.
    [ac(6), { errorsOnly: true }, ["complete-failed-change", "failed-signin-no-error-code"]],
    // Text that spans two joined values: present ones, an absent caller, and the separator
    // after an absent name. The no-user-agent event below shows that an absent value is empty.
    [ac(9), { contains: "listusers arn:aws" }, ["complete-read"]],
    [ac(9), { contains: "listbuckets unknown example-agent" }, ["no-caller"]],
    [ac(9), { contains: " arn:aws:iam::111122223333:user/robin" }, ["no-name-region-service-address"]],
    [ac(9), { contains: NOT_PROVIDED }, []],
    // 20261227-evidence-honesty/AC-9: these words find events without the value.
    [ac(9), { actor: NOT_PROVIDED }, ["no-caller"]],
    [ac(13), {}, IN_ORDER],
    [ac(13), SINCE, READABLE_EVENTS],
    [ac(13), UNTIL, READABLE_EVENTS],
  ];

  it.each(cases)("%s: evidence_search %j", async (_criteria, args, expected) => {
    expect(await ids("evidence_search", { classes: CALLS, ...args })).toEqual(expected);
  });

  it.each(cases)("%s: evidence_aggregate %j", async (_criteria, args, expected) => {
    // Every event has its own name, so the names show which events were counted.
    const nameOf = (id: string) => cloudTrail.find((r) => r.eventID === id)!.eventName ?? NOT_PROVIDED;
    expect(await groups("operation", args)).toEqual(Object.fromEntries(expected.map((id) => [nameOf(id), 1])));
  });

  it.each<[string, string, Record<string, number>]>([
    [
      ac(3),
      "actor",
      {
        "arn:aws:iam::111122223333:user/alex": 6,
        "arn:aws:iam::111122223333:user/robin": 1,
        [NOT_PROVIDED]: 1,
      },
    ],
    [
      ac(4),
      "operation",
      {
        [NOT_PROVIDED]: 1,
        ListUsers: 1,
        CreateAccessKey: 1,
        ListBuckets: 1,
        DescribeInstances: 1,
        CheckMfa: 1,
        AttachUserPolicy: 1,
        StopLogging: 1,
      },
    ],
    [ac(4), "region", { [NOT_PROVIDED]: 1, "us-east-1": 7 }],
    [
      ac(4),
      "service",
      {
        [NOT_PROVIDED]: 1,
        "iam.amazonaws.com": 3,
        "s3.amazonaws.com": 1,
        "ec2.amazonaws.com": 1,
        "signin.amazonaws.com": 1,
        "cloudtrail.amazonaws.com": 1,
      },
    ],
    [ac(4), "sourceIP", { [NOT_PROVIDED]: 1, "198.51.100.10": 7 }],
  ])("%s: evidence_aggregate groups by %s", async (_criteria, mode, expected) => {
    expect(await groups(mode)).toEqual(expected);
  });
});

// 20261228-incomplete-record-answers/AC-8, 20261228-incomplete-record-answers/AC-9, 20261228-incomplete-record-answers/AC-10, 20261228-incomplete-record-answers/AC-13
describe("today's answers: flow, S3 access and DNS logs", () => {
  it.each<[string, string, Args, string[]]>([
    [ac(8), "network_search", { sourceIP: "-" }, ["eni-nodata", "eni-skipdata"]],
    [ac(9), "network_search", { contains: "-" }, ["eni-nodata", "eni-skipdata"]],
    // A missing port is searched as the text "null". The mapping document does not list this.
    [ac(9), "network_search", { contains: "null" }, ["eni-nodata", "eni-skipdata"]],
    [ac(9), "network_search", { contains: "203.0.113.20 443" }, ["eni-complete"]],
    [ac(9), "network_search", { contains: "- - null" }, ["eni-nodata", "eni-skipdata"]],
    [ac(9), "network_search", { contains: NOT_PROVIDED }, []],
    [ac(10), "network_search", { contains: "44" }, ["eni-complete"]],
    [ac(13), "network_search", {}, ["eni-complete", "eni-nodata", "eni-skipdata", "eni-unreadable-time"]],
    [ac(13), "network_search", SINCE, ["eni-complete", "eni-nodata", "eni-skipdata"]],
    [ac(13), "network_search", UNTIL, ["eni-complete", "eni-nodata", "eni-skipdata"]],

    [ac(8), "data_access_search", { sourceIP: "-" }, ["no-address"]],
    [ac(9), "data_access_search", { contains: "-" }, ["no-key"]],
    [
      ac(9),
      "data_access_search",
      { contains: "examplebucket report.csv rest" },
      ["complete", "no-address", "unreadable-time"],
    ],
    [ac(9), "data_access_search", { contains: "examplebucket - rest" }, ["no-key"]],
    [ac(9), "data_access_search", { contains: NOT_PROVIDED }, []],
    [ac(13), "data_access_search", {}, ["complete", "no-address", "no-key", "unreadable-time"]],
    [ac(13), "data_access_search", SINCE, ["complete", "no-address", "no-key"]],
    [ac(13), "data_access_search", UNTIL, ["complete", "no-address", "no-key"]],

    [ac(9), "dns_search", { contains: NOT_PROVIDED }, []],
    // code-review F4: a missing name is an empty text for this filter.
    [ac(9), "dns_search", { contains: "example.com" }, ["i-complete", "i-unreadable-time"]],
    [ac(13), "dns_search", {}, ["i-complete", "i-no-name", "i-unreadable-time"]],
    [ac(13), "dns_search", SINCE, ["i-complete", "i-no-name"]],
    [ac(13), "dns_search", UNTIL, ["i-complete", "i-no-name"]],
  ])("%s: %s %j", async (_criteria, tool, args, expected) => {
    expect(await ids(tool, args)).toEqual(expected);
  });

  // code-review F4
  it(`${ac(9)}: dns_search names the missing queryName of the i-no-name record`, async () => {
    const answer = await call("dns_search", {});
    const names = answer.records.map((r: Fields) => [RECORDS.dns_search.idOf(r.record), r.queryName]);
    expect(names).toContainEqual(["i-no-name", NOT_PROVIDED]);
  });
});

// 20261228-incomplete-record-answers/AC-9, 20261228-incomplete-record-answers/AC-11, 20261228-incomplete-record-answers/AC-12
describe("today's answers: findings", () => {
  it.each<[string, Args, string[]]>([
    [ac(9), { contains: "portscan  example" }, ["no-title"]],
    [
      ac(9),
      { contains: "portscan example title" },
      ["high-higher", "high-lower", "medium-higher", "medium-lower", "no-created", "no-created-no-updated"],
    ],
    [ac(9), { contains: NOT_PROVIDED }, []],
    [ac(12), { limit: 1 }, ["high-higher"]],
    [ac(12), { limit: 3 }, ["high-higher", "high-lower", "medium-higher"]],
    [ac(12), { minSeverity: "Medium" }, ["high-higher", "high-lower", "medium-higher", "medium-lower"]],
    [ac(12), { minSeverity: "High" }, ["high-higher", "high-lower"]],
  ])("%s: list_findings %j", async (_criteria, args, expected) => {
    expect(await ids("list_findings", args)).toEqual(expected);
  });

  it(`${ac(11)}: list_findings returns findings without a creation time, and names the gap`, async () => {
    const answer = await call("list_findings", {});
    const createdAt = answer.findings.map((f: Fields) => [RECORDS.list_findings.idOf(f.record), f.createdAt]);
    expect(createdAt).toEqual([
      ["high-higher", "2026-08-28T12:00:00.000Z"],
      ["high-lower", "2026-08-28T12:00:00.000Z"],
      ["medium-higher", "2026-08-28T12:00:00.000Z"],
      ["medium-lower", "2026-08-28T12:00:00.000Z"],
      ["no-created", NOT_PROVIDED],
      ["no-created-no-updated", NOT_PROVIDED],
      ["no-title", "2026-08-28T12:00:00.000Z"],
    ]);
  });
});

// 20261228-incomplete-record-answers/AC-9 for the text across a missing user agent. The other
// tests come from "Tests that can fail" in requirements.md and entry 8 in unattended-stops.md:
// fallbacks of an event that the records above do not reach. The mapping document does not list
// these answers. The events are built here, so that the counts of the fixture stay as they are.
describe("today's answers: other CloudTrail fallbacks", () => {
  const ARN = "arn:aws:iam::111122223333:role/example";
  const complete = {
    eventTime: "2026-08-28T12:00:00Z",
    eventName: "ListUsers",
    userAgent: "example-agent",
    eventCategory: "Data",
    sourceIPAddress: "198.51.100.10",
    userIdentity: { arn: ARN },
  };
  // Each caller has one field only, so the principal shows that the field was read.
  const callers: [string, Fields, string][] = [
    ["only-user-name", { userName: "alex" }, "alex"],
    ["only-issuer-arn", { sessionContext: { sessionIssuer: { arn: ARN } } }, ARN],
    ["only-issuer-name", { sessionContext: { sessionIssuer: { userName: "example-role" } } }, "example-role"],
    ["only-principal-id", { principalId: "EXAMPLEID" }, "EXAMPLEID"],
    ["only-type", { type: "AWSService" }, "AWSService"],
  ];
  const records = [
    ...callers.map(([eventID, userIdentity]) => ({ ...complete, eventID, userIdentity })),
    { ...complete, eventID: "no-time", eventTime: undefined },
    { ...complete, eventID: "no-user-agent", userAgent: undefined },
    { ...complete, eventID: "no-category", eventCategory: undefined },
  ];

  let dir: string;
  let other: Client | undefined;
  let events: Fields[];

  const callOther = async (name: string, args: Args) => {
    const result = await other!.callTool({ name, arguments: args });
    return withRecords(other!, JSON.parse((result.content as { text: string }[])[0].text));
  };

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), "incomplete-records-"));
    writeFileSync(join(dir, "cloudtrail-mgmt.jsonl"), records.map((r) => JSON.stringify(r)).join("\n"));
    other = await connect(dir);
    events = (await callOther("evidence_search", {})).events;
  });

  afterAll(async () => {
    // Without a client, setup failed. The folder is removed all the same.
    await other?.close();
    rmSync(dir, { recursive: true, force: true });
  });

  const event = (id: string) => events.find((e) => e.record.eventID === id)!;

  it.each(callers)("evidence_search returns the actor of the %s caller", (id, _userIdentity, actor) => {
    expect(event(id).actor).toBe(actor);
  });

  it.each([
    ["no-time", "eventTime", NOT_PROVIDED],
    ["no-user-agent", "userAgent", NOT_PROVIDED],
    ["no-category", "eventCategory", NOT_PROVIDED],
  ])("evidence_search returns the %s event with the %s %j", (id, field, value) => {
    expect(event(id)[field]).toBe(value);
  });

  // code-review F3: the missing value stands between two present ones, so only an empty text fits.
  const acrossUserAgent = { contains: `${ARN}  198.51.100.10` };

  it(`${ac(9)}: evidence_search contains, across a missing user agent`, async () => {
    const found = (await callOther("evidence_search", acrossUserAgent)).events;
    expect(found.map((e: Fields) => e.record.eventID)).toEqual(["no-user-agent"]);
  });

  it(`${ac(9)}: evidence_aggregate contains, across a missing user agent`, async () => {
    const answer = await callOther("evidence_aggregate", { mode: "operation", ...acrossUserAgent });
    expect(answer.buckets).toEqual([{ key: "ListUsers", count: 1, blocked: 1 }]);
  });
});
