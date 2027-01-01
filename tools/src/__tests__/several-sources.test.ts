/**
 * The tools that cover one kind of record, when more than one source holds it.
 *
 * Verifies: 20261227-bundle-manifest/AC-13, 20261227-bundle-manifest/AC-14, 20261227-bundle-manifest/AC-24
 */

import { afterAll, describe, expect, it } from "vitest";
import { rmSync } from "node:fs";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { NOT_PROVIDED } from "../gap-words.js";
import { readScopePolicy, type ScopePolicy } from "../scope-policy.js";
import type { ScopedSource } from "../types.js";
import type { Json } from "./aws-convert.js";
import { withServer } from "./ask.js";
import { listed, manifestOf, writeBundle } from "./manifest-evidence.js";
import { apiActivity, datastoreActivity, detectionFinding, dnsActivity, examples, networkActivity } from "./ocsf/examples.js";
import { finding, flow, lines, query, request } from "./scope-evidence.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-bundle-manifest/AC-${n}`).join(", ");
const folders: string[] = [];
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));
const bundleWith = (files: Record<string, string>, ...entries: ReturnType<typeof listed>[]): string => {
  const folder = writeBundle(files, manifestOf(...entries));
  folders.push(folder);
  return folder;
};
const ask = (folder: string, tool: string, args: Json = {}, policy?: ScopePolicy): Promise<Json> =>
  withServer(new LocalBundleBackend(folder), async (send) => JSON.parse(await send(tool, args)), policy);

const at = (minute: number) => `2026-01-15T10:0${minute}:00Z`;
const ms = (minute: number) => Date.parse(at(minute));
/** S3 writes the time in its own form. */
const s3Time = (minute: number) => `[15/Jan/2026:10:0${minute}:00 +0000]`;

interface Case {
  tool: string;
  list: string;
  source: ScopedSource;
  /** A record of the AWS source, and an OCSF event, at a minute. */
  aws(minute: number): object;
  ocsf(minute: number): object;
  /** A filter that finds only the OCSF event of the examples, and one that finds nothing in it. */
  finds: Json[];
  misses: Json[];
}
const LOGS: Case[] = [
  {
    tool: "dns_search", list: "records", source: "dns", aws: (m) => query({ query_timestamp: at(m) }), ocsf: (m) => ({ ...dnsActivity, time: ms(m) }),
    finds: [{ contains: "WWW.example.com" }, { sourceIP: "server-1" }], misses: [{ contains: "other" }, { sourceIP: "server-2" }, { since: at(9) }],
  },
  {
    tool: "network_search", list: "records", source: "flowLogs", aws: (m) => flow({ start: ms(m) / 1000 }), ocsf: (m) => ({ ...networkActivity, time: ms(m) }),
    finds: [{ contains: "198.51.100.20 443" }, { sourceIP: "198.51.100.20", action: "ACCEPT" }], misses: [{ action: "REJECT", sourceIP: "198.51.100.20" }, { until: at(0) }],
  },
  {
    tool: "data_access_search", list: "records", source: "s3Access", aws: (m) => request({ time: s3Time(m) }), ocsf: (m) => ({ ...datastoreActivity, time: ms(m) }),
    finds: [{ contains: "2026/report" }, { contains: "example-bucket 2026/" }], misses: [{ errorsOnly: true }, { contains: "report.txt" }],
  },
];

describe.each(LOGS)("$tool", ({ tool, source, aws, ocsf, finds, misses }) => {
  const folder = bundleWith(
    { "aws.jsonl": lines(aws(1), aws(3), aws(5)), "o.jsonl": lines(ocsf(4), apiActivity, ocsf(2)) },
    listed("aws.jsonl", source, { type: "account", id: "999988887777" }), listed("o.jsonl", "ocsf"),
  );
  const timeOf = (record: Json): string => record.queryTimestamp ?? record.start ?? record.time;

  it(`returns the records of both sources in the order of time (${ac(13, 24)})`, async () => {
    const { records, searched, count, scopes, coverage, part } = await ask(folder, tool, {}, readScopePolicy("account:111122223333"));
    expect(count).toBe(5);
    expect(records.map((r: Json) => [new Date(timeOf(r)).getTime(), r.source, r.scopeStatus])).toEqual([
      [ms(1), source, "outOfScope"], [ms(2), "ocsf", "inScope"], [ms(3), source, "outOfScope"], [ms(4), "ocsf", "inScope"], [ms(5), source, "outOfScope"],
    ]);
    expect(Object.keys(records[0]).slice(0, 4)).toEqual(["scope", "scopeStatus", "source", "original"]);
    // An OCSF file holds other kinds too, and is counted as a whole.
    expect(searched).toEqual([{ source, records: 3 }, { source: "ocsf", records: 3 }]);
    expect(scopes.found.map((entry: Json) => entry.source).sort()).toEqual([source, "ocsf"].sort());
    expect([coverage, part]).toEqual([undefined, undefined]);
  });

  it(`has filters that work on OCSF events (${ac(13)})`, async () => {
    for (const filters of finds) expect((await ask(folder, tool, filters)).records.map((r: Json) => r.source), JSON.stringify(filters)).toEqual(["ocsf", "ocsf"]);
    for (const filters of misses) expect((await ask(folder, tool, filters)).records.filter((r: Json) => r.source === "ocsf"), JSON.stringify(filters)).toEqual([]);
  });

  it(`has one cursor for both, which another part of the evidence makes wrong (${ac(13)})`, async () => {
    const found: Json[] = [];
    let cursor: string | undefined;
    do {
      const { records, part } = await ask(folder, tool, { limit: 2, ...(cursor && { cursor }) });
      expect(part.matched).toBe(5);
      found.push(...records);
      cursor = part.cursor;
    } while (cursor);
    expect(found.map((r) => r.original.id)).toEqual((await ask(folder, tool)).records.map((r: Json) => r.original.id));

    const first = (await ask(folder, tool, { limit: 2 })).part.cursor;
    const more = bundleWith({ "aws.jsonl": lines(aws(1), aws(3), aws(5)), "o.jsonl": lines(ocsf(4), apiActivity) }, listed("aws.jsonl", source), listed("o.jsonl", "ocsf"));
    await expect(ask(more, tool, { limit: 2, cursor: first })).rejects.toThrow("This cursor does not belong to this search");
  });

  it(`names the source of each gap (${ac(13, 14)})`, async () => {
    const gaps = bundleWith({ "aws.jsonl": "{broken", "o.jsonl": lines({ ...apiActivity, class_uid: 1 }) }, listed("aws.jsonl", source), listed("o.jsonl", "ocsf"));
    expect((await ask(gaps, tool)).coverage).toMatchObject([{ source, notParsed: 1, unknownKind: 0 }, { source: "ocsf", notParsed: 0, unknownKind: 1 }]);
    const refused = bundleWith(
      { "aws.jsonl": lines(aws(1)), "o.jsonl": lines({ ...ocsf(1), metadata: { version: "1.1.0" } }) }, listed("aws.jsonl", source), listed("o.jsonl", "ocsf"),
    );
    const { count, coverage } = await ask(refused, tool);
    expect(count).toBe(1);
    expect(coverage).toMatchObject([{ source: "ocsf", complete: false, notLoaded: expect.stringContaining("1.1.0") }]);
  });

  it(`keeps its form with one source (${ac(24)})`, async () => {
    const one = bundleWith({ "aws.jsonl": lines(aws(1)) }, listed("aws.jsonl", source));
    const { records, ...answer } = await ask(one, tool);
    expect(answer).not.toHaveProperty("searched");
    expect(records[0]).not.toHaveProperty("source");
    const broken = bundleWith({ "aws.jsonl": "{broken" }, listed("aws.jsonl", source));
    expect((await ask(broken, tool)).coverage).toMatchObject({ complete: false, notParsed: 1 });
  });

  it(`has an answer when only an OCSF file is listed (${ac(13)})`, async () => {
    const only = bundleWith({ "o.jsonl": lines(...examples) }, listed("o.jsonl", "ocsf"));
    const { records, searched } = await ask(only, tool);
    expect(records.map((r: Json) => r.source)).toEqual(["ocsf"]);
    expect(searched).toEqual([{ source, records: 0 }, { source: "ocsf", records: 8 }]);
  });
});

describe("data_access_search", () => {
  it(`finds OCSF requests that failed (${ac(13)})`, async () => {
    const failed = { ...datastoreActivity, status_code: "AccessDenied", http_response: { code: 403 } };
    const folder = bundleWith({ "o.jsonl": lines(datastoreActivity, failed) }, listed("o.jsonl", "ocsf"));
    const { records } = await ask(folder, "data_access_search", { errorsOnly: true });
    expect(records).toMatchObject([{ httpStatus: "403", errorCode: "AccessDenied", bucket: "example-bucket", key: "2026/report.csv", requester: "user/alex", remoteIp: "192.0.2.10" }]);
  });
});

describe("list_findings", () => {
  const ocsf = (uid: string, more: Json = {}) => ({ ...detectionFinding, finding_info: { ...detectionFinding.finding_info, uid }, ...more });
  const folder = bundleWith(
    {
      "aws.json": JSON.stringify([finding({ Id: "aws-low", Severity: 2 }), finding({ Id: "aws-high", Severity: 8 })]),
      "o.jsonl": lines(
        ocsf("o-high", { risk_score: 70 }), ocsf("o-critical", { severity_id: 5 }), ocsf("o-unknown", { severity_id: 99 }),
        ocsf("o-medium", { severity_id: 3, cloud: undefined, resources: [] }), apiActivity,
      ),
    },
    listed("aws.json", "findings"), listed("o.jsonl", "ocsf"),
  );
  const ids = async (args: Json = {}) => (await ask(folder, "list_findings", args)).findings.map((f: Json) => f.id);

  it(`orders the findings of both sources by level and score (${ac(13, 24)})`, async () => {
    const { findings, total, searched } = await ask(folder, "list_findings");
    expect(findings.map((f: Json) => [f.id, f.source, f.severity, f.vendorScore])).toEqual([
      ["o-critical", "ocsf", "Critical", NOT_PROVIDED],
      ["o-high", "ocsf", "High", 70],
      ["aws-high", "findings", "High", 8],
      ["o-medium", "ocsf", "Medium", NOT_PROVIDED],
      ["aws-low", "findings", "Low", 2],
      ["o-unknown", "ocsf", "Unknown", NOT_PROVIDED],
    ]);
    expect(total).toBe(6);
    expect(searched).toEqual([{ source: "findings", records: 2 }, { source: "ocsf", records: 5 }]);
  });

  it(`has filters that work on OCSF events (${ac(13)})`, async () => {
    expect(await ids({ type: "unusualsign" })).toEqual(["o-critical", "o-high", "o-medium", "o-unknown"]);
    expect(await ids({ contains: "Unusual sign-in", minSeverity: "High" })).toEqual(["o-critical", "o-high"]);
    expect((await ask(folder, "list_findings", { type: "UnusualSignIn", minSeverity: "Low" })).unknownSeverityLeftOut).toBe(1);
    expect(await ids({ resourceType: "server" })).toEqual(["o-critical", "o-high", "o-unknown"]);
    expect(await ids({ region: "example-region-1" })).toEqual(["o-critical", "o-high", "o-unknown"]);
    expect(await ids({ region: NOT_PROVIDED })).toContain("o-medium");
  });

  it(`shows the fields of an OCSF finding, and names those without a value (${ac(13)})`, async () => {
    const [medium] = (await ask(folder, "list_findings", { region: NOT_PROVIDED, type: "UnusualSignIn" })).findings;
    expect(medium).toMatchObject({
      id: "o-medium", type: "UnusualSignIn", title: "Unusual sign-in", description: NOT_PROVIDED, resource: NOT_PROVIDED, region: NOT_PROVIDED, createdAt: "2026-01-15T10:00:00.000Z",
      notProvided: ["vendorScore", "description", "region", "resource"],
    });
  });

  it("does not show another time for one that cannot be read", async () => {
    const odd = bundleWith({ "o.jsonl": lines(ocsf("a", { finding_info: { uid: "a", created_time: "yesterday" } }), ocsf("b", { finding_info: { uid: "b" }, time: "never" })) }, listed("o.jsonl", "ocsf"));
    const { findings } = await ask(odd, "list_findings");
    expect(findings.map((f: Json) => [f.id, f.createdAt])).toEqual([["b", "not readable"], ["a", "not readable"]]);
  });
});
