/**
 * What a compact event leaves out of its record, and what it says about that. The test works out
 * on its own which values an event shows, without the code under test.
 */

import { afterAll, describe, expect, it } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { DOCUMENTED } from "../backends/not-shown.js";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import type { Json } from "./aws-convert.js";
import { recordsOf } from "./originals.js";
import { ACCESS_KEY_ID, GITHUB_TOKEN, PASSWORD, SECRET_KEY } from "./secret-examples.js";
import { withServer } from "./ask.js";

// 20261227-compact-results/AC-1, 20261227-compact-results/AC-2, 20261227-compact-results/AC-3, 20261227-compact-results/AC-5, 20261227-compact-results/AC-19
const ac = (...numbers: number[]) => numbers.map((n) => `20261227-compact-results/AC-${n}`).join(", ");
const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const BUNDLES = ["evidence/sample-incident", "evidence/demo-incident", "tools/src/__tests__/fixtures/incomplete-bundle"];
const TIME = "2026-08-28T12:00:00Z";

const folders: string[] = [];
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));

const FILES = {
  cloudTrail: "cloudtrail-mgmt.jsonl", dns: "dns-queries.jsonl", flowLogs: "flow-logs.jsonl", s3Access: "s3-access.jsonl", findings: "findings.json",
};
type Source = keyof typeof FILES;
const TOOLS: Record<Source, [tool: string, list: string]> = {
  cloudTrail: ["evidence_search", "events"], dns: ["dns_search", "records"], flowLogs: ["network_search", "records"],
  s3Access: ["data_access_search", "records"], findings: ["list_findings", "findings"],
};

function bundleOf(source: Source, ...records: (Json | string)[]): string {
  const folder = mkdtempSync(join(tmpdir(), "not-shown-"));
  folders.push(folder);
  const texts = records.map((record) => (typeof record === "string" ? record : JSON.stringify(record)));
  writeFileSync(join(folder, FILES[source]), source === "findings" ? `[${texts.join(",")}]` : texts.join("\n"));
  return folder;
}

/** The events for these records, as a client gets them. */
async function eventsOf(source: Source, ...records: (Json | string)[]): Promise<Json[]> {
  const [tool, list] = TOOLS[source];
  return withServer(new LocalBundleBackend(bundleOf(source, ...records)), async (ask) => JSON.parse(await ask(tool))[list]);
}

// --- Which values an event shows, worked out by hand ---------------------------

type Shows = [path: string, field: string, form?: (written: string) => string];
const iso = (seconds: string) => (/^\d+$/.test(seconds) ? new Date(Number(seconds) * 1000).toISOString() : seconds);
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const s3Time = (written: string) =>
  written.replace(/^\[(\d\d)\/(\w{3})\/(\d{4}):(\S+) \+0000\]$/, (_, day, month, year, time) => `${year}-${String(MONTHS.indexOf(month) + 1).padStart(2, "0")}-${day}T${time}Z`);
const noDot = (name: string) => (name === "." ? name : name.replace(/\.$/, ""));
const noHyphen = (name: string) => name.replace(/-$/, "");

/** The places that hold a returned value. In a search over all classes, some fields have another name. */
const SHOWS: Record<Source, Shows[]> = {
  cloudTrail: [
    ["eventTime", "eventTime"], ["eventSource", "service"], ["eventName", "operation"], ["awsRegion", "region"], ["sourceIPAddress", "sourceIP"],
    ["userAgent", "userAgent"], ["eventCategory", "eventCategory"], ["readOnly", "readOnly"], ["errorCode", "errorCode"],
    ["recipientAccountId", "recipientAccountId"], ["userIdentity.accessKeyId", "accessKeyId"],
    ...["arn", "userName", "principalId", "type", "sessionContext.sessionIssuer.arn", "sessionContext.sessionIssuer.userName"]
      .map((name): Shows => [`userIdentity.${name}`, "actor"]),
  ],
  findings: [
    ["Id", "id"], ["Type", "type"], ["Severity", "vendorScore"], ["Title", "title"], ["Description", "description"], ["Region", "region"],
    ["Resource.ResourceType", "resource"], ["CreatedAt", "createdAt"], ["AccountId", "scope"],
  ],
  dns: [
    ["query_timestamp", "queryTimestamp"], ["query_name", "queryName", noDot], ["query_type", "queryType"], ["rcode", "rcode"], ["srcaddr", "srcAddr"],
    ["region", "region"], ["srcids.instance", "srcInstance"], ["account_id", "scope"],
  ],
  flowLogs: [
    ["start", "start", iso], ["end", "end", iso], ["interface-id", "interfaceId"], ["srcaddr", "srcAddr"], ["dstaddr", "dstAddr"], ["srcport", "srcPort"],
    ["dstport", "dstPort"], ["protocol", "protocol"], ["packets", "packets"], ["bytes", "bytes"], ["action", "action"], ["log-status", "logStatus"],
    ["account-id", "scope"],
  ],
  s3Access: [
    ["time", "time", s3Time], ["bucket", "bucket", noHyphen], ["remote_ip", "remoteIp"], ["requester", "requester"], ["operation", "operation"],
    ["key", "key"], ["http_status", "httpStatus"], ["error_code", "errorCode"], ["bytes_sent", "bytesSent"], ["user_agent", "userAgent"],
  ],
};
/** Name in the tool for one class -> name in a search over all classes. */
const SHARED: Record<string, string> = {
  time: "eventTime", queryTimestamp: "eventTime", start: "eventTime", remoteIp: "sourceIP", srcAddr: "sourceIP", requester: "actor",
};

/** Every value in the record with its path. Something in a list has a path that no field reads. */
function valuesIn(value: unknown, path = ""): [string, unknown][] {
  if (Array.isArray(value)) return value.flatMap((item) => valuesIn(item, `${path}[]`));
  if (typeof value === "object" && value !== null) return Object.entries(value).flatMap(([name, inner]) => valuesIn(inner, path ? `${path}.${name}` : name));
  return [[path, value]];
}

function expectedNames(source: Source, record: Json, event: Json, isShared: boolean): string[] {
  const isEmpty = (value: unknown) => value === null || value === "" || (value === "-" && (source === "flowLogs" || source === "s3Access"));
  const isShown = (path: string, value: unknown) =>
    SHOWS[source].some(([place, name, form = (written: string) => written]) => {
      const shown = name === "scope" ? event.scope.id : event[isShared ? (SHARED[name] ?? name) : name];
      return place === path && shown !== null && shown !== undefined && String(shown) === form(String(value));
    });
  return Object.keys(record).filter((name) => valuesIn(record[name], name).some(([path, value]) => !isEmpty(value) && !isShown(path, value)));
}

describe("a compact event", () => {
  it.each(BUNDLES)(`shows each value of its record or names its field, for every record of %s (${ac(1, 2)})`, async (bundle) => {
    const backend = new LocalBundleBackend(join(ROOT, bundle));
    const all = { limit: 100_000 };
    const found: [Source, boolean, Json[]][] = [
      ["dns", false, (await backend.searchDnsQueries(all)).records],
      ["flowLogs", false, (await backend.searchFlowLogs(all)).records],
      ["s3Access", false, (await backend.searchS3AccessLogs(all)).records],
      ["findings", false, (await backend.listFindings(all)).findings],
    ];
    const activity = (await backend.searchEvents(all)).records;
    for (const source of ["cloudTrail", "dns", "flowLogs", "s3Access"] as const) found.push([source, true, activity.filter((e) => e.source === source)]);
    for (const [source, isShared, events] of found) {
      expect(events.length, source).toBeGreaterThan(0);
      const records = await recordsOf(backend, events as { original: { id: string } }[]);
      events.forEach((event, i) => {
        const expected = expectedNames(source, records[i], event, isShared);
        expect([...(event.notShown ?? [])].sort(), JSON.stringify(records[i])).toEqual(expected.sort());
        expect(event).not.toHaveProperty("notShownMore");
        expect(event).not.toHaveProperty("raw");
      });
    }
  });

  it(`has no list when it shows everything, and for empty values (${ac(2)})`, async () => {
    const empty = { a: null, b: "", c: [], d: {}, e: [null, { f: [] }, ""] };
    const [call] = await eventsOf("cloudTrail", { eventTime: TIME, userIdentity: { arn: "a", accessKeyId: "k", x: null }, ...empty });
    const [flow] = await eventsOf("flowLogs", { start: "1787918400", end: 1787918430.5, srcaddr: "-", "vpc-id": "-", ...empty });
    const [request] = await eventsOf("s3Access", { time: "[28/Aug/2026:12:00:00 +0000]", bucket: "b-", key: "-", referer: "-" });
    const [query] = await eventsOf("dns", { query_timestamp: TIME, query_name: "example.com." });
    for (const event of [call, flow, request, query]) expect(event).not.toHaveProperty("notShown");
    // Other logs do not write a hyphen for a missing value.
    const [other] = await eventsOf("dns", { query_timestamp: TIME, vpc_id: "-" });
    expect(other.notShown).toEqual(["vpc_id"]);
  });

  it(`names a field whose value stands elsewhere in the event (${ac(2)})`, async () => {
    const [event] = await eventsOf("cloudTrail", { eventTime: TIME, userIdentity: { userName: "alex" }, requestParameters: { userName: "alex" }, zero: 0, no: false });
    expect(event.notShown).toEqual(["requestParameters", "no", "zero"]);
  });

  it(`names a field that was not returned as it was written (${ac(2)})`, async () => {
    const [flow] = await eventsOf("flowLogs", { start: "1787918400", srcport: "70000", dstport: "0443", bytes: ["1"], action: "ACCEPT" });
    expect(flow.notShown).toEqual(["srcport", "dstport", "bytes"]);
    // Text around the time is lost in the answer.
    const [request] = await eventsOf("s3Access", { time: "x [28/Aug/2026:12:00:00 +0000]", bucket: "b" });
    expect(request.notShown).toEqual(["time"]);
    const [finding] = await eventsOf("findings", { id: "1", Id: "2", CreatedAt: TIME });
    expect(finding.notShown).toEqual(["Id"]);
    // The words for a gap stand for nothing that was written.
    const [call] = await eventsOf("cloudTrail", { eventTime: TIME, eventName: ["X"] });
    expect(call).toMatchObject({ operation: "not readable", notShown: ["eventName"] });
  });

  it(`names a field in which a name is written twice, and the secret in the value that is lost (code-review F4, ${ac(2, 5)})`, async () => {
    const secret = `{"password":"${PASSWORD}"}`;
    const texts = [
      `{"eventTime":"${TIME}","requestParameters":${secret},"requestParameters":null}`,
      `{"eventTime":"${TIME}","requestParameters":{"a":[{"b":${secret},"\\u0062":""}]}}`,
    ];
    for (const text of texts) {
      const [event] = await eventsOf("cloudTrail", text);
      expect(event).toMatchObject({ notShown: ["requestParameters"], secretsNotShown: ["password or secret"] });
    }
    // The same name in two objects, in a value, or in a list is not written twice.
    const [other] = await eventsOf("cloudTrail", `{"eventTime":"${TIME}","userIdentity":{"arn":"{\\"a\\":1,\\"a\\":2}"},"x":[{"a":""},{"a":""},"",""],"a":{"a":null}}`);
    expect(other).not.toHaveProperty("notShown");
  });

  it(`survives a record that is nested deeply, and still finds the secret (${ac(2, 5)})`, async () => {
    const depth = 100_000;
    const [event] = await eventsOf("cloudTrail", `{"eventTime":"${TIME}","deep":${"[".repeat(depth)}"${GITHUB_TOKEN}"${"]".repeat(depth)}}`);
    expect(event).toMatchObject({ notShown: ["deep"], secretsNotShown: ["GitHub or Slack token"] });
  });
});

describe("the names of the fields that are left out", () => {
  const sizeOf = (names: string[]) => names.reduce((sum, name) => sum + JSON.stringify(name).length, 0);

  it.each(Object.keys(FILES) as Source[])(`are all listed when the source documents them: %s (${ac(3)})`, async (source) => {
    const names = DOCUMENTED[source].split(" ");
    expect(new Set(names).size).toBe(names.length);
    expect(sizeOf(names)).toBeLessThanOrEqual(600);
    // Planted names come first in the record, and are shorter.
    const planted = Array.from({ length: 500 }, (_, i) => [`p${i}`, 1]);
    const [event] = await eventsOf(source, Object.fromEntries([...planted, ...names.map((name) => [name, ["x"]])]));
    expect(event.notShown.slice(0, names.length)).toEqual(names);
    expect(sizeOf(event.notShown)).toBeLessThanOrEqual(600);
    expect(event.notShown.length + event.notShownMore).toBe(500 + names.length);
  });

  it.each(Object.keys(FILES) as Source[])(`are known for every record of the two bundles: %s (${ac(3)})`, async (source) => {
    const names = new Set<string>();
    for (const bundle of BUNDLES.slice(0, 2)) {
      const backend = new LocalBundleBackend(join(ROOT, bundle));
      const all = { limit: 100_000 };
      const events = source === "findings" ? (await backend.listFindings(all)).findings : (await backend.searchEvents(all)).records.filter((e) => e.source === source);
      for (const event of events) for (const name of event.notShown ?? []) names.add(name);
    }
    expect([...names].filter((name) => !DOCUMENTED[source].split(" ").includes(name))).toEqual([]);
  });

  it(`are never cut, and are counted when they are too long (${ac(3)})`, async () => {
    const long = "x".repeat(65);
    const [event] = await eventsOf("cloudTrail", { eventTime: TIME, [long]: 1, ["y".repeat(64)]: 1, ["\u0001".repeat(60)]: 1, b: 1 });
    expect(event.notShown).toEqual(["b", "\u0001".repeat(60), "y".repeat(64)]);
    expect(event.notShownMore).toBe(1);
    const [only] = await eventsOf("cloudTrail", { eventTime: TIME, [long]: 1 });
    expect(only).not.toHaveProperty("notShown");
    expect(only.notShownMore).toBe(1);
  });

  it(`are counted as the answer writes them, with the markers for secrets (code-review F1, ${ac(3, 19)})`, async () => {
    const planted = Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`passwd=${i}`, 1]));
    const [event] = await eventsOf("cloudTrail", { eventTime: TIME, ...planted });
    expect(event.notShown[0]).toBe("passwd=[hidden: password or secret]");
    expect(sizeOf(event.notShown)).toBeLessThanOrEqual(600);
    expect(event.notShown.length + event.notShownMore).toBe(60);
  });

  it(`can be any text (${ac(2, 3)})`, async () => {
    const [event] = await eventsOf("cloudTrail", `{"eventTime":"${TIME}","__proto__":{"a":1},"constructor":2,"userIdentity":{"__proto__":{"arn":"x"}}}`);
    expect(event.notShown).toEqual(["userIdentity", "__proto__", "constructor"]);
  });
});

describe("secrets in the fields that are left out", () => {
  it(`are named by their kind only, also when the name of the field is not listed (${ac(5)})`, async () => {
    const record = { eventTime: TIME, requestParameters: { password: PASSWORD }, ["n".repeat(80)]: `x ${GITHUB_TOKEN}`, __proto__: null };
    const text = await withServer(new LocalBundleBackend(bundleOf("cloudTrail", record)), (ask) => ask("evidence_search"));
    const { events: [event], hiddenSecrets } = JSON.parse(text);
    expect(event.secretsNotShown).toEqual(["password or secret", "GitHub or Slack token"]);
    expect(text).not.toContain(PASSWORD);
    expect(text).not.toContain(GITHUB_TOKEN);
    // This counts the places in the answer, and the secrets are in none.
    expect(hiddenSecrets).toBeUndefined();
  });

  it.each(Object.keys(FILES) as Source[])(`are named in each source: %s (${ac(5)})`, async (source) => {
    const [event, other] = await eventsOf(source, { a: { secretAccessKey: SECRET_KEY } }, { a: "text" });
    expect([event.secretsNotShown, other.secretsNotShown]).toEqual([["AWS secret key"], undefined]);
  });

  it(`are not named for a secret that the event shows, or for a key ID (${ac(5)})`, async () => {
    const [event] = await eventsOf("cloudTrail", { eventTime: TIME, userAgent: GITHUB_TOKEN, requestParameters: { accessKeyId: ACCESS_KEY_ID } });
    expect(event).not.toHaveProperty("secretsNotShown");
    expect(event.userAgent).toBe("[hidden: GitHub or Slack token]");
  });

  it(`are hidden in the name of a field too (${ac(5, 19)})`, async () => {
    const [event] = await eventsOf("cloudTrail", { eventTime: TIME, [GITHUB_TOKEN]: 1 });
    expect(event).toMatchObject({ notShown: ["[hidden: GitHub or Slack token]"], secretsNotShown: ["GitHub or Slack token"] });
  });
});
