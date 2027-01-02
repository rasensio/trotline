/**
 * One record with a very long value does not make an answer too long to read, whatever field and
 * source it is in. The fields are taken from the answers, so that a new one cannot be forgotten.
 */

import { afterAll, describe, expect, it } from "vitest";
import { rmSync } from "node:fs";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { MAX_VALUE } from "../shorten.js";
import type { ScopedSource } from "../types.js";
import { withServer } from "./ask.js";
import type { Json } from "./aws-convert.js";
import { listed, manifestOf, writeBundle } from "./manifest-evidence.js";
import { apiActivity, authentication, datastoreActivity, detectionFinding, dnsActivity, networkActivity, roleManagement, userManagement } from "./ocsf/examples.js";

// 20270101-very-long-values/AC-1, 20270101-very-long-values/AC-2, 20270101-very-long-values/AC-3
const ac = (...numbers: number[]) => numbers.map((n) => `20270101-very-long-values/AC-${n}`).join(", ");
const SHOWN = 50_000;
const LENGTH = 200_000;
const LISTS: Record<string, string> = {
  evidence_search: "events", list_findings: "findings", dns_search: "records", network_search: "records", data_access_search: "records",
};
const TIME = "2026-08-28T12:00:00Z";

const folders: string[] = [];
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));

// --- One record of each kind, with a text in every field that an event returns ---------------

const failed = { status_id: 2, status_code: "AccessDenied", http_request: { user_agent: "example-cli/1.0" }, category_name: "Example", src_endpoint: { ip: "192.0.2.10" } };
const api = { operation: "Example", service: { name: "example.com" } };
/** In a checked OCSF event, these are numbers. */
const NUMBERS: Record<string, string[]> = { datastoreActivity: ["httpStatus"], networkActivity: ["end"], detectionFinding: ["vendorScore", "createdAt"] };
/** What an OCSF event needs beside its example, so that each of its returned fields holds a text where it can. */
const MORE: Record<string, Json> = {
  userManagement: { api }, roleManagement: { api }, authentication: { api }, dnsActivity: { rcode_id: 99, rcode: "Example" },
  networkActivity: { action_id: 99, action: "Example", connection_info: { direction_id: 0, protocol_name: "example" }, end_time: networkActivity.time },
  detectionFinding: { finding_info: { ...detectionFinding.finding_info, desc: "A description" } },
};
/** `never` names the returned fields that hold a word or a number of their own instead of a long text. */
const RECORDS: Record<string, { source: ScopedSource; record: Json; never?: string[] }> = {
  CloudTrail: {
    source: "cloudTrail",
    record: {
      eventTime: TIME, eventName: "GetUser", eventSource: "iam.amazonaws.com", awsRegion: "us-east-1", sourceIPAddress: "192.0.2.10", userAgent: "aws-cli/2",
      eventCategory: "Management", readOnly: true, errorCode: "AccessDenied", recipientAccountId: "111122223333",
      userIdentity: { type: "IAMUser", arn: "arn:aws:iam::111122223333:user/alex", accessKeyId: "EXAMPLE-KEY-1" },
    },
  },
  "a CloudTrail sign-in": {
    source: "cloudTrail",
    record: {
      eventTime: TIME, eventName: "ConsoleLogin", eventSource: "signin.amazonaws.com", awsRegion: "us-east-1", sourceIPAddress: "192.0.2.10", userAgent: "Mozilla/5.0",
      eventCategory: "Management", readOnly: false, errorCode: "Failed", recipientAccountId: "111122223333",
      userIdentity: { type: "IAMUser", userName: "alex", accessKeyId: "EXAMPLE-KEY-1" }, responseElements: { ConsoleLogin: "Failure" },
    },
  },
  Okta: {
    source: "okta",
    // Okta has no regions, and only known event types and real addresses are returned.
    never: ["service", "operation", "region", "sourceIP"],
    record: {
      published: TIME, eventType: "user.session.start", uuid: "0f8fad5b-d9cb-469f-a165-70867728950e", version: "0", severity: "INFO",
      actor: { id: "00u1", type: "User", alternateId: "alex@example.com" }, client: { ipAddress: "192.0.2.10", userAgent: { rawUserAgent: "Mozilla/5.0" } },
      outcome: { result: "FAILURE", reason: "INVALID_CREDENTIALS" }, transaction: { type: "WEB", id: "t1", detail: { requestApiTokenId: "token-1" } },
    },
  },
  "an Okta single sign-on": {
    source: "okta",
    never: ["operation", "region", "sourceIP"],
    record: {
      published: TIME, eventType: "user.authentication.sso", uuid: "0f8fad5b-d9cb-469f-a165-70867728950f", version: "0", severity: "INFO",
      actor: { id: "00u1", type: "User", alternateId: "alex@example.com" }, client: { ipAddress: "192.0.2.10", userAgent: { rawUserAgent: "Mozilla/5.0" } },
      outcome: { result: "FAILURE", reason: "DENIED" }, transaction: { type: "WEB", id: "t1", detail: { requestApiTokenId: "token-1" } },
      target: [{ id: "0oa1", type: "AppInstance", displayName: "Example App" }],
    },
  },
  GuardDuty: {
    source: "findings",
    record: {
      AccountId: "111122223333", Id: "finding-1", Type: "UnauthorizedAccess:IAMUser/ConsoleLogin", Severity: 5, Title: "A title", Description: "A description",
      Region: "us-east-1", Resource: { ResourceType: "AccessKey" }, CreatedAt: TIME,
    },
  },
  "DNS query logs": {
    source: "dns",
    record: {
      account_id: "111122223333", query_timestamp: TIME, query_name: "www.example.com.", query_type: "A", rcode: "NOERROR", srcaddr: "192.0.2.10", region: "us-east-1",
      srcids: { instance: "i-1" },
    },
  },
  "VPC Flow Logs": {
    source: "flowLogs",
    record: {
      "account-id": "111122223333", "interface-id": "eni-1", srcaddr: "192.0.2.10", dstaddr: "198.51.100.20", srcport: 40000, dstport: 443, protocol: 6,
      packets: 5, bytes: 300, start: 1787918400, end: 1787918430, action: "ACCEPT", "log-status": "OK",
    },
  },
  "S3 access logs": {
    source: "s3Access",
    record: {
      bucket: "example-bucket", time: "[28/Aug/2026:12:00:00 +0000]", remote_ip: "192.0.2.10", requester: "arn:aws:iam::111122223333:user/alex", operation: "REST.GET.OBJECT",
      key: "report.csv", http_status: 403, error_code: "AccessDenied", bytes_sent: 10, user_agent: "aws-cli/2",
    },
  },
  ...Object.fromEntries(
    Object.entries({ apiActivity, userManagement, roleManagement, datastoreActivity, dnsActivity, networkActivity, authentication, detectionFinding }).map(([name, event]) => [
      `OCSF ${name}`, { source: "ocsf" as const, never: NUMBERS[name], record: { ...failed, ...(event as Json), ...MORE[name], status_id: 2, status_code: "AccessDenied" } },
    ]),
  ),
};
const CASES = Object.entries(RECORDS).map(([name, { source, record, never = [] }]) => ({ name, source, record, never }));

/** A bundle with these records, in one file of this source. */
function backendWith(source: ScopedSource, records: Json[]): LocalBundleBackend {
  const file = source === "findings" ? "records.json" : "records.jsonl";
  const content = source === "findings" ? JSON.stringify(records) : records.map((record) => JSON.stringify(record)).join("\n");
  const folder = writeBundle({ [file]: content }, manifestOf(listed(file, source)));
  folders.push(folder);
  return new LocalBundleBackend(folder);
}

interface Answer {
  text: string;
  events: Json[];
}
/** The answers of the search tools that find these records, by tool. */
async function answersFor(source: ScopedSource, records: Json[], limit = 1): Promise<Record<string, Answer>> {
  return withServer(backendWith(source, records), async (ask) => {
    const answers: Record<string, Answer> = {};
    for (const [tool, list] of Object.entries(LISTS)) {
      const text = await ask(tool, { limit });
      const events = JSON.parse(text)[list] as Json[];
      if (events.length > 0) answers[tool] = { text, events };
    }
    return answers;
  });
}

// --- Places in a record, and texts in an event -------------------------------------------------

type Path = (string | number)[];
/** The places of all plain values. */
const placesIn = (value: unknown, path: Path = []): Path[] =>
  typeof value === "object" && value !== null ? Object.entries(value).flatMap(([name, inner]) => placesIn(inner, [...path, Array.isArray(value) ? Number(name) : name])) : [path];

function withValue(record: Json, paths: Path[], value: string): Json {
  const copy = structuredClone(record);
  for (const path of paths) {
    const holder = path.slice(0, -1).reduce((inner: Json, name) => inner[name], copy);
    holder[path.at(-1)!] = value;
  }
  return copy;
}

/** Every text in an event, by name. */
const textsIn = (value: unknown, name = ""): [string, string][] => {
  if (typeof value === "string") return [[name, value]];
  if (typeof value !== "object" || value === null) return [];
  return Object.entries(value).flatMap(([key, inner]) => textsIn(inner, Array.isArray(value) ? `${name}[]` : name ? `${name}.${key}` : key));
};
const written = (text: string) => JSON.stringify(text).length - 2;
const tooLong = (event: Json) => textsIn(event).filter(([, text]) => written(text) > MAX_VALUE).map(([name]) => name);
const shortenedIn = (event: Json): string[] => (event.shortened ?? []).map(({ field }: { field: string }) => field);

/** Texts of this project: no text of a log can be in them. */
const OWN_WORDS = ["scope", "class", "source", "scopeStatus", "scope.type", "original.id", "signInResult", "severity", "notProvided[]", "notReadable[]", "notShown[]"];

describe("one value of 200,000 characters", () => {
  it("is tried in every search tool and in every source of events", () => {
    expect([...new Set(CASES.map(({ source }) => source))].sort()).toEqual(["cloudTrail", "dns", "findings", "flowLogs", "ocsf", "okta", "s3Access"]);
  });

  it.each(CASES)(`in any field of $name leaves every answer short, also with six characters for one in all fields (${ac(1, 2)})`, async ({ source, record, never }) => {
    const plain = await answersFor(source, [record]);
    expect(Object.keys(plain).length).toBeGreaterThan(0);
    /** The places that a tool shows, and the fields that showed them. */
    const shown: Record<string, { paths: Path[]; fields: Set<string> }> = {};
    for (const path of placesIn(record)) {
      const answers = await answersFor(source, [withValue(record, [path], "x".repeat(LENGTH))]);
      for (const [tool, { text, events }] of Object.entries(answers)) {
        expect(text.length, `${tool}: ${path.join(".")}`).toBeLessThan(SHOWN);
        expect(tooLong(events[0]), `${tool}: ${path.join(".")}`).toEqual([]);
        const fields = shortenedIn(events[0]);
        for (const { length } of events[0].shortened ?? []) expect(length).toBeGreaterThanOrEqual(LENGTH - 1);
        const all = (shown[tool] ??= { paths: [], fields: new Set() });
        if (fields.length > 0) all.paths.push(path);
        for (const field of fields) all.fields.add(field);
      }
    }
    for (const [tool, { events }] of Object.entries(plain)) {
      // A text that no long value reached would be one that this test has not tried.
      const texts = textsIn(events[0]).map(([name]) => name).filter((name) => !OWN_WORDS.includes(name));
      const notTried = texts.filter((name) => !shown[tool].fields.has(name));
      expect(notTried.filter((name) => !never.includes(name)), tool).toEqual([]);
      for (const name of never) expect(shown[tool].fields.has(name), name).toBe(false);

      const all = await answersFor(source, [withValue(record, shown[tool].paths, "\u0001".repeat(LENGTH))]);
      expect(all[tool].text.length, tool).toBeLessThan(SHOWN);
      expect(tooLong(all[tool].events[0]), tool).toEqual([]);
      expect(shortenedIn(all[tool].events[0]).sort(), tool).toEqual([...shown[tool].fields].sort());
    }
  });
});

describe("one such event among 40", () => {
  /** A field of each source that every tool for it shows. */
  const FIELDS: Record<string, Path> = {
    CloudTrail: ["userAgent"], Okta: ["client", "userAgent", "rawUserAgent"], GuardDuty: ["Description"], "DNS query logs": ["query_name"],
    "VPC Flow Logs": ["interface-id"], "S3 access logs": ["key"], "OCSF apiActivity": ["http_request", "user_agent"],
  };

  it.each(Object.entries(FIELDS).map(([name, path]) => ({ name, path })))(`leaves all the others in the answer for $name (${ac(3)})`, async ({ name, path }) => {
    const { source, record } = RECORDS[name];
    const records = Array.from({ length: 40 }, (_, i) => withValue(record, [path], `value-${i}`));
    const withOdd = (value: string) => records.map((each, i) => (i === 17 ? withValue(record, [path], value) : each));
    const short = await answersFor(source, withOdd("short"), 40);
    const long = await answersFor(source, withOdd("x".repeat(LENGTH)), 40);
    expect(Object.keys(long)).toEqual(Object.keys(short));
    for (const [tool, { text, events }] of Object.entries(long)) {
      expect(text.length - short[tool].text.length, tool).toBeLessThanOrEqual(5000);
      expect(events).toHaveLength(40);
      const odd = events.filter((event) => event.shortened);
      expect(odd).toHaveLength(1);
      // The ID comes from the text of the record, so only the odd event has another one.
      const at = events.indexOf(odd[0]);
      const others = (all: Json[]) => all.filter((_, i) => i !== at);
      expect(others(events)).toEqual(others(short[tool].events));
      const { original: _id, shortened: _list, ...rest } = odd[0];
      const { original: _shortId, ...shortRest } = short[tool].events[at];
      expect(Object.keys(rest)).toEqual(Object.keys(shortRest));
    }
  });
});
