/**
 * What the tools answer from OCSF events for unusual AWS records that neither the sample
 * bundles nor fixtures/incomplete-bundle hold. An MCP client asks, as an agent does.
 *
 * Answers that changed with the conversion, and later to report gaps, are the rows of
 * docs/ocsf-aws-mapping.md, "Where results would differ from today".
 */

import { afterAll, describe, expect, it } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { CLOUDTRAIL } from "../backends/aws-records.js";
import { loadLines } from "../backends/records.js";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { registerTools } from "../tools.js";
import { NOT_PROVIDED, without, type Json } from "./aws-convert.js";
import { withRecords } from "./originals.js";

const folders: string[] = [];
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));

/** A folder with one file of evidence. */
function folderWith(file: string, content: string): string {
  const folder = mkdtempSync(join(tmpdir(), "aws-answers-"));
  folders.push(folder);
  writeFileSync(join(folder, file), content);
  return folder;
}

/** A client of a server that reads only this file. */
async function connect(file: string, content: string): Promise<Client> {
  const server = new McpServer({ name: "aws-answers", version: "1.0.0" });
  registerTools(server, new LocalBundleBackend(folderWith(file, content)));
  const client = new Client({ name: "aws-answers", version: "1.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  await client.connect(clientSide);
  return client;
}

/** Ask a server that reads only this file. Each event gets its original in `record`. An error comes back as { error }. */
async function ask(file: string, content: string, tool: string, args: Json = {}): Promise<Json> {
  const client = await connect(file, content);
  const result = await client.callTool({ name: tool, arguments: args });
  const [{ text }] = result.content as { text: string }[];
  const answer = result.isError ? { error: text } : await withRecords(client, JSON.parse(text));
  await client.close();
  return answer;
}

const lines = (...records: unknown[]) => records.map((r) => (typeof r === "string" ? r : JSON.stringify(r))).join("\n");

const SINCE = { since: "1900-01-01" };

/** What every event has to find its record again. */
const original = { id: expect.stringMatching(/^[0-9a-f]{32}$/) };

/** The scope of a record that names no account, or this one. scope-answers.test.ts checks the others. */
const UNKNOWN_SCOPE = { scope: "unknown", scopeStatus: "blocked" };
const ACCOUNT_SCOPE = { scope: { type: "account", id: "111122223333" }, scopeStatus: "notCompared" };

/** gaps.test.ts checks every field with every kind of gap. */
const NOT_READABLE = "not readable";
/** The answer for fields that the record lacks. */
const lacks = (...names: string[]) => ({ ...Object.fromEntries(names.map((name) => [name, NOT_PROVIDED])), notProvided: names });

describe("CloudTrail answers (20261227-aws-normalizers/AC-7, 20261227-aws-normalizers/AC-8)", () => {
  const event: Json = {
    eventID: "1",
    eventTime: "2026-08-28T12:00:00Z",
    eventSource: "ec2.amazonaws.com",
    eventName: "RunInstances",
    awsRegion: "us-east-1",
    sourceIPAddress: "198.51.100.10",
    userAgent: "example-agent",
    eventCategory: "Data",
    readOnly: false,
    errorCode: "Refused",
    recipientAccountId: "111122223333",
    userIdentity: { arn: "arn:aws:iam::111122223333:user/alex", accessKeyId: "AKIAEXAMPLE" },
  };
  const askEvents = (content: string, args?: Json) => ask("cloudtrail-mgmt.jsonl", content, "evidence_search", args);
  const search = async (records: Json[], args?: Json): Promise<Json[]> => (await askEvents(lines(...records), args)).events;
  const ids = async (records: Json[], args?: Json) => (await search(records, args)).map((e) => e.record.eventID);
  const group = async (records: Json[], mode: string) =>
    (await ask("cloudtrail-mgmt.jsonl", lines(...records), "evidence_aggregate", { mode })).buckets;

  it("hold every field in the AWS shape", async () => {
    expect(await search([event])).toEqual([
      {
        ...ACCOUNT_SCOPE,
        class: "api-activity",
        source: "cloudTrail",
        original,
        eventTime: "2026-08-28T12:00:00Z",
        service: "ec2.amazonaws.com",
        operation: "RunInstances",
        region: "us-east-1",
        sourceIP: "198.51.100.10",
        userAgent: "example-agent",
        eventCategory: "Data",
        readOnly: false,
        errorCode: "Refused",
        actor: "arn:aws:iam::111122223333:user/alex",
        accessKeyId: "AKIAEXAMPLE",
        recipientAccountId: "111122223333",
        notShown: ["eventID"],
        record: event,
      },
    ]);
  });

  it("skip lines that are no JSON object, and still hold the others (20261227-aws-normalizers/AC-9)", async () => {
    const { events, error } = await askEvents(lines("null", "42", '"text"', "[1]", "{broken", "", event));
    expect(error).toBeUndefined();
    expect(events.map((e: Json) => e.record.eventID)).toEqual(["1"]);
  });

  it("include a first line with a byte order mark", async () => {
    expect((await askEvents(`\uFEFF${lines(event)}`)).count).toBe(1);
  });

  it("find a sign-in by the user who signs in, also when it is the only name", async () => {
    const signIn = { ...event, eventSource: "signin.amazonaws.com", eventName: "ConsoleLogin" };
    const callers: [Json, string][] = [
      [{ arn: "arn-a", userName: "b", principalId: "c", type: "d" }, "arn-a"],
      [{ userName: "b", principalId: "c", type: "d", sessionContext: { sessionIssuer: { arn: "e", userName: "f" } } }, "b"],
      [{ principalId: "c", type: "d", sessionContext: { sessionIssuer: { arn: "e", userName: "f" } } }, "e"],
      [{ principalId: "c", type: "d", sessionContext: { sessionIssuer: { userName: "f" } } }, "f"],
      [{ principalId: "c", type: "d" }, "c"],
      [{ type: "d" }, "d"],
      [{}, NOT_PROVIDED],
    ];
    for (const [userIdentity, actor] of callers) {
      for (const kind of [signIn, event]) expect((await search([{ ...kind, userIdentity }]))[0].actor).toBe(actor);
    }
    const [answer] = await search([{ ...signIn, userIdentity: { accessKeyId: "key" } }]);
    expect(answer.accessKeyId).toBe("key");
  });

  it("tell a gap from a log that holds the same words", async () => {
    const same = {
      ...event, eventID: "2", eventName: NOT_PROVIDED, sourceIPAddress: NOT_PROVIDED, userIdentity: { userName: NOT_PROVIDED },
    };
    const gaps = { ...without(event, "eventName", "sourceIPAddress", "userIdentity"), eventID: "3" };
    expect(await ids([event, same, gaps], { contains: NOT_PROVIDED })).toEqual(["2"]);
    // These filters find both, and the list tells them apart (20261227-evidence-honesty/AC-9).
    for (const args of [{ actor: NOT_PROVIDED }, { operation: NOT_PROVIDED }, { sourceIP: NOT_PROVIDED }]) {
      const found = await search([event, same, gaps], args);
      expect(found.map((e) => [e.record.eventID, e.notProvided]), JSON.stringify(args)).toEqual([
        ["2", undefined],
        ["3", ["operation", "sourceIP", "actor"]],
      ]);
    }
  });

  it("say whether a call reads by the class as well as the activity", async () => {
    // Update (2) of a user has the number of Read in API Activity.
    const update = { ...event, eventID: "2", eventSource: "iam.amazonaws.com", eventName: "UpdateUser" };
    const describe = { ...event, eventID: "3", eventName: "DescribeInstances", readOnly: true };
    const get = { ...event, eventID: "4", eventName: "GetObject", readOnly: true };
    const unknown = { ...update, eventID: "5", readOnly: undefined };
    const all = [event, update, describe, get, unknown];
    expect((await search(all)).map((e) => e.readOnly)).toEqual([false, false, true, true, NOT_PROVIDED]);
    expect(await ids(all, { mutatingOnly: true })).toEqual(["1", "2", "5"]);
    expect(await ids(all, { mutatingOnly: false })).toEqual(["3", "4", "5"]);
  });

  // Changed on purpose by 20261227-typed-scopes/AC-4: the caller no longer stands in for the account.
  it("take the scope from the account that recorded an event, and never from the caller", async () => {
    // A caller from another account: the trail is that of the account that recorded the call.
    const userIdentity = { arn: "arn:aws:iam::999988887777:user/sam", accountId: "999988887777" };
    expect((await search([{ ...event, userIdentity }]))[0]).toMatchObject(ACCOUNT_SCOPE);
    expect((await search([{ ...without(event, "recipientAccountId"), userIdentity }]))[0]).toMatchObject(UNKNOWN_SCOPE);
  });

  it("find an error code that is a number or true/false (20261227-aws-normalizers/AC-9)", async () => {
    for (const errorCode of [0, false]) {
      const [found] = await search([{ ...event, errorCode }], { errorsOnly: true });
      expect(found.errorCode).toBe(String(errorCode));
    }
  });

  it("find failed sign-ins with `errorsOnly`, with or without an error code (20261228-failed-sign-ins-in-errors-only/AC-2, 20261228-failed-sign-ins-in-errors-only/AC-6, 20261228-failed-sign-ins-in-errors-only/AC-7)", async () => {
    const signIn = { ...without(event, "errorCode"), eventSource: "signin.amazonaws.com", eventName: "ConsoleLogin" };
    const failed = { ...signIn, eventID: "2", responseElements: { ConsoleLogin: "Failure" } };
    const succeeded = { ...signIn, eventID: "3", responseElements: { ConsoleLogin: "Success" } };
    const noResult = { ...signIn, eventID: "4" };
    const codeAndSuccess = { ...succeeded, eventID: "5", errorCode: "Refused" };
    expect(await ids([event, failed, succeeded, noResult, codeAndSuccess], { errorsOnly: true })).toEqual(["1", "2", "5"]);
  });

  it("come with a description of `errorsOnly` that names failed sign-ins (20261228-failed-sign-ins-in-errors-only/AC-4)", async () => {
    const client = await connect("cloudtrail-mgmt.jsonl", lines(event));
    const { tools } = await client.listTools();
    await client.close();
    for (const name of ["evidence_search", "evidence_aggregate"]) {
      const { errorsOnly } = tools.find((tool) => tool.name === name)!.inputSchema.properties as Record<string, Json>;
      expect(errorsOnly.description, name).toContain("only events that failed, including failed sign-ins");
      expect(errorsOnly.description, name).toContain("a missing errorCode does not mean success");
    }
  });

  // Passes before and after the change: every event below has an error code.
  it("keep events with an error code in `errorsOnly` (20261228-failed-sign-ins-in-errors-only/AC-7)", async () => {
    const signIn = { ...event, eventSource: "signin.amazonaws.com", eventName: "ConsoleLogin" };
    const records = [
      event,
      { ...signIn, eventID: "2", responseElements: { ConsoleLogin: "Failure" } },
      { ...signIn, eventID: "3", responseElements: { ConsoleLogin: "Success" } },
      { ...signIn, eventID: "4" },
    ];
    expect(await ids(records, { errorsOnly: true })).toEqual(["1", "2", "3", "4"]);
  });

  // Passes before and after the change.
  it("keep every event without `errorsOnly`, and the returned fields (20261228-failed-sign-ins-in-errors-only/AC-8, 20261228-failed-sign-ins-in-errors-only/AC-9)", async () => {
    const signIn = { ...without(event, "errorCode"), eventSource: "signin.amazonaws.com", eventName: "ConsoleLogin" };
    const failed = { ...signIn, eventID: "2", responseElements: { ConsoleLogin: "Failure" } };
    const succeeded = { ...signIn, eventID: "3", responseElements: { ConsoleLogin: "Success" } };
    const records = [event, failed, succeeded];
    for (const args of [{}, { errorsOnly: false }]) expect(await ids(records, args)).toEqual(["1", "2", "3"]);

    const [first, second] = await search(records);
    expect(Object.keys(without(second, "signInResult"))).toEqual(Object.keys(first));
    expect([second.errorCode, second.record]).toEqual([null, failed]);
  });

  it("say whether a sign-in failed, by the rule of the prompt (20261227-compact-results/AC-4)", async () => {
    const signIn = { ...without(event, "errorCode"), eventSource: "signin.amazonaws.com", eventName: "ConsoleLogin" };
    const cases: [Json, string | undefined][] = [
      [{ ...signIn, responseElements: { ConsoleLogin: "Failure" } }, "failed"],
      [{ ...signIn, responseElements: { ConsoleLogin: "Success" } }, "succeeded"],
      // An error code wins over the response.
      [{ ...signIn, errorCode: "Refused", responseElements: { ConsoleLogin: "Success" } }, "failed"],
      [{ ...signIn, errorCode: "Refused" }, "failed"],
      [signIn, "unclear"],
      [{ ...signIn, responseElements: null }, "unclear"],
      [{ ...signIn, responseElements: { ConsoleLogin: "Other" } }, "unclear"],
      // The class of a read-only sign-in event is api-activity.
      [{ ...signIn, eventName: "CheckMfa", readOnly: true, responseElements: { CheckMfa: "Success" } }, "succeeded"],
      [{ ...signIn, eventTime: "never", responseElements: { ConsoleLogin: "Failure" } }, "failed"],
      [event, undefined],
      [{ ...signIn, eventSource: "signin.amazonaws.com.example.net", responseElements: { ConsoleLogin: "Failure" } }, undefined],
    ];
    for (const [record, result] of cases) {
      const [answer] = await search([record]);
      expect(answer.signInResult, JSON.stringify(record)).toBe(result);
      expect("signInResult" in answer).toBe(result !== undefined);
    }
  });

  // Only a sign-in response can turn an event without an error code into a failure.
  it("do not take other text in a record for a failed sign-in (20261228-failed-sign-ins-in-errors-only/AC-2)", async () => {
    const signIn = { ...without(event, "errorCode"), eventSource: "signin.amazonaws.com", eventName: "ConsoleLogin" };
    const failure = { ConsoleLogin: "Failure" };
    const records = [
      { ...signIn, eventID: "2", eventSource: "signin.amazonaws.com.example.net", responseElements: failure },
      { ...signIn, eventID: "3", responseElements: "Failure" },
      { ...signIn, eventID: "4", responseElements: null },
      { ...signIn, eventID: "5", responseElements: ["failure"] },
      { ...signIn, eventID: "6", responseElements: { nested: failure } },
      { ...signIn, eventID: "7", errorMessage: "Failure" },
      { ...signIn, eventID: "8", requestParameters: failure },
    ];
    expect(await ids(records, { errorsOnly: true })).toEqual([]);
  });

  // Passes before and after the change. It guards the input check, not a criterion.
  it("refuse an `errorsOnly` that is no boolean, without internals", async () => {
    for (const tool of ["evidence_search", "evidence_aggregate"]) {
      for (const errorsOnly of ["true", 1, null, { status_id: 2 }]) {
        const { error } = await ask("cloudtrail-mgmt.jsonl", lines(event), tool, { mode: "operation", errorsOnly });
        expect(error, `${tool} ${JSON.stringify(errorsOnly)}`).toContain("errorsOnly");
        expect(error).not.toMatch(/node_modules|\n\s+at /);
      }
    }
  });

  // Passes before and after the change.
  it("leave `errorsOnly` of `data_access_search` to the HTTP error (20261228-failed-sign-ins-in-errors-only/AC-10)", async () => {
    const request = (request_id: string, http_status: string, error_code: string) => ({
      time: "[16/Nov/2026:00:00:03 +0000]", bucket: "example", operation: "REST.GET.OBJECT", request_id, http_status, error_code,
    });
    const log = lines(request("ok", "200", "-"), request("denied", "403", "AccessDenied"));
    const { records } = await ask("s3-access.jsonl", log, "data_access_search", { errorsOnly: true });
    expect(records.map((r: Json) => r.record.request_id)).toEqual(["denied"]);
  });

  it("find the name of a service in the place of an address", async () => {
    const service = { ...event, eventID: "2", sourceIPAddress: "config.amazonaws.com" };
    expect(await ids([event, service], { sourceIP: "config.amazonaws.com" })).toEqual(["2"]);
    expect(await group([event, service, service], "sourceIP")).toEqual([
      { key: "config.amazonaws.com", count: 2 },
      { key: "198.51.100.10", count: 1 },
    ]);
  });

  it("are in the order of the moment, and keep the time as text (20261227-neutral-tools/AC-9)", async () => {
    const at = (eventID: string, eventTime: string) => ({ ...event, eventID, eventTime });
    // As text the order is 1, 2, 3.
    const records = [at("2", "2026-08-28T12:00:00.500Z"), at("1", "2026-08-28T11:59:00-04:00"), at("3", "2026-08-28T14:00:00+04:00")];
    const events = await search(records);
    expect(events.map((e) => [e.record.eventID, e.eventTime])).toEqual([
      ["3", "2026-08-28T14:00:00+04:00"],
      ["2", "2026-08-28T12:00:00.500Z"],
      ["1", "2026-08-28T11:59:00-04:00"],
    ]);
    // A time filter compares instants.
    expect(await ids(records, { until: "2026-08-28T12:00:00Z" })).toEqual(["3"]);
  });

  // Changed on purpose by 20261227-typed-scopes/AC-3 and 20261227-typed-scopes/AC-4: every account is listed, and no caller is.
  it("list the account of each event, not only the most common one", async () => {
    const found = async (...records: Json[]) => (await askEvents(lines(...records))).scopes.found.map((f: Json) => [f.scope.id ?? f.scope, f.records]);
    const other = { ...event, recipientAccountId: undefined, userIdentity: { arn: "arn:aws:iam::444455556666:user/robin" } };
    const third = { ...event, recipientAccountId: "777788889999" };
    expect(await found(event)).toEqual([["111122223333", 1]]);
    expect(await found(event, other, other)).toEqual([["unknown", 2], ["111122223333", 1]]);
    expect(await found(event, third, third)).toEqual([["777788889999", 2], ["111122223333", 1]]);
    // A sign-in keeps the caller in another place.
    expect(await found({ ...other, eventSource: "signin.amazonaws.com", eventName: "ConsoleLogin" })).toEqual([["unknown", 1]]);
  });

  describe("that changed with the conversion (20261227-aws-normalizers/AC-9)", () => {
    it("return an event whose time is not text, without a usable time", async () => {
      const records = [event, { ...event, eventID: "2", eventTime: 2026 }, { ...event, eventID: "3", eventTime: ["2026"] }];
      const events = await search(records);
      expect(events.map((e) => [e.record.eventID, e.eventTime])).toEqual([["2", "2026"], ["3", NOT_READABLE], ["1", event.eventTime]]);
      expect(await ids(records, SINCE)).toEqual(["1"]);
    });

    it("treat a list or an object as unreadable, and a number as text", async () => {
      const [list] = await search([{ ...event, eventName: ["a"], awsRegion: {}, userAgent: [], errorCode: {}, recipientAccountId: ["1"] }]);
      expect(list).toMatchObject({
        operation: NOT_READABLE, region: NOT_READABLE, userAgent: NOT_READABLE, errorCode: null, recipientAccountId: NOT_READABLE,
      });
      const [numbers] = await search([{ ...event, eventName: 42, errorCode: 403, eventCategory: 1, userIdentity: { userName: 7 } }]);
      expect(numbers).toMatchObject({ operation: "42", errorCode: "403", eventCategory: "1", actor: "7" });
    });

    it("treat empty text as missing", async () => {
      const userIdentity = { arn: "", userName: "alex", accessKeyId: "" };
      const [answer] = await search([{ ...event, errorCode: "", recipientAccountId: "", eventCategory: "", userIdentity }]);
      expect(answer).toMatchObject({
        errorCode: null, recipientAccountId: NOT_PROVIDED, eventCategory: NOT_PROVIDED, actor: "alex", accessKeyId: null,
      });
    });
  });
});

describe("DNS answers (20261227-aws-normalizers/AC-7, 20261227-aws-normalizers/AC-8)", () => {
  const query: Json = {
    account_id: "111122223333", region: "us-east-1", query_timestamp: "2026-08-28T12:00:00Z", query_name: "www.example.com.",
    query_type: "A", rcode: "NOERROR", srcaddr: "192.0.2.10", srcids: { instance: "i-example" },
  };
  const search = async (records: unknown[], args?: Json): Promise<Json[]> =>
    (await ask("dns-queries.jsonl", lines(...records), "dns_search", args)).records;

  it("hold every field in the AWS shape", async () => {
    expect(await search([query])).toEqual([
      {
        ...ACCOUNT_SCOPE,
        original,
        queryTimestamp: "2026-08-28T12:00:00Z", queryName: "www.example.com", queryType: "A", rcode: "NOERROR", srcAddr: "192.0.2.10",
        srcInstance: "i-example", region: "us-east-1", record: query,
      },
    ]);
  });

  it("name the gaps of the record", async () => {
    const [answer] = await search([{ query_timestamp: "2026-08-28T12:00:00Z" }]);
    expect(without(answer, "record", "original", "queryTimestamp")).toEqual({
      ...UNKNOWN_SCOPE, ...lacks("queryName", "queryType", "rcode", "srcAddr", "region"), srcInstance: null,
    });
  });

  it("return each result as the log wrote it, also one that OCSF does not know", async () => {
    const results = ["NOERROR", "FORMERR", "SERVFAIL", "NXDOMAIN", "NOTIMP", "REFUSED", "BADVERS", "BADSIG", "NoError", "0"];
    const answers = await search(results.map((rcode) => ({ ...query, rcode })));
    expect(answers.map((r) => r.rcode)).toEqual(results);
  });

  it("find a source by its address, its instance, or text that is no address", async () => {
    const other = { ...query, srcaddr: "example", srcids: {} };
    const found = async (sourceIP: string) => (await search([query, other], { sourceIP })).map((r) => r.srcAddr);
    expect(await found("192.0.2.10")).toEqual(["192.0.2.10"]);
    expect(await found("i-example")).toEqual(["192.0.2.10"]);
    expect(await found("example")).toEqual(["example"]);
  });

  it("tell a gap from a name that an attacker chose", async () => {
    const chosen = { ...query, query_name: NOT_PROVIDED };
    const found = await search([query, without(query, "query_name"), chosen], { contains: "PROVIDED" });
    expect(found.map((r) => r.queryName)).toEqual([NOT_PROVIDED]);
  });

  it("skip lines that are no JSON object (20261227-aws-normalizers/AC-9)", async () => {
    expect(await search(["null", "42", query])).toHaveLength(1);
  });
});

describe("flow log answers (20261227-aws-normalizers/AC-7, 20261227-aws-normalizers/AC-8)", () => {
  const flow: Json = {
    "interface-id": "eni-example", srcaddr: "192.0.2.10", dstaddr: "203.0.113.20", srcport: "50000", dstport: "443", protocol: "6",
    packets: "5", bytes: "300", start: "1787918400", end: "1787918430", action: "ACCEPT", "log-status": "OK",
  };
  const search = async (records: unknown[], args?: Json): Promise<Json[]> =>
    (await ask("flow-logs.jsonl", lines(...records), "network_search", args)).records;
  const complete = {
    ...UNKNOWN_SCOPE,
    original,
    start: "2026-08-28T12:00:00.000Z", end: "2026-08-28T12:00:30.000Z", interfaceId: "eni-example", srcAddr: "192.0.2.10",
    dstAddr: "203.0.113.20", srcPort: 50000, dstPort: 443, protocol: "6", packets: 5, bytes: 300, action: "ACCEPT", logStatus: "OK",
  };

  it("hold every field in the AWS shape, from text and from numbers", async () => {
    const names = ["srcport", "dstport", "protocol", "packets", "bytes", "start", "end"];
    const asNumbers = { ...flow, ...Object.fromEntries(names.map((name) => [name, Number(flow[name])])) };
    expect(await search([flow, asNumbers])).toEqual([{ ...complete, record: flow }, { ...complete, record: asNumbers }]);
  });

  it("name a missing value in the same way when it was written as - and when it was left out", async () => {
    const dashes = { ...Object.fromEntries(Object.keys(flow).map((name) => [name, "-"])), start: flow.start };
    const answers = await search([dashes, { start: flow.start }]);
    const names = Object.keys(complete).filter((name) => !["scope", "scopeStatus", "original", "start"].includes(name));
    const gaps = { ...UNKNOWN_SCOPE, ...lacks(...names) };
    expect(answers.map((r) => without(r, "record", "original", "start"))).toEqual([gaps, gaps]);
  });

  it("find - only where the record holds it", async () => {
    const absent = without(flow, "srcaddr", "dstaddr");
    const [noSource, noTarget] = [{ ...flow, srcaddr: "-" }, { ...flow, dstaddr: "-" }];
    const all = [flow, absent, noSource, noTarget];
    for (const args of [{ sourceIP: "-" }, { contains: "-" }]) {
      expect((await search(all, args)).map((r) => r.record), JSON.stringify(args)).toEqual([noSource, noTarget]);
    }
    expect((await search(all, { contains: NOT_PROVIDED }))).toEqual([]);
    expect((await search(all, { contains: "  443" })).map((r) => r.record)).toEqual([absent]);
  });

  it("keep other texts for the action, the protocol and the addresses", async () => {
    const [answer] = await search([{ ...flow, action: "Allowed", protocol: "06", srcaddr: "a", dstaddr: "b" }]);
    expect(answer).toMatchObject({ action: "Allowed", protocol: "06", srcAddr: "a", dstAddr: "b" });
  });

  it("filter by action without regard to case, and not by a text that only looks like one", async () => {
    const all = ["ACCEPT", "REJECT", "accept", "Allowed", "-"].map((action) => ({ ...flow, action }));
    expect((await search(all, { action: "ACCEPT" })).map((r) => r.action)).toEqual(["ACCEPT", "accept"]);
    expect((await search(all, { action: "REJECT" })).map((r) => r.action)).toEqual(["REJECT"]);
  });

  it("return a time that was written as a date as it was written", async () => {
    const dates = { ...flow, start: "2026-08-28T12:00:00Z", end: "2026-08-28T12:00:30Z" };
    expect((await search([dates], { since: "2026-08-28", until: "2026-08-28" }))[0]).toMatchObject({ start: dates.start, end: dates.end });
    expect((await search([{ ...flow, end: "later" }]))[0].end).toBe("later");
  });

  it("skip lines that are no JSON object (20261227-aws-normalizers/AC-9)", async () => {
    expect(await search(["null", "42", flow])).toHaveLength(1);
  });

  describe("that changed with the conversion (20261227-aws-normalizers/AC-9)", () => {
    it("do not show null, blank text and true/false as 0 or 1970", async () => {
      for (const value of [null, "", " ", true]) {
        const [answer] = await search([{ ...flow, srcport: value, dstport: value, packets: value, bytes: value, start: value, end: value }]);
        const [number, time] = value ? [NOT_READABLE, String(value)] : [NOT_PROVIDED, NOT_PROVIDED];
        expect(answer).toMatchObject({ srcPort: number, dstPort: number, packets: number, bytes: number, start: time, end: time });
      }
      expect(await search([{ ...flow, start: null }], SINCE)).toEqual([]);
    });

    it("show a port or a count that cannot be right as unreadable", async () => {
      const [answer] = await search([{ ...flow, srcport: "-1", dstport: "65536", packets: "1.5", bytes: ["300"], srcaddr: ["a"] }]);
      expect(answer).toMatchObject({
        srcPort: NOT_READABLE, dstPort: NOT_READABLE, packets: NOT_READABLE, bytes: NOT_READABLE, srcAddr: NOT_READABLE,
      });
    });

    it("return a record whose time is beyond the range of dates", async () => {
      const far = { ...flow, start: "99999999999999", end: "99999999999999" };
      const answers = await search([flow, far]);
      expect(answers.map((r) => [r.start, r.end])).toEqual([[complete.start, complete.end], [far.start, far.end]]);
      expect(await search([flow, far], SINCE)).toHaveLength(1);
    });
  });
});

describe("S3 access answers (20261227-aws-normalizers/AC-7, 20261227-aws-normalizers/AC-8)", () => {
  const request: Json = {
    bucket: "examplebucket-", time: "[28/Aug/2026:12:00:00 +0000]", remote_ip: "198.51.100.10", requester: "alex",
    operation: "REST.GET.OBJECT", key: "report.csv", http_status: "403", error_code: "AccessDenied", bytes_sent: "300", user_agent: "example-agent",
  };
  const search = async (records: unknown[], args?: Json): Promise<Json[]> =>
    (await ask("s3-access.jsonl", lines(...records), "data_access_search", args)).records;

  it("hold every field in the AWS shape, from text and from numbers", async () => {
    const numbers = { ...request, http_status: 403, bytes_sent: 300 };
    const complete = {
      ...UNKNOWN_SCOPE,
      original,
      time: "2026-08-28T12:00:00Z", bucket: "examplebucket", remoteIp: "198.51.100.10", requester: "alex", operation: "REST.GET.OBJECT",
      key: "report.csv", httpStatus: "403", errorCode: "AccessDenied", bytesSent: 300, userAgent: "example-agent",
    };
    expect(await search([request, numbers])).toEqual([{ ...complete, record: request }, { ...complete, record: numbers }]);
  });

  it("name a missing value in the same way when it was written as - and when it was left out", async () => {
    const dashes = { ...Object.fromEntries(Object.keys(request).map((name) => [name, "-"])), time: request.time };
    const answers = await search([dashes, { time: request.time }]);
    const gaps = { ...UNKNOWN_SCOPE, ...lacks("bucket", "remoteIp", "requester", "operation", "httpStatus", "userAgent"), errorCode: null, bytesSent: null };
    expect(answers.map((r) => without(r, "record", "original", "time"))).toEqual([
      { ...gaps, key: "-" },
      { ...gaps, key: "" },
    ]);
  });

  it("find - only where the record holds it", async () => {
    const plain: Json = { ...request, bucket: "b" };
    const absent = without(plain, "remote_ip", "key", "operation");
    const [noAddress, noKey, noOperation, noBucket] = ["remote_ip", "key", "operation", "bucket"].map((name) => ({ ...plain, [name]: "-" }));
    const all = [plain, absent, noAddress, noKey, noOperation, noBucket];
    expect((await search(all, { sourceIP: "-" })).map((r) => r.record)).toEqual([noAddress]);
    expect((await search(all, { contains: "-" })).map((r) => r.record)).toEqual([noKey, noOperation]);
    expect(await search(all, { contains: NOT_PROVIDED })).toEqual([]);
    expect((await search(all, { contains: " report.csv" })).map((r) => r.record)).toEqual(all.filter((r) => r.key === "report.csv"));
  });

  it("find errors by the error code, not by the HTTP status", async () => {
    const all = [request, { ...request, error_code: "-" }, without(request, "error_code"), { ...request, http_status: "200" }];
    expect((await search(all, { errorsOnly: true })).map((r) => r.httpStatus)).toEqual(["403", "200"]);
  });

  it("keep the status and the bytes when the status is no number", async () => {
    for (const http_status of ["abc", "0403"]) {
      expect((await search([{ ...request, http_status }]))[0]).toMatchObject({ httpStatus: http_status, bytesSent: 300 });
    }
    expect((await search([{ ...request, http_status: "-" }]))[0]).toMatchObject({ httpStatus: NOT_PROVIDED, bytesSent: 300 });
  });

  it("return a time that cannot be read, and find it by no time filter", async () => {
    const times = ["not-a-time", "[28/Aug/2026:99:00:00 +0000]", "[30/Feb/2026:12:00:00 +0000]"];
    const records = times.map((time) => ({ ...request, time }));
    expect((await search(records)).map((r) => r.time)).toEqual(["not-a-time", times[1], "2026-02-30T12:00:00Z"]);
    expect((await search(records, SINCE)).map((r) => r.time)).toEqual(["2026-02-30T12:00:00Z"]);
  });

  it("skip lines that are no JSON object (20261227-aws-normalizers/AC-9)", async () => {
    expect(await search(["null", "42", request])).toHaveLength(1);
  });

  describe("that changed with the conversion (20261227-aws-normalizers/AC-9)", () => {
    it("do not read an unknown month as January", async () => {
      const time = "[28/Foo/2026:12:00:00 +0000]";
      expect((await search([{ ...request, time }]))[0].time).toBe(time);
      expect(await search([{ ...request, time }], SINCE)).toEqual([]);
    });

    it("show null, blank text, a list or a part of a number as missing", async () => {
      for (const bytes_sent of [null, "", " ", true, [300], "1.5"]) {
        expect((await search([{ ...request, bytes_sent }]))[0].bytesSent).toBeNull();
        expect((await search([{ ...request, bytes_sent, http_status: "-" }]))[0].bytesSent).toBeNull();
      }
      expect((await search([{ ...request, http_status: [403], key: { a: 1 } }]))[0]).toMatchObject({ httpStatus: NOT_READABLE, key: "" });
    });
  });
});

describe("finding answers (20261227-aws-normalizers/AC-7, 20261227-aws-normalizers/AC-8)", () => {
  const finding: Json = {
    AccountId: "111122223333", Region: "us-east-1", Id: "1", Type: "Recon:EC2/Portscan", Severity: 5.5, Title: "Example title",
    Description: "Example description", CreatedAt: "2026-08-28T12:00:00Z", UpdatedAt: "2026-08-28T13:00:00Z",
    Resource: { ResourceType: "Instance", InstanceDetails: { InstanceId: "i-example" } },
  };
  const list = (records: unknown[], args?: Json) => ask("findings.json", JSON.stringify(records), "list_findings", args);
  const search = async (records: unknown[], args?: Json): Promise<Json[]> => (await list(records, args)).findings;
  const ids = async (records: unknown[], args?: Json) => (await search(records, args)).map((f) => f.id);

  it("hold every field in the AWS shape", async () => {
    expect(await search([finding])).toEqual([
      {
        ...ACCOUNT_SCOPE,
        original,
        id: "1", type: "Recon:EC2/Portscan", severity: "Medium", vendorScore: 5.5, title: "Example title", description: "Example description",
        region: "us-east-1", resource: "Instance", createdAt: "2026-08-28T12:00:00Z", notShown: ["UpdatedAt", "Resource"], record: finding,
      },
    ]);
  });

  it("read the names in lower case first", async () => {
    const lower = {
      id: "2", type: "lower type", severity: "8", title: "lower title", description: "lower description", region: "us-west-2",
      resource: "AccessKey", createdAt: "2026-08-27T12:00:00Z",
    };
    const [answer] = await search([{ ...finding, ...lower }]);
    expect(without(answer, "record", "original", "notShown")).toEqual({ ...ACCOUNT_SCOPE, ...lower, severity: "High", vendorScore: 8 });
  });

  it("name the gaps of the finding", async () => {
    // Without a time as well, so this also shows that such a finding is returned.
    expect(await search([{}])).toEqual([
      { ...UNKNOWN_SCOPE, original, severity: "Unknown", ...lacks("id", "type", "vendorScore", "title", "description", "region", "resource", "createdAt"), record: {} },
    ]);
  });

  it("come with the highest level first, then the highest score, and in the order of the file for the same score (20261227-neutral-tools/AC-18)", async () => {
    const all = [["a", 7.2], ["b", 8.5], ["c", 7.2], ["d", undefined], ["e", 9]].map(([Id, Severity]) => ({ ...finding, Id, Severity }));
    expect(await ids(all)).toEqual(["e", "b", "a", "c", "d"]);
    expect(await ids(all, { limit: 2 })).toEqual(["e", "b"]);
    expect((await search(all)).map((f) => f.severity)).toEqual(["Critical", "High", "High", "High", "Unknown"]);
  });

  // 20261227-neutral-tools/AC-17
  it("of a level and above are kept, and those of unknown severity that this left out are counted", async () => {
    const all = [["a", 2], ["b", 5], ["c", 8], ["d", 9.5], ["e", 0.5], ["f", undefined]].map(([Id, Severity]) => ({ ...finding, Id, Severity }));
    const kept = async (args: Json) => {
      const { findings, unknownSeverityLeftOut } = await list(all, args);
      return [findings.map((f: Json) => f.id).join(""), unknownSeverityLeftOut];
    };
    expect(await kept({ minSeverity: "Informational" })).toEqual(["dcba", 2]);
    expect(await kept({ minSeverity: "Low" })).toEqual(["dcba", 2]);
    expect(await kept({ minSeverity: "Medium" })).toEqual(["dcb", 2]);
    expect(await kept({ minSeverity: "High" })).toEqual(["dc", 2]);
    expect(await kept({ minSeverity: "Critical" })).toEqual(["d", 2]);
    expect(await kept({ minSeverity: "Fatal" })).toEqual(["", 2]);
    // Only what this filter left out is counted, and nothing is said when it left out none.
    expect(await kept({ minSeverity: "High", contains: "no such text" })).toEqual(["", undefined]);
    expect(await kept({})).toEqual(["dcbaef", undefined]);
    expect((await list(all, { minSeverity: "Unknown" })).error).toContain("minSeverity");
    expect((await list(all, { minSeverity: 8 })).error).toContain("minSeverity");
  });

  // 20261227-neutral-tools/AC-16
  it("keep a score below the first level, whose level is unknown", async () => {
    const [answer] = await search([{ ...finding, Severity: 0.5 }]);
    expect(answer).toMatchObject({ severity: "Unknown", vendorScore: 0.5 });
    expect(answer).not.toHaveProperty("notProvided");
  });

  it("count the findings of the region in `total`, before the other filters and the limit", async () => {
    const all = [finding, { ...finding, Id: "2" }, { ...finding, Id: "3", Region: "us-west-2" }];
    const counts = async (args: Json) => {
      const { total, count } = await list(all, args);
      return [total, count];
    };
    expect(await counts({})).toEqual([3, 3]);
    expect(await counts({ region: "us-east-1" })).toEqual([2, 2]);
    expect(await counts({ region: "us-east-1", type: "none" })).toEqual([2, 0]);
    expect(await counts({ limit: 1 })).toEqual([3, 1]);
  });

  it("stop at 40 without a limit", async () => {
    const { total, count } = await list(Array(101).fill(finding));
    expect([total, count]).toEqual([101, 40]);
  });

  it("find a part of the type, the title, the description or the resource, in any case", async () => {
    const all = [finding, { ...finding, Id: "2", Type: "x", Title: "y", Description: "z", Resource: { ResourceType: "AccessKey" } }];
    for (const args of [{ type: "PORTSCAN" }, { resourceType: "INSTANCE" }, { contains: "Portscan EXAMPLE title example d" }]) {
      expect(await ids(all, args), JSON.stringify(args)).toEqual(["1"]);
    }
    expect(await ids(all, { contains: "x y z" })).toEqual(["2"]);
  });

  it("do not find the words that stand for a gap", async () => {
    const gaps = { ...without(finding, "Resource"), Id: undefined };
    for (const args of [{ contains: NOT_PROVIDED }, { type: NOT_PROVIDED }, { resourceType: NOT_PROVIDED }]) {
      expect(await search([gaps], args)).toEqual([]);
    }
    // The words are the same for both, and the list tells them apart.
    const found = await search([gaps, { ...finding, Id: NOT_PROVIDED }]);
    expect(found.map((f) => [f.id, f.notProvided])).toEqual([[NOT_PROVIDED, ["id", "resource"]], [NOT_PROVIDED, undefined]]);
  });

  it("return the creation time as it was written, also when it cannot be read", async () => {
    const times = ["2026-08-28T14:00:00+02:00", "not-a-time"];
    const answers = await search(times.map((CreatedAt) => ({ ...finding, CreatedAt })));
    expect(answers.map((f) => f.createdAt)).toEqual(times);
  });

  it.each(["{ secret", '{"secret": 1}', "null", ""])("fail for the file %j, without quoting it", async (content) => {
    const { error } = await ask("findings.json", content, "list_findings");
    expect(error).toBe("findings.json is not a valid JSON list.");
  });

  describe("that changed with the conversion (20261227-aws-normalizers/AC-9)", () => {
    it("skip an item that is no object", async () => {
      const { total, findings } = await list([null, 42, "text", [finding], finding]);
      expect([total, findings.map((f: Json) => f.id)]).toEqual([1, ["1"]]);
    });

    it("use the usual name when the name in lower case is empty or cannot be read", async () => {
      for (const gap of ["", ["a"], {}]) {
        const lower = { id: gap, type: gap, severity: gap, title: gap, description: gap, region: gap, resource: gap };
        const [answer] = await search([{ ...finding, ...lower }]);
        expect(without(answer, "record", "original", "notShown"), JSON.stringify(gap)).toEqual({
          ...ACCOUNT_SCOPE, id: "1", type: "Recon:EC2/Portscan", severity: "Medium", vendorScore: 5.5, title: "Example title", description: "Example description",
          region: "us-east-1", resource: "Instance", createdAt: "2026-08-28T12:00:00Z",
        });
      }
    });

    it("show a score that is no number as unreadable", async () => {
      for (const Severity of ["high", true, [5], {}]) expect((await search([{ ...finding, Severity }]))[0]).toMatchObject({ severity: "Unknown", vendorScore: NOT_READABLE, notReadable: ["vendorScore"] });
    });

    it("treat a list or an object as unreadable, empty text as missing, and a number as text", async () => {
      const broken = { ...finding, Title: ["a"], Description: {}, CreatedAt: ["2026"], Resource: { ResourceType: "" } };
      expect((await search([broken]))[0]).toMatchObject({
        title: NOT_READABLE, description: NOT_READABLE, createdAt: NOT_READABLE, resource: NOT_PROVIDED,
      });
      expect((await search([{ ...finding, CreatedAt: 2026, resource: 7 }]))[0]).toMatchObject({ createdAt: "2026", resource: "7" });
    });
  });
});

describe("a fault in a normalizer (20261227-aws-normalizers/AC-5)", () => {
  it("stops the search, and names the line without quoting it", () => {
    const folder = folderWith("cloudtrail-mgmt.jsonl", lines("{broken", { secret: "hunter2" }));
    const broken = { ...CLOUDTRAIL, normalizer: { convert: () => { throw new Error("hunter2"); } } };
    let message = "";
    try {
      loadLines(join(folder, "cloudtrail-mgmt.jsonl"), broken);
    } catch (error) {
      message = String(error);
    }
    expect(message).toContain("cloudtrail-mgmt.jsonl, line 2: the record could not be converted");
    expect(message).not.toContain("hunter2");
  });
});
