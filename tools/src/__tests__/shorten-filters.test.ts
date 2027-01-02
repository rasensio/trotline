/** Shortening changes only what an event shows. Filters, order, groups and the original use the whole value. */

import { afterAll, describe, expect, it } from "vitest";
import { rmSync } from "node:fs";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { runQueries } from "../../../evaluation/reference-results.js";
import { withServer, type Ask } from "./ask.js";
import type { Json } from "./aws-convert.js";
import { writeBundle } from "./manifest-evidence.js";
import { PASSWORD } from "./secret-examples.js";

// 20270101-very-long-values/AC-12, 20270101-very-long-values/AC-13, 20270101-very-long-values/AC-14
const ac = (...numbers: number[]) => numbers.map((n) => `20270101-very-long-values/AC-${n}`).join(", ");
const TIME = "2026-08-28T12:00:00Z";
/** Only the last word tells two of them apart. */
const long = (end: string) => `${"start ".repeat(1000)}${end}`;

const folders: string[] = [];
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));

function bundle(files: Record<string, string>): LocalBundleBackend {
  const folder = writeBundle(files);
  folders.push(folder);
  return new LocalBundleBackend(folder);
}
const lines = (...records: Json[]) => records.map((record) => JSON.stringify(record)).join("\n");

const call = (end: string, more: Json = {}): Json => ({
  eventTime: TIME, eventName: long(end), eventSource: long(end), awsRegion: long(end), sourceIPAddress: long(end), userAgent: long(end), userIdentity: { arn: long(end) }, ...more,
});
const evidence = () =>
  bundle({
    "cloudtrail-mgmt.jsonl": lines(call("north"), call("south")),
    "dns-queries.jsonl": lines(...["north", "south"].map((end) => ({ query_timestamp: TIME, query_name: long(end), srcaddr: long(end), srcids: { instance: long(end) } }))),
    "flow-logs.jsonl": lines(...["north", "south"].map((end) => ({ start: 1787918400, srcaddr: long(end), dstaddr: "192.0.2.1", dstport: 443, action: long(end) }))),
    "s3-access.jsonl": lines(...["north", "south"].map((end) => ({ time: "[28/Aug/2026:12:00:00 +0000]", bucket: "b", key: long(end), remote_ip: long(end), operation: "GET" }))),
    "findings.json": JSON.stringify(["north", "south"].map((end) => ({ Id: end, Type: long(end), Severity: 5, Title: "t", Description: long(end), Region: long(end), Resource: { ResourceType: long(end) }, CreatedAt: TIME }))),
  });

const found = async (ask: Ask, tool: string, args: Json): Promise<Json[]> => {
  const { events, records, findings } = JSON.parse(await ask(tool, args));
  return events ?? records ?? findings;
};

describe("a filter", () => {
  const CONTAINS = ["evidence_search", "list_findings", "dns_search", "network_search", "data_access_search"];

  it.each(CONTAINS)(`\`contains\` of %s finds a text that is only in the part left out (${ac(13)})`, async (tool) => {
    await withServer(evidence(), async (ask) => {
      const all = await found(ask, tool, {});
      const north = await found(ask, tool, { contains: "north" });
      expect(north.length).toBeGreaterThan(0);
      expect(north).toHaveLength(all.length / 2);
      for (const event of north) {
        expect(event.shortened.length).toBeGreaterThan(0);
        expect(JSON.stringify(event)).not.toContain(long("north").slice(-20));
      }
      expect(await found(ask, tool, { contains: "east" })).toEqual([]);
    });
  });

  it.each([
    ["evidence_search", "operation", "operation"], ["evidence_search", "service", "service"], ["evidence_search", "region", "region"], ["evidence_search", "sourceIP", "sourceIP"],
    ["list_findings", "region", "region"], ["dns_search", "sourceIP", "srcAddr"], ["network_search", "sourceIP", "srcAddr"],
    ["data_access_search", "sourceIP", "remoteIp"],
  ])(`of %s for the exact %s finds a value that is given whole, and not by its shown part (${ac(13)})`, async (tool, filter, field) => {
    await withServer(evidence(), async (ask) => {
      const whole = await found(ask, tool, { [filter]: long("north") });
      expect(whole.length).toBeGreaterThan(0);
      const all = await found(ask, tool, {});
      expect(whole.length).toBeLessThan(all.length);
      const [{ [field]: shown, shortened }] = whole;
      expect(shortened).toContainEqual({ field, length: long("north").length });
      expect(await found(ask, tool, { [filter]: shown })).toEqual([]);
      expect(await found(ask, tool, { [filter]: shown.replace("[shortened] ", "") })).toEqual([]);
    });
  });
});

describe("the order and the groups", () => {
  it(`are as without shortening (${ac(13)})`, async () => {
    // The level and the score come from the record, and the times too. The long values do not move an event.
    const times = ["12:00:03", "12:00:01", "12:00:02"];
    const calls = (agent: (i: number) => string) => bundle({ "cloudtrail-mgmt.jsonl": lines(...times.map((time, i) => ({ eventTime: `2026-08-28T${time}Z`, eventName: `Call${i}`, userAgent: agent(i) }))) });
    const order = (backend: LocalBundleBackend) => withServer(backend, async (ask) => (await found(ask, "evidence_search", {})).map(({ operation }) => operation));
    expect(await order(calls((i) => long(String(i))))).toEqual(await order(calls(String)));
    expect(await order(calls((i) => long(String(i))))).toEqual(["Call1", "Call2", "Call0"]);
  });

  it.each(["operation", "actor", "sourceIP", "region", "service"])(`of evidence_aggregate by %s tell apart two values that differ only in the part left out (${ac(13)})`, async (mode) => {
    const backend = bundle({ "cloudtrail-mgmt.jsonl": lines(call("north"), call("south"), call("south", { eventTime: "2026-08-28T12:00:01Z" })) });
    const { buckets } = JSON.parse(await withServer(backend, (ask) => ask("evidence_aggregate", { mode })));
    expect(buckets.map(({ key, count }: Json) => [key, count])).toEqual([[long("south"), 2], [long("north"), 1]]);
  });
});

describe("get_original", () => {
  it(`returns the whole record of an event with a shortened value, except for known secrets (${ac(14)})`, async () => {
    const record = (password: string) => JSON.stringify(call("north", { recipientAccountId: long("account"), userAgent: `${long("north")} password=${password} ${long("end")}` }));
    await withServer(bundle({ "cloudtrail-mgmt.jsonl": record(PASSWORD) }), async (ask) => {
      const [event] = await found(ask, "evidence_search", {});
      expect(event.shortened).toContainEqual({ field: "scope.id", length: long("account").length });
      const answer = JSON.parse(await ask("get_original", { id: event.original.id }));
      expect(answer.original).toBe(record("[hidden: password or secret]"));
      expect(answer.scope.id).toBe(long("account"));
      expect(answer.hiddenSecrets).toEqual({ "password or secret": 1 });
    });
  });
});

describe("the stored answers", () => {
  it(`hold no shortened value, so none of them changed (${ac(12)})`, async () => {
    // reference-results.test.ts compares each of them with its file.
    const answers = [...(await runQueries()).values()];
    expect(answers.length).toBeGreaterThan(0);
    for (const answer of answers) expect(answer).not.toMatch(/"shortened"|\[shortened\]/);
  });
});
