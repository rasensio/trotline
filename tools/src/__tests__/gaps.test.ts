/**
 * Every returned field that can have a gap: with each form of a missing value, with a value
 * that cannot be read, and with a log that holds the words for a gap. An MCP client asks.
 */

import { afterAll, describe, expect, it } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { registerTools } from "../tools.js";
import { NOT_PROVIDED, without, type Json } from "./aws-convert.js";
import { withRecords } from "./originals.js";

const NOT_READABLE = "not readable";
const ac = (...numbers: number[]) => numbers.map((n) => `20261227-evidence-honesty/AC-${n}`).join(", ");

const folders: string[] = [];
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));

interface Log {
  tool: string;
  file: string;
  list: string;
  /** "-" stands for a missing value. */
  dash: boolean;
  /** A record without a gap. */
  complete: Json;
  /** Returned field -> every place in the record that can hold it. */
  fields: Record<string, string[]>;
  /** The fields that hold a time. */
  times: string[];
  /** Fields that take no text, or not any text: a value that cannot be read. */
  unreadable: Record<string, unknown>;
}

const logs: Log[] = [
  {
    tool: "evidence_search", file: "cloudtrail-mgmt.jsonl", list: "events", dash: false,
    complete: {
      eventTime: "2026-08-28T12:00:00Z", eventSource: "ec2.amazonaws.com", eventName: "RunInstances", awsRegion: "us-east-1",
      sourceIPAddress: "198.51.100.10", userAgent: "example-agent", eventCategory: "Data", readOnly: false,
      recipientAccountId: "111122223333",
      userIdentity: {
        arn: "arn:aws:iam::111122223333:user/alex", userName: "alex", principalId: "EXAMPLEID", type: "IAMUser",
        sessionContext: { sessionIssuer: { arn: "arn:aws:iam::111122223333:role/example", userName: "example" } },
      },
    },
    fields: {
      eventTime: ["eventTime"], service: ["eventSource"], operation: ["eventName"], region: ["awsRegion"],
      sourceIP: ["sourceIPAddress"], userAgent: ["userAgent"], eventCategory: ["eventCategory"], readOnly: ["readOnly"],
      actor: [
        "userIdentity.arn", "userIdentity.userName", "userIdentity.sessionContext.sessionIssuer.arn",
        "userIdentity.sessionContext.sessionIssuer.userName", "userIdentity.principalId", "userIdentity.type",
      ],
      recipientAccountId: ["recipientAccountId"],
    },
    times: ["eventTime"],
    unreadable: { readOnly: "true" },
  },
  {
    tool: "list_findings", file: "findings.json", list: "findings", dash: false,
    complete: {
      Id: "1", Type: "Recon:EC2/Portscan", Severity: 5.5, Title: "Example title", Description: "Example description",
      Region: "us-east-1", CreatedAt: "2026-08-28T12:00:00Z", UpdatedAt: "2026-08-28T12:00:00Z", Resource: { ResourceType: "Instance" },
    },
    fields: {
      id: ["id", "Id"], type: ["type", "Type"], vendorScore: ["severity", "Severity"], title: ["title", "Title"],
      description: ["description", "Description"], region: ["region", "Region"], resource: ["resource", "Resource.ResourceType"],
      createdAt: ["createdAt", "CreatedAt"],
    },
    times: ["createdAt"],
    unreadable: { vendorScore: "high" },
  },
  {
    tool: "dns_search", file: "dns-queries.jsonl", list: "records", dash: false,
    complete: {
      query_timestamp: "2026-08-28T12:00:00Z", query_name: "example.com.", query_type: "A", rcode: "NOERROR", srcaddr: "192.0.2.10",
      region: "us-east-1", srcids: { instance: "i-example" },
    },
    fields: {
      queryTimestamp: ["query_timestamp"], queryName: ["query_name"], queryType: ["query_type"], rcode: ["rcode"], srcAddr: ["srcaddr"],
      region: ["region"],
    },
    times: ["queryTimestamp"],
    unreadable: {},
  },
  {
    tool: "network_search", file: "flow-logs.jsonl", list: "records", dash: true,
    complete: {
      "interface-id": "eni-example", srcaddr: "192.0.2.10", dstaddr: "203.0.113.20", srcport: "50000", dstport: "443", protocol: "6",
      packets: "5", bytes: "300", start: "1787918400", end: "1787918430", action: "ACCEPT", "log-status": "OK",
    },
    fields: {
      start: ["start"], end: ["end"], interfaceId: ["interface-id"], srcAddr: ["srcaddr"], dstAddr: ["dstaddr"], srcPort: ["srcport"],
      dstPort: ["dstport"], protocol: ["protocol"], packets: ["packets"], bytes: ["bytes"], action: ["action"], logStatus: ["log-status"],
    },
    times: ["start", "end"],
    unreadable: { srcPort: "70000", dstPort: "-1", packets: "1.5", bytes: "many" },
  },
  {
    tool: "data_access_search", file: "s3-access.jsonl", list: "records", dash: true,
    complete: {
      bucket: "examplebucket", time: "[28/Aug/2026:12:00:00 +0000]", remote_ip: "198.51.100.10", requester: "alex",
      operation: "REST.GET.OBJECT", key: "report.csv", http_status: "200", error_code: "-", bytes_sent: "300", user_agent: "example-agent",
    },
    fields: {
      time: ["time"], bucket: ["bucket"], remoteIp: ["remote_ip"], requester: ["requester"], operation: ["operation"],
      httpStatus: ["http_status"], userAgent: ["user_agent"],
    },
    times: ["time"],
    unreadable: {},
  },
];

/** The answer for these records, in their order. */
async function search({ tool, file, list }: Log, records: Json[]): Promise<Json[]> {
  const folder = mkdtempSync(join(tmpdir(), "gaps-"));
  folders.push(folder);
  writeFileSync(join(folder, file), file.endsWith(".json") ? JSON.stringify(records) : records.map((r) => JSON.stringify(r)).join("\n"));
  const server = new McpServer({ name: "gaps", version: "1.0.0" });
  registerTools(server, new LocalBundleBackend(folder));
  const client = new Client({ name: "gaps", version: "1.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  await client.connect(clientSide);
  const result = await client.callTool({ name: tool, arguments: {} });
  const answers = (await withRecords(client, JSON.parse((result.content as { text: string }[])[0].text)))[list] as Json[];
  await client.close();
  // Some answers are sorted, so put them in the order of the records.
  return records.map((record) => answers.find((a) => JSON.stringify(a.record) === JSON.stringify(record))!);
}

/** A copy with a value in one place. `undefined` removes the place. */
function put(record: Json, path: string, value: unknown): Json {
  const [name, ...rest] = path.split(".");
  return { ...record, [name]: rest.length ? put(record[name] ?? {}, rest.join("."), value) : value };
}
const putAll = (record: Json, paths: string[], value: unknown) => paths.reduce((r, path) => put(r, path, value), record);

const fields = logs.flatMap((log) => Object.keys(log.fields).map((name) => ({ tool: log.tool, name, log, places: log.fields[name] })));

describe("a returned field", () => {
  it("is checked for every field that the requirements list", () => {
    expect(fields).toHaveLength(10 + 8 + 6 + 12 + 7);
  });

  it.each(logs)(`has no gap in a complete record of $tool (${ac(6)})`, async (log) => {
    const [answer] = await search(log, [log.complete]);
    expect(answer).not.toHaveProperty("notProvided");
    expect(answer).not.toHaveProperty("notReadable");
    for (const name of Object.keys(log.fields)) expect([NOT_PROVIDED, NOT_READABLE, "", null, undefined]).not.toContain(answer[name]);
  });

  it.each(fields)(`$tool $name says when the source did not supply it (${ac(5, 6)})`, async ({ name, log, places }) => {
    const [before] = await search(log, [log.complete]);
    // JSON leaves out `undefined`.
    for (const gap of [undefined, null, "", ...(log.dash ? ["-"] : [])]) {
      const [answer] = await search(log, [JSON.parse(JSON.stringify(putAll(log.complete, places, gap)))]);
      expect(answer[name], JSON.stringify(gap)).toBe(NOT_PROVIDED);
      expect(answer.notProvided, JSON.stringify(gap)).toEqual([name]);
      expect(answer).not.toHaveProperty("notReadable");
      // Nothing else in the answer changes.
      // Only the scope does, when the missing field is what it comes from (20261227-typed-scopes/AC-4).
      const scope = name === "recipientAccountId" ? ["scope", "scopeStatus"] : [];
      // And the level, which comes from the score (20261227-neutral-tools/AC-16).
      const level = name === "vendorScore" ? ["severity"] : [];
      const rest = (a: Json) => without(a, name, "notProvided", "original", "record", "notShown", ...scope, ...level);
      expect(rest(answer)).toEqual(rest(before));
    }
  });

  it.each(fields)(`$tool $name says when it cannot be read (${ac(7)})`, async ({ name, log, places }) => {
    const values = [["a"], { a: 1 }, ...(name in log.unreadable ? [log.unreadable[name]] : [])];
    for (const value of values) {
      const [answer] = await search(log, [putAll(log.complete, places, value)]);
      expect(answer[name], JSON.stringify(value)).toBe(NOT_READABLE);
      expect(answer.notReadable, JSON.stringify(value)).toEqual([name]);
      expect(answer).not.toHaveProperty("notProvided");
    }
  });

  it.each(fields.filter(({ log, name }) => log.times.includes(name)))(
    `$tool $name returns a time that cannot be read as it was written (${ac(7, 18)})`,
    async ({ name, log, places }) => {
      for (const written of ["not-a-time", " ", "[28/Aug/2026:99:00:00 +0000]", NOT_PROVIDED]) {
        const [answer] = await search(log, [putAll(log.complete, places, written)]);
        expect(answer[name]).toBe(written);
        expect(answer.notReadable).toEqual([name]);
        expect(answer).not.toHaveProperty("notProvided");
      }
    },
  );

  it.each(fields.filter(({ log, name }) => !log.times.includes(name) && !(name in log.unreadable)))(
    `$tool $name is not listed when the log holds the words for a gap (${ac(6)})`,
    async ({ name, log, places }) => {
      for (const words of [NOT_PROVIDED, NOT_READABLE]) {
        const [answer] = await search(log, [putAll(log.complete, places, words)]);
        expect(answer[name]).toBe(words);
        expect(answer).not.toHaveProperty("notProvided");
        expect(answer).not.toHaveProperty("notReadable");
      }
    },
  );

  it.each(fields.filter(({ places }) => places.length > 1))(
    `$tool $name has no gap as long as one of its places has a value (${ac(5)})`,
    async ({ name, log, places }) => {
      const value = log.times.includes(name) ? "2026-08-27T12:00:00Z" : name === "vendorScore" ? 3 : "example";
      for (const place of places) {
        for (const gap of [null, "", ["a"]]) {
          const [answer] = await search(log, [put(putAll(log.complete, places, gap), place, value)]);
          expect(answer[name], place).toBe(value);
          expect(answer).not.toHaveProperty("notProvided");
          expect(answer).not.toHaveProperty("notReadable");
        }
      }
    },
  );
});

describe("the lists of gaps", () => {
  const [cloudTrail, findings, dns, flows, s3] = logs;

  it(`name every gap of a record, in the order of the fields (${ac(6)})`, async () => {
    const [answer] = await search(flows, [{ start: "later", srcport: "70000", srcaddr: "-" }]);
    expect(answer.notReadable).toEqual(["start", "srcPort"]);
    expect(answer.notProvided).toEqual(
      ["end", "interfaceId", "srcAddr", "dstAddr", "dstPort", "protocol", "packets", "bytes", "action", "logStatus"],
    );
  });

  it(`do not treat 0, false or a real "unknown" as a gap (${ac(5)})`, async () => {
    const [event] = await search(cloudTrail, [{ ...cloudTrail.complete, readOnly: false, userIdentity: { userName: "unknown" } }]);
    expect(event).toMatchObject({ readOnly: false, actor: "unknown" });
    const [finding] = await search(findings, [{ ...findings.complete, Severity: 0 }]);
    expect(finding.vendorScore).toBe(0);
    const [flow] = await search(flows, [{ ...flows.complete, srcport: "0", packets: 0, bytes: "0", protocol: 0 }]);
    expect(flow).toMatchObject({ srcPort: 0, packets: 0, bytes: 0, protocol: "0" });
    for (const answer of [event, finding, flow]) expect(answer).not.toHaveProperty("notProvided");
  });

  it(`treat - as a value in the logs that do not write it for a gap (${ac(5)})`, async () => {
    const [event] = await search(cloudTrail, [{ ...cloudTrail.complete, userAgent: "-" }]);
    const [query] = await search(dns, [{ ...dns.complete, rcode: "-" }]);
    expect([event.userAgent, query.rcode]).toEqual(["-", "-"]);
    for (const answer of [event, query]) expect(answer).not.toHaveProperty("notProvided");
  });

  it(`call a value unreadable when something else stands where its object should be (${ac(7)})`, async () => {
    for (const userIdentity of ["x", ["x"], 7, { sessionContext: "x" }]) {
      const [answer] = await search(cloudTrail, [{ ...cloudTrail.complete, userIdentity }]);
      expect(answer).toMatchObject({ actor: NOT_READABLE, notReadable: ["actor"] });
    }
    for (const userIdentity of [null, "", {}, { sessionContext: {} }, { sessionContext: { sessionIssuer: null } }]) {
      const [answer] = await search(cloudTrail, [{ ...cloudTrail.complete, userIdentity }]);
      expect(answer).toMatchObject({ actor: NOT_PROVIDED, notProvided: ["actor"] });
    }
  });

  it(`leave out the fields where an empty value is an answer (${ac(5)})`, async () => {
    const [event] = await search(cloudTrail, [cloudTrail.complete]);
    expect(event).toMatchObject({ errorCode: null, accessKeyId: null });
    const [query] = await search(dns, [without(dns.complete, "srcids")]);
    expect(query.srcInstance).toBeNull();
    const [request] = await search(s3, [{ ...s3.complete, key: "-", bytes_sent: "-" }]);
    expect(request).toMatchObject({ key: "-", bytesSent: null, errorCode: null });
    for (const answer of [event, query, request]) expect(answer).not.toHaveProperty("notProvided");
  });

  it(`return the DNS root name, which is no gap (${ac(5)})`, async () => {
    const [answer] = await search(dns, [{ ...dns.complete, query_name: "." }]);
    expect(answer.queryName).toBe(".");
    expect(answer).not.toHaveProperty("notProvided");
  });
});
