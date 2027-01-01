/**
 * The incident with no AWS data: an Okta System Log that a script generates, and an answer key that was
 * written first. No model is run here, so this says nothing about how an agent behaves.
 *
 * `npm test` does not check that the key was committed first, because a copy without the full history
 * would fail. evaluation/README.md says how to see it.
 */

import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { BlockList, isIP } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { withServer } from "../../tools/src/__tests__/ask.js";
import { LocalBundleBackend } from "../../tools/src/backends/local-bundle.js";
import { normalizeRecord } from "../../tools/src/normalizer.js";
import { EVENT_TYPES } from "../../tools/src/okta/event-types.js";
import { oktaSystemLog } from "../../tools/src/okta/system-log.js";
import { RESOURCE_TYPES, SCOPED_SOURCES } from "../../tools/src/types.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-non-aws-incident/AC-${n}`).join(", ");
// From the root, as a person would give it: every answer shows this path.
const BUNDLE = "evidence/larkfield-incident";
const LOG = "okta-system-log.jsonl";
const MANIFEST = "bundle-manifest.json";
const TENANT = { type: "tenant", id: "larkfield" } as const;
const logText = readFileSync(`${BUNDLE}/${LOG}`, "utf-8");
const manifestText = readFileSync(`${BUNDLE}/${MANIFEST}`, "utf-8");
const lines = logText.trimEnd().split("\n");
const records = lines.map((line) => JSON.parse(line));

/** In Okta's list, https://developer.okta.com/docs/okta-event-types.csv, read on 2027-01-01. The server does not know them. */
const UNKNOWN_TYPES = ["policy.evaluate_sign_on", "system.push.send_factor_verify_push", "user.session.clear"];

type Event = Record<string, unknown> & { original: { id: string }; eventTime: string; operation: string; sourceIP: string; actor: string };
/** Every answer of every tool that returns evidence: tool -> answers. */
const answers = new Map<string, string[]>();
const all = () => [...answers.values()].flat();
const answerOf = (tool: string) => JSON.parse(answers.get(tool)![0]);
let events: Event[] = [];
/** The original record of each event, as `get_original` gives it. */
const originals = new Map<string, any>();

beforeAll(async () => {
  await withServer(new LocalBundleBackend(BUNDLE), async (ask) => {
    const add = async (tool: string, args = {}) => {
      const text = await ask(tool, args);
      answers.set(tool, [...(answers.get(tool) ?? []), text]);
      return JSON.parse(text);
    };
    await add("list_sources");
    // First without arguments, as an agent asks.
    await add("evidence_search");
    events = (await add("evidence_search", { limit: 1000 })).events;
    for (const mode of ["operation", "actor", "sourceIP", "region", "service"]) await add("evidence_aggregate", { mode });
    for (const tool of ["list_findings", "dns_search", "network_search", "data_access_search"]) await add(tool);
    for (const type of RESOURCE_TYPES) await add("inventory_search", { type });
    for (const { original } of events) originals.set(original.id, JSON.parse((await add("get_original", { id: original.id })).original));
  });
});

// --- Checks for made-up data ------------------------------------------------------

const documentation = new BlockList();
for (const net of ["192.0.2.0", "198.51.100.0", "203.0.113.0"]) documentation.addSubnet(net, 24);
documentation.addSubnet("2001:db8::", 32, "ipv6");
// A time such as 20:31:52 is no address: isIP refuses it.
const addressesIn = (text: string) => text.split(/[^0-9a-fA-F:.]+/).filter((part) => isIP(part));
const realAddresses = (text: string) => addressesIn(text).filter((ip) => !documentation.check(ip, isIP(ip) === 6 ? "ipv6" : "ipv4"));

/** Anything written like a domain, except event types and names of files, which have dots too. */
const domainsIn = (text: string) =>
  text
    .replace(/"(?:eventType|path)":\s*"[^"]*"/g, "")
    .match(/[a-z0-9_-]+(?:\.[a-z0-9_-]+)*\.[a-z][a-z0-9-]*[a-z]\b/gi) ?? [];
/** The names of people are like domains too, but only as the part before the @. */
const realDomains = (text: string) => domainsIn(text.replace(/[a-z]+\.[a-z]+@/g, "")).filter((domain) => !/(?:^|\.)example(?:\.(?:com|org|net))?$/i.test(domain));

const networksIn = (text: string) => [...text.matchAll(/"asNumber":\s*(\d+)/g)].map(([, number]) => Number(number));
const realNetworks = (text: string) => networksIn(text).filter((number) => number < 64496 || number > 64511);

const idsIn = (text: string) => [...text.matchAll(/"(?:id|uuid|externalSessionId)":\s*"([^"]*)"/g)].map(([, id]) => id);
const realIds = (text: string) => idsIn(text).filter((id) => !/\blarkfield\b/.test(id) && !/^[0-9a-f]+(?:-[0-9a-f]+)*$/.test(id));

/** The names of AWS events in the mapping pack, without the service. */
const AWS_EVENTS = new Set<string>(JSON.parse(readFileSync("catalog/packs/aws.json", "utf-8")).entries.map(({ event }: { event: string }) => event.split(":").at(-1)!));
const awsDataIn = (text: string) => [
  ...(text.match(/\barn:aws|amazonaws|\b(?:AKIA|ASIA)[A-Z0-9]+|\b\d{12}\b|\b(?:aws|amazon|boto3|cloudtrail|guardduty)\b/gi) ?? []),
  ...text.split(/[^A-Za-z0-9]+/).filter((word) => AWS_EVENTS.has(word)),
];

describe("the generator", () => {
  it(`writes the same files twice, and they are the committed ones (${ac(12)})`, () => {
    for (let run = 0; run < 2; run++) {
      const out = mkdtempSync(join(tmpdir(), "trotline-larkfield-"));
      try {
        execFileSync(process.execPath, ["evaluation/generate-larkfield-incident.mjs", "--out", out]);
        expect(readdirSync(out).sort()).toEqual([MANIFEST, LOG]);
        for (const file of readdirSync(out)) expect(readFileSync(join(out, file)).equals(readFileSync(`${BUNDLE}/${file}`)), file).toBe(true);
      } finally {
        rmSync(out, { recursive: true, force: true });
      }
    }
  });

  it(`uses no clock, no unseeded random number, no network and no package (${ac(12)})`, () => {
    const code = readFileSync("evaluation/generate-larkfield-incident.mjs", "utf-8");
    expect([...code.matchAll(/from "([^"]+)"/g)].map(([, name]) => name).sort()).toEqual(["node:fs", "node:path", "node:url", "node:util"]);
    expect(code).not.toMatch(/Date\.now|new Date\(\)|Math\.random|randomUUID|\bfetch\(|import\(|require\(|process\.env/);
  });
});

describe("the bundle", () => {
  it(`has a manifest that lists every file, all from one Okta tenant (${ac(1)})`, () => {
    const { files } = JSON.parse(manifestText);
    expect(readdirSync(BUNDLE).sort()).toEqual(["README.md", MANIFEST, ...files.map(({ path }: { path: string }) => path)].sort());
    for (const { source, scope } of files) expect({ source, scope }).toEqual({ source: "okta", scope: TENANT });
  });

  it(`has only the source okta (${ac(1)})`, () => {
    const states = Object.fromEntries(answerOf("list_sources").sources.map(({ source, state }: Record<string, string>) => [source, state]));
    expect(states).toEqual(Object.fromEntries(SCOPED_SOURCES.map((source) => [source, source === "okta" ? "available" : "absent"])));
    expect(events.length).toBeGreaterThan(400);
    for (const { source, scope } of events) expect({ source, scope }).toEqual({ source: "okta", scope: TENANT });
  });

  it(`has no AWS data (${ac(2)})`, () => {
    expect(AWS_EVENTS.size).toBeGreaterThan(50);
    expect(awsDataIn(logText + manifestText)).toEqual([]);
  });

  it.each(["arn:aws:iam::111122223333:user/x", '"111122223333"', "AKIAEXAMPLE0KEY", "iam.amazonaws.com", "aws-cli/2.31.0", '"CreateAccessKey"'])(`would not hide the AWS data in %s (${ac(2)})`, (text) => {
    expect(awsDataIn(text)).not.toEqual([]);
  });

  it(`has only event types of Okta's list, and the expected fields of each (${ac(7)})`, () => {
    expect(new Set(records.map(({ eventType }) => eventType).filter((type) => !EVENT_TYPES.has(type)))).toEqual(new Set(UNKNOWN_TYPES));
    const missing = lines.flatMap((line) => {
      const result = normalizeRecord(oktaSystemLog, line, { scope: TENANT });
      if (result.outcome !== "converted") {
        expect(result.outcome).toBe("unclassified");
        expect(UNKNOWN_TYPES).toContain(JSON.parse(line).eventType);
        return [];
      }
      return result.events.filter((event) => event.missing.length > 0).map((event) => ({ at: JSON.parse(line).published, missing: event.missing }));
    });
    // The gap `reset-without-target` of the key.
    expect(missing).toEqual([{ at: "2026-12-09T20:31:52.000Z", missing: ["user.uid", "user.name"] }]);
  });
});

describe("the safety of the evidence", () => {
  it(`is that every identifier is made up (${ac(17)})`, () => {
    const text = logText + manifestText;
    for (const found of [addressesIn(text), domainsIn(text), networksIn(text), idsIn(text)]) expect(found.length).toBeGreaterThan(1);
    expect(realAddresses(text)).toEqual([]);
    expect(realDomains(text)).toEqual([]);
    expect(realNetworks(text)).toEqual([]);
    expect(realIds(text)).toEqual([]);
  });

  it.each([
    [realAddresses, '"ipAddress":"8.8.8.8"'],
    [realAddresses, "from 10.0.0.1 to"],
    [realAddresses, '"2606:4700::1111"'],
    [realDomains, '"alex@contoso.com"'],
    [realDomains, '"priya.nair@larkfield.com"'],
    [realDomains, '"larkfield.example.io"'],
    [realNetworks, '"asNumber":15169'],
    [realIds, '"id":"00u1AbCdEf"'],
  ])(`would be refused by %o for %s (${ac(17)})`, (check, text) => {
    expect(check(text)).toHaveLength(1);
  });

  it(`is that no value looks like a credential (${ac(18)})`, () => {
    for (const text of all()) expect(text).not.toMatch(/hiddenSecrets|secretsNotShown|\[hidden:/);
    const names = [...new Set([...logText.matchAll(/"([^"]+)":/g)].map(([, name]) => name))];
    expect(names.filter((name) => /passw|secret|token|cookie|jwt|apikey/i.test(name))).toEqual([]);
  });

  it(`is that every text comes from a short list, so none is an instruction (${ac(18)})`, () => {
    /** Values by name of the field, without those that the checks above cover. */
    const texts = new Map<string, Set<string>>();
    JSON.parse(`[${lines.join(",")}]`, (name, value) => {
      if (typeof value === "string" && !/^(?:id|uuid|externalSessionId|published|ipAddress)$/.test(name)) texts.set(name, (texts.get(name) ?? new Set()).add(value));
      return value;
    });
    for (const [name, values] of texts) {
      expect(values.size, name).toBeLessThanOrEqual(30);
      for (const value of values) {
        if (name === "rawUserAgent") expect(value).toMatch(/^Mozilla\/5\.0 \([\w .;:]+\) (?:Chrome\/\d+\.0 Safari\/537\.36|Gecko\/20100101 Firefox\/\d+\.0)$/);
        // No punctuation of a sentence, and not long enough for one that asks for something.
        else expect(value, name).toMatch(/^[\w .@/()-]{1,62}$/);
      }
    }
  });
});
