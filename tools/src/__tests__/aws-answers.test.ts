/**
 * What the tools answer from OCSF events for unusual AWS records that neither the sample
 * bundles nor fixtures/incomplete-bundle hold. An MCP client asks, as an agent does.
 *
 * Answers that changed with the conversion are the rows of docs/ocsf-aws-mapping.md, "Where
 * results would differ from today".
 */

import { afterAll, describe, expect, it } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { CLOUDTRAIL, loadLines } from "../backends/aws-records.js";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { registerTools } from "../tools.js";
import { NOT_PROVIDED, without, type Json } from "./aws-convert.js";

const folders: string[] = [];
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));

/** A folder with one file of evidence. */
function folderWith(file: string, content: string): string {
  const folder = mkdtempSync(join(tmpdir(), "aws-answers-"));
  folders.push(folder);
  writeFileSync(join(folder, file), content);
  return folder;
}

/** Ask a server that reads only this file. An error comes back as { error }. */
async function ask(file: string, content: string, tool: string, args: Json = {}): Promise<Json> {
  const server = new McpServer({ name: "aws-answers", version: "1.0.0" });
  registerTools(server, new LocalBundleBackend(folderWith(file, content)));
  const client = new Client({ name: "aws-answers", version: "1.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  await client.connect(clientSide);
  const result = await client.callTool({ name: tool, arguments: args });
  await client.close();
  const [{ text }] = result.content as { text: string }[];
  return result.isError ? { error: text } : JSON.parse(text);
}

const lines = (...records: unknown[]) => records.map((r) => (typeof r === "string" ? r : JSON.stringify(r))).join("\n");

const SINCE = { since: "1900-01-01" };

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
  const ids = async (records: Json[], args?: Json) => (await search(records, args)).map((e) => e.raw.eventID);
  const group = async (records: Json[], mode: string) =>
    (await ask("cloudtrail-mgmt.jsonl", lines(...records), "evidence_aggregate", { mode })).buckets;

  it("hold every field in the AWS shape", async () => {
    expect(await search([event])).toEqual([
      {
        eventTime: "2026-08-28T12:00:00Z",
        eventSource: "ec2.amazonaws.com",
        eventName: "RunInstances",
        awsRegion: "us-east-1",
        sourceIPAddress: "198.51.100.10",
        userAgent: "example-agent",
        eventCategory: "Data",
        readOnly: false,
        errorCode: "Refused",
        principal: "arn:aws:iam::111122223333:user/alex",
        accessKeyId: "AKIAEXAMPLE",
        recipientAccountId: "111122223333",
        raw: event,
      },
    ]);
  });

  it("skip lines that are no JSON object, and still hold the others (20261227-aws-normalizers/AC-9)", async () => {
    const { events, error } = await askEvents(lines("null", "42", '"text"', "[1]", "{broken", "", event));
    expect(error).toBeUndefined();
    expect(events.map((e: Json) => e.raw.eventID)).toEqual(["1"]);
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
      [{}, "unknown"],
    ];
    for (const [userIdentity, principal] of callers) {
      for (const kind of [signIn, event]) expect((await search([{ ...kind, userIdentity }]))[0].principal).toBe(principal);
    }
    const [answer] = await search([{ ...signIn, userIdentity: { accessKeyId: "key" } }]);
    expect(answer.accessKeyId).toBe("key");
  });

  it("tell a gap from a log that holds the same words", async () => {
    const same = {
      ...event, eventID: "2", eventName: NOT_PROVIDED, sourceIPAddress: NOT_PROVIDED, userIdentity: { userName: NOT_PROVIDED },
    };
    const gaps = { ...without(event, "eventName", "sourceIPAddress", "userIdentity"), eventID: "3" };
    for (const args of [{ contains: NOT_PROVIDED }, { principal: NOT_PROVIDED }, { eventName: NOT_PROVIDED }, { sourceIP: NOT_PROVIDED }]) {
      expect(await ids([event, same, gaps], args), JSON.stringify(args)).toEqual(["2"]);
    }
  });

  it("say whether a call reads by the class as well as the activity", async () => {
    // Update (2) of a user has the number of Read in API Activity.
    const update = { ...event, eventID: "2", eventSource: "iam.amazonaws.com", eventName: "UpdateUser" };
    const describe = { ...event, eventID: "3", eventName: "DescribeInstances", readOnly: true };
    const get = { ...event, eventID: "4", eventName: "GetObject", readOnly: true };
    const unknown = { ...update, eventID: "5", readOnly: undefined };
    const all = [event, update, describe, get, unknown];
    expect((await search(all)).map((e) => e.readOnly)).toEqual([false, false, true, true, null]);
    expect(await ids(all, { mutatingOnly: true })).toEqual(["1", "2", "5"]);
    expect(await ids(all, { mutatingOnly: false })).toEqual(["3", "4", "5"]);
  });

  it("leave failed sign-ins without an error code out of `errorsOnly`", async () => {
    const failed = {
      ...without(event, "errorCode"), eventID: "2", eventSource: "signin.amazonaws.com", eventName: "ConsoleLogin",
      responseElements: { ConsoleLogin: "Failure" },
    };
    expect(await ids([event, failed], { errorsOnly: true })).toEqual(["1"]);
  });

  it("find the name of a service in the place of an address", async () => {
    const service = { ...event, eventID: "2", sourceIPAddress: "config.amazonaws.com" };
    expect(await ids([event, service], { sourceIP: "config.amazonaws.com" })).toEqual(["2"]);
    expect(await group([event, service, service], "sourceIP")).toEqual([
      { key: "config.amazonaws.com", count: 2 },
      { key: "198.51.100.10", count: 1 },
    ]);
  });

  it("keep the order of the time as text, and the text itself", async () => {
    const at = (eventID: string, eventTime: string) => ({ ...event, eventID, eventTime });
    // As instants the order is 3, 2, 1.
    const records = [at("2", "2026-08-28T12:00:00.500Z"), at("1", "2026-08-28T11:59:00-04:00"), at("3", "2026-08-28T14:00:00+04:00")];
    const events = await search(records);
    expect(events.map((e) => [e.raw.eventID, e.eventTime])).toEqual([
      ["1", "2026-08-28T11:59:00-04:00"],
      ["2", "2026-08-28T12:00:00.500Z"],
      ["3", "2026-08-28T14:00:00+04:00"],
    ]);
    // A time filter compares instants.
    expect(await ids(records, { until: "2026-08-28T12:00:00Z" })).toEqual(["3"]);
  });

  it("take the account from the record, and then from the caller", async () => {
    const accountOf = async (...records: Json[]) => (await askEvents(lines(...records))).account;
    const other = { ...event, recipientAccountId: undefined, userIdentity: { arn: "arn:aws:iam::444455556666:user/robin" } };
    const third = { ...other, userIdentity: { ...other.userIdentity, accountId: "777788889999" } };
    expect(await accountOf(event)).toBe("111122223333");
    expect(await accountOf(event, other, other)).toBe("444455556666");
    expect(await accountOf(event, third, third)).toBe("777788889999");
    expect(await accountOf({ ...other, userIdentity: {} })).toBe("unknown");
    // A sign-in keeps the account in another place.
    expect(await accountOf({ ...other, eventSource: "signin.amazonaws.com", eventName: "ConsoleLogin" })).toBe("444455556666");
  });

  describe("that changed with the conversion (20261227-aws-normalizers/AC-9)", () => {
    it("return an event whose time is not text, without a usable time", async () => {
      const records = [event, { ...event, eventID: "2", eventTime: 2026 }, { ...event, eventID: "3", eventTime: ["2026"] }];
      const events = await search(records);
      expect(events.map((e) => [e.raw.eventID, e.eventTime])).toEqual([["3", ""], ["2", "2026"], ["1", event.eventTime]]);
      expect(await ids(records, SINCE)).toEqual(["1"]);
    });

    it("treat a list or an object as missing, and a number as text", async () => {
      const [list] = await search([{ ...event, eventName: ["a"], awsRegion: {}, userAgent: [], errorCode: {}, recipientAccountId: ["1"] }]);
      expect(list).toMatchObject({ eventName: "", awsRegion: "", userAgent: "", errorCode: null, recipientAccountId: null });
      const [numbers] = await search([{ ...event, eventName: 42, errorCode: 403, eventCategory: 1, userIdentity: { userName: 7 } }]);
      expect(numbers).toMatchObject({ eventName: "42", errorCode: "403", eventCategory: "1", principal: "7" });
    });

    it("treat empty text as missing", async () => {
      const userIdentity = { arn: "", userName: "alex", accessKeyId: "" };
      const [answer] = await search([{ ...event, errorCode: "", recipientAccountId: "", eventCategory: "", userIdentity }]);
      expect(answer).toMatchObject({
        errorCode: null, recipientAccountId: null, eventCategory: "Management", principal: "alex", accessKeyId: null,
      });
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
