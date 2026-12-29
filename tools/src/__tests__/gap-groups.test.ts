/** Grouping events without a value, and finding them by the key of their group. */

import { afterAll, describe, expect, it } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import type { AggregationMode, EventQuery } from "../types.js";
import { NOT_PROVIDED, type Json } from "./aws-convert.js";

const NOT_READABLE = "not readable";
const ac = (...numbers: number[]) => numbers.map((n) => `20261227-evidence-honesty/AC-${n}`).join(", ");

const folders: string[] = [];
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));

function backendWith(file: string, records: Json[]): LocalBundleBackend {
  const folder = mkdtempSync(join(tmpdir(), "gap-groups-"));
  folders.push(folder);
  writeFileSync(join(folder, file), file.endsWith(".json") ? JSON.stringify(records) : records.map((r) => JSON.stringify(r)).join("\n"));
  return new LocalBundleBackend(folder);
}

const event = {
  eventTime: "2026-08-28T12:00:00Z", eventSource: "ec2.amazonaws.com", eventName: "RunInstances", awsRegion: "us-east-1",
  sourceIPAddress: "198.51.100.10", userIdentity: { userName: "alex" },
};

/** Grouping mode, which is also the filter -> the field of the record, and a value for it. */
const MODES: [AggregationMode, string, (value: unknown) => unknown][] = [
  ["eventName", "eventName", (value) => value],
  ["eventSource", "eventSource", (value) => value],
  ["region", "awsRegion", (value) => value],
  ["sourceIP", "sourceIPAddress", (value) => value],
  ["principal", "userIdentity", (value) => ({ userName: value })],
];

describe.each(MODES)("events without the value for %s", (mode, name, wrap) => {
  const values: [id: string, value: unknown][] = [
    ["real", "example"], ["absent", undefined], ["words", NOT_PROVIDED], ["null", null], ["empty", ""], ["list", ["a"]],
    ["unreadable-words", NOT_READABLE], ["unknown", "unknown"], ["dash", "-"],
  ];
  const backend = backendWith("cloudtrail-mgmt.jsonl", values.map(([eventID, value]) => ({ ...event, eventID, [name]: wrap(value) })));
  const ids = async (value: string, query: EventQuery = {}) =>
    (await backend.searchEvents({ ...query, [mode]: value })).map((e) => e.raw.eventID);

  it(`are one group, apart from the same words in a log (${ac(8)})`, async () => {
    expect(await backend.aggregateEvents(mode, {}, () => "inScope")).toEqual([
      { key: NOT_PROVIDED, count: 3, gap: "notProvided" },
      { key: "example", count: 1 },
      { key: NOT_PROVIDED, count: 1 },
      { key: NOT_READABLE, count: 1, gap: "notReadable" },
      { key: NOT_READABLE, count: 1 },
      { key: "unknown", count: 1 },
      { key: "-", count: 1 },
    ]);
  });

  it(`are found by the key of the group, in both tools (${ac(9)})`, async () => {
    expect(await ids(NOT_PROVIDED)).toEqual(["absent", "words", "null", "empty"]);
    expect(await backend.aggregateEvents(mode, { [mode]: NOT_PROVIDED }, () => "inScope")).toEqual([
      { key: NOT_PROVIDED, count: 3, gap: "notProvided" },
      { key: NOT_PROVIDED, count: 1 },
    ]);
    // Together with another filter, both have to match.
    expect(await ids(NOT_PROVIDED, { contains: "no such text" })).toEqual([]);
  });

  it(`are found by no other text than before (${ac(9, 17)})`, async () => {
    expect(await ids(NOT_READABLE)).toEqual(["unreadable-words"]);
    expect(await ids("-")).toEqual(["dash"]);
    // A missing or unreadable caller is still found by "unknown".
    expect(await ids("unknown")).toEqual(mode === "principal" ? ["absent", "null", "empty", "list", "unknown"] : ["unknown"]);
    for (const other of ["Not provided by source", "not provided", " not provided by source"]) {
      // `principal` finds a part of the caller, in any letter case.
      const isPart = mode === "principal" && !other.startsWith(" ");
      expect(await ids(other), other).toEqual(isPart ? ["words"] : []);
    }
    expect(await ids("", { contains: NOT_PROVIDED })).toEqual(mode === "region" || mode === "eventSource" ? [] : ["words"]);
  });
});

describe("the filters of the other tools", () => {
  const raws = (found: { raw: Json }[]) => found.map(({ raw }) => raw.n);

  it(`find findings without a region, and count them in the total (${ac(9)})`, async () => {
    const backend = backendWith("findings.json", [
      { n: 1, Region: "us-east-1" }, { n: 2 }, { n: 3, Region: "" }, { n: 4, Region: NOT_PROVIDED }, { n: 5, Region: ["a"] },
    ]);
    const { total, findings } = await backend.listFindings({ region: NOT_PROVIDED });
    expect([total, raws(findings)]).toEqual([3, [2, 3, 4]]);
    expect(raws((await backend.listFindings({ region: "us-east-1" })).findings)).toEqual([1]);
  });

  it(`find DNS queries without an address, also when the instance is known (${ac(9)})`, async () => {
    const backend = backendWith("dns-queries.jsonl", [
      { n: 1, srcaddr: "192.0.2.10" }, { n: 2, srcids: { instance: "i-example" } }, { n: 3, srcaddr: NOT_PROVIDED }, { n: 4, srcaddr: "-" },
    ]);
    expect(raws(await backend.searchDnsQueries({ sourceIP: NOT_PROVIDED }))).toEqual([2, 3]);
    expect(raws(await backend.searchDnsQueries({ sourceIP: "i-example" }))).toEqual([2]);
  });

  it(`find flows without one of the two addresses (${ac(9, 17)})`, async () => {
    const [srcaddr, dstaddr] = ["192.0.2.10", "203.0.113.20"];
    const backend = backendWith("flow-logs.jsonl", [
      { n: 1, srcaddr, dstaddr }, { n: 2, dstaddr }, { n: 3, srcaddr, dstaddr: "-" }, { n: 4, srcaddr: NOT_PROVIDED, dstaddr },
      { n: 5, srcaddr: ["a"], dstaddr },
    ]);
    expect(raws(await backend.searchFlowLogs({ sourceIP: NOT_PROVIDED }))).toEqual([2, 3, 4]);
    expect(raws(await backend.searchFlowLogs({ sourceIP: "-" }))).toEqual([3]);
  });

  it(`find S3 requests without an address (${ac(9, 17)})`, async () => {
    const backend = backendWith("s3-access.jsonl", [
      { n: 1, remote_ip: "192.0.2.10" }, { n: 2 }, { n: 3, remote_ip: "-" }, { n: 4, remote_ip: NOT_PROVIDED },
    ]);
    expect(raws(await backend.searchS3AccessLogs({ sourceIP: NOT_PROVIDED }))).toEqual([2, 3, 4]);
    expect(raws(await backend.searchS3AccessLogs({ sourceIP: "-" }))).toEqual([3]);
    expect(raws(await backend.searchS3AccessLogs({ contains: NOT_PROVIDED }))).toEqual([]);
  });
});
