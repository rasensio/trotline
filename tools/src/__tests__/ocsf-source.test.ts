/**
 * The source `ocsf`: events of any product and any class, searched together with the other sources.
 *
 * Verifies: 20261227-bundle-manifest/AC-3, 20261227-bundle-manifest/AC-12, 20261227-bundle-manifest/AC-13,
 * 20261227-bundle-manifest/AC-14, 20261227-bundle-manifest/AC-16, 20261227-bundle-manifest/AC-17,
 * 20261227-bundle-manifest/AC-19, 20261227-bundle-manifest/AC-23
 */

import { afterAll, describe, expect, it } from "vitest";
import { chmodSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { OCSF_FIELDS, OCSF_TABLES } from "../backends/ocsf-shape.js";
import { NOT_PROVIDED, NOT_READABLE } from "../gap-words.js";
import { copiedFrom } from "../ocsf/events.js";
import { OCSF_VERSION } from "../ocsf/version.js";
import { readScopePolicy, type ScopePolicy } from "../scope-policy.js";
import type { Json } from "./aws-convert.js";
import { withServer } from "./ask.js";
import { listed, manifestOf, writeBundle } from "./manifest-evidence.js";
import { apiActivity, authentication, datastoreActivity, detectionFinding, dnsActivity, examples, networkActivity, userManagement } from "./ocsf/examples.js";
import { storedSchema, validateEvent } from "./ocsf/validate.js";
import { finding, lines, query } from "./scope-evidence.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-bundle-manifest/AC-${n}`).join(", ");
const MIXED = fileURLToPath(new URL("fixtures/mixed-bundle", import.meta.url));
const folders: string[] = [];
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));

function bundleWith(files: Record<string, string>, ...entries: ReturnType<typeof listed>[]): string {
  const folder = writeBundle(files, entries.length > 0 ? manifestOf(...entries) : undefined);
  folders.push(folder);
  return folder;
}
/** A bundle with these events in one OCSF file. */
const ocsfWith = (...events: (object | string)[]) => bundleWith({ "o.jsonl": lines(...events) }, listed("o.jsonl", "ocsf"));
const ask = (folder: string, tool: string, args: Json = {}, policy?: ScopePolicy): Promise<Json> =>
  withServer(new LocalBundleBackend(folder), async (send) => JSON.parse(await send(tool, args)), policy);
const search = (folder: string, args: Json = {}) => ask(folder, "evidence_search", args);
const entryOf = async (folder: string, source = "ocsf") => (await ask(folder, "list_sources")).sources.find((entry: Json) => entry.source === source);
/** The one event of a file with this event. */
const shown = async (event: object): Promise<Json> => (await search(ocsfWith(event))).events[0];

const TIME = "2026-01-15T10:00:00.000Z";
const ACCOUNT = { type: "account", id: "111122223333" };

describe("the tables of fields", () => {
  const { classes, objects } = storedSchema();

  /** Whether the schema has this path in the class. A path in a list has "[0]". */
  function isInSchema(classUid: number, path: string): boolean {
    let shape = classes[String(classUid)];
    return path.split(".").every((name, i, names) => {
      if (name === "[0]") return true;
      const attribute = shape?.attributes[name];
      if (!attribute) return false;
      if ((attribute.is_array === true) !== (names[i + 1] === "[0]")) return false;
      shape = objects[attribute.type] as typeof shape;
      return true;
    });
  }

  it(`name only paths that the schema has for the class (${ac(12)})`, () => {
    expect(isInSchema(6003, "api.nothing")).toBe(false);
    expect(isInSchema(2004, "resources.type")).toBe(false);
    for (const { classes: numbers, fields } of OCSF_TABLES) {
      for (const [name, { from }] of Object.entries(fields)) {
        for (const number of numbers) for (const path of from) expect(isInSchema(number, path.join(".")), `${number} ${name}: ${path.join(".")}`).toBe(true);
      }
    }
  });

  it("read only what is copied from an event, and all of it", () => {
    for (const number of Object.keys(classes).map(Number)) {
      const read = new Set(OCSF_TABLES.filter((table) => table.classes.includes(number)).flatMap(({ fields }) => Object.values(fields).flatMap(({ from }) => from.map((path) => path.join(".")))));
      // The time has a rule of its own. The type of an account is in the type of the scope.
      const copied = new Set([...copiedFrom(number), "time"]);
      expect([...read].filter((path) => !copied.has(path)), String(number)).toEqual([]);
    }
  });

  it("know every field of the eight classes", () => {
    const names = new Set(Object.values(classes).flatMap(({ attributes }) => Object.keys(attributes)));
    expect(OCSF_FIELDS.split(" ")).toEqual([...names].sort());
  });
});

describe("the bundle with files of two products", () => {
  it(`holds only valid events, of every class (${ac(12)})`, () => {
    const events = readFileSync(join(MIXED, "sso/events.jsonl"), "utf8").trim().split("\n").map((line) => JSON.parse(line) as Json);
    for (const event of events) expect(validateEvent(event), JSON.stringify(event)).toEqual([]);
    expect(new Set(events.map((event) => event.class_uid)).size).toBe(8);
  });

  it(`gives one timeline of a person (${ac(3, 13)})`, async () => {
    const { events, searched, notSearched, coverage } = await search(MIXED, { actor: "alex@example.com" });
    expect(events.map((e: Json) => [e.eventTime.slice(11, 16), e.source, e.class, e.operation])).toEqual([
      ["10:00", "ocsf", "sign-in", "user.sign_in"],
      ["10:01", "ocsf", "sign-in", "user.sign_in"],
      ["10:03", "ocsf", "role-change", "CreateRole"],
      ["10:04", "cloudTrail", "api-activity", "AssumeRoleWithSAML"],
      ["10:04", "cloudTrail", "user-change", "CreateAccessKey"],
      ["10:05", "ocsf", "api-activity", "ListBuckets"],
      ["10:06", "ocsf", "data-access", "GetObject"],
      ["10:06", "ocsf", "data-access", "GetObject"],
    ]);
    // Sources without a file in the manifest are searched too, as in every bundle.
    expect(searched).toEqual([{ source: "cloudTrail", records: 2 }, { source: "s3Access", records: 0 }, { source: "ocsf", records: 10 }]);
    expect(notSearched.map((left: Json) => left.class)).toEqual(["dns-lookup", "network-connection"]);
    expect(coverage).toBeUndefined();
  });

  it(`is described, and its scopes are those of the events and of the manifest (${ac(3)})`, async () => {
    const entry = await entryOf(MIXED);
    expect(entry).toMatchObject({ source: "ocsf", state: "available", events: 10, notParsed: 0, unknownKind: 0, noUsableTime: 0, scopeFromManifest: ["sso/events.jsonl"] });
    expect(entry.timeRange).toEqual({ from: "2026-01-15T10:00:00.000Z", to: "2026-01-15T10:09:00.000Z" });
    expect(entry.scopes.found.map(({ scope, records }: Json) => [scope, records])).toEqual([
      [{ type: "tenant", id: "example-org" }, 6],
      [{ type: "project", id: "example-project" }, 4],
    ]);
  });

  it(`has the advice for AWS only for the AWS source (${ac(3)})`, async () => {
    const { guidance } = await ask(MIXED, "list_sources");
    expect(guidance.map(({ vendor, sources }: Json) => [vendor, sources])).toEqual([["AWS", ["cloudTrail"]]]);
  });
});

describe("the answer for each class", () => {
  it(`of a sign-in shows the user of the sign-in (${ac(12, 13)})`, async () => {
    const event = await shown(authentication);
    expect(event).toMatchObject({
      scope: ACCOUNT, class: "sign-in", source: "ocsf", eventTime: TIME, actor: "alex", service: "signin.example.com", signInResult: "failed", region: "example-region-1",
      sourceIP: "2001:db8::10", readOnly: false, accessKeyId: null, recipientAccountId: "111122223333", operation: NOT_PROVIDED, errorCode: NOT_PROVIDED,
    });
    expect(event.notProvided).toEqual(["operation", "userAgent", "eventCategory", "errorCode"]);
    // The unit and the number are the same moment, and `failed` says all that the number does.
    for (const name of ["time", "status_id", "user", "service"]) expect(event.notShown, name).not.toContain(name);
    expect(event.notShown).toEqual(expect.arrayContaining(["is_mfa", "status_detail", "metadata", "severity_id"]));
  });

  it("of a logoff has no result of a sign-in", async () => {
    expect(await shown({ ...authentication, activity_id: 2, type_uid: 300202 })).not.toHaveProperty("signInResult");
    expect((await shown({ ...authentication, status_id: 99 })).signInResult).toBe("unclear");
  });

  it(`of a change of a user shows who changed it, never who was changed (${ac(12)})`, async () => {
    const event = await shown(userManagement);
    expect(event).toMatchObject({ class: "user-change", actor: "user/alex", operation: "CreateUser", readOnly: false });
    const { user: _user, actor: _actor, ...nobody } = userManagement;
    const without = await shown({ ...nobody, user: { name: "new-user" } });
    expect(without.actor).toBe(NOT_PROVIDED);
    // The same name in both places is not the same fact.
    expect((await shown({ ...userManagement, user: { name: "alex" }, actor: { user: { name: "alex" } } })).notShown).toContain("user");
  });

  it(`of an API call shows reading by its activity (${ac(12)})`, async () => {
    expect(await shown(apiActivity)).toMatchObject({ class: "api-activity", operation: "CreateServer", readOnly: false, accessKeyId: "EXAMPLE-KEY-1", userAgent: "example-cli/1.0", errorCode: null });
    const readOnly = async (event: object, activity_id: unknown) => (await shown({ ...event, activity_id })).readOnly;
    expect(await Promise.all([1, 2, 3, 4, 5, 99, 0].map((id) => readOnly(apiActivity, id)))).toEqual([false, true, false, false, true, NOT_READABLE, NOT_PROVIDED]);
    const access = await Promise.all([1, 4, 8, 2, 5, 99].map(async (activity_id) => (await search(ocsfWith({ ...datastoreActivity, activity_id }), { mutatingOnly: true })).count));
    // One that does not say it is in both answers.
    expect(access).toEqual([0, 0, 0, 1, 1, 1]);
  });

  it(`of a request for data (${ac(12)})`, async () => {
    expect(await shown(datastoreActivity)).toMatchObject({
      class: "data-access", bucket: "example-bucket", key: "2026/report.csv", httpStatus: "200", bytesSent: null, actor: "user/alex", operation: "GetObject", errorCode: null,
    });
  });

  it(`of a DNS lookup (${ac(12)})`, async () => {
    expect(await shown(dnsActivity)).toMatchObject({ class: "dns-lookup", queryName: "www.example.com", queryType: "A", rcode: "NOERROR", sourceIP: "192.0.2.10", srcInstance: "server-1" });
    const rcode = async (more: Json) => (await shown({ ...dnsActivity, rcode_id: undefined, rcode: undefined, ...more })).rcode;
    expect(await Promise.all([{ rcode_id: 3 }, { rcode_id: 99, rcode: "Odd" }, { rcode: "NXDomain" }, {}, { rcode_id: "3" }].map(rcode))).toEqual(["NXDOMAIN", "Odd", "NXDomain", NOT_PROVIDED, NOT_READABLE]);
  });

  it(`of a network connection (${ac(12)})`, async () => {
    const event = await shown(networkActivity);
    expect(event).toMatchObject({
      class: "network-connection", sourceIP: "192.0.2.10", dstAddr: "198.51.100.20", srcPort: 40000, dstPort: 443, protocol: "6", packets: 5, bytes: 300, action: "ACCEPT", interfaceId: "interface-1",
    });
    expect(event.notShown).not.toContain("action_id");
    const action = async (more: Json) => (await shown({ ...networkActivity, action_id: undefined, ...more })).action;
    expect(await Promise.all([{ action_id: 2 }, { action_id: 99, action: "Odd" }, { action_id: 0 }, { action: "Odd" }, { action_id: 99 }].map(action))).toEqual(["REJECT", "Odd", NOT_PROVIDED, "Odd", NOT_READABLE]);
  });
});

describe("whether an event failed", () => {
  it.each([
    [{ status_id: 2, status_code: "E1" }, "E1", true],
    [{ status_id: 2, status_code: undefined }, NOT_PROVIDED, true],
    [{ status_id: 1, status_code: "OK" }, null, false],
    // The status counts first.
    [{ status_id: 1, http_response: { code: 500 } }, null, false],
    [{ status_id: undefined, http_response: { code: 403 }, status_code: "Denied" }, "Denied", true],
    [{ status_id: 0, http_response: { code: 400 } }, NOT_PROVIDED, true],
    [{ status_id: undefined, http_response: { code: 200 } }, null, false],
    [{ status_id: undefined }, NOT_PROVIDED, false],
    [{ status_id: "2" }, NOT_READABLE, false],
    [{ status_id: 99 }, NOT_READABLE, false],
  ])(`is read from the status, then from the response: %j (${ac(13, 17)})`, async (more, errorCode, failed) => {
    const folder = ocsfWith({ ...apiActivity, ...more });
    const [event] = (await search(folder)).events;
    expect(event.errorCode).toBe(errorCode);
    // A success has null. Everything that is no answer is named as a gap.
    expect([...(event.notProvided ?? []), ...(event.notReadable ?? [])].includes("errorCode")).toBe(errorCode === NOT_PROVIDED || errorCode === NOT_READABLE);
    expect((await search(folder, { errorsOnly: true })).count).toBe(failed ? 1 : 0);
  });
});

describe("filters and groups", () => {
  const users = [
    { user: { name: "Alex", email_addr: "alex@example.com", uid: "u-1", uid_alt: "alt-1" }, iam_role: { name: "reader", uid: "role-1" } },
    { user: { uid: "u-2" } },
    {},
  ];
  const folder = ocsfWith(...users.map((actor) => ({ ...apiActivity, actor })));

  it.each(["alex@example.com", "ALEX", "u-1", "alt-1", "reader", "role-1"])(`find a person by any name or ID: %s (${ac(13)})`, async (actor) => {
    const { events } = await search(folder, { actor });
    expect(events.map((e: Json) => e.actor)).toEqual(["Alex"]);
    expect(events[0].notShown).toContain("actor");
  });

  it(`work for each field of a call (${ac(13)})`, async () => {
    for (const [name, value] of [["operation", "CreateServer"], ["service", "servers.example.com"], ["region", "example-region-1"], ["sourceIP", "192.0.2.10"], ["contains", "example-cli"], ["since", TIME], ["until", TIME]]) {
      expect((await search(folder, { [name]: value })).count, name).toBe(3);
      if (!["since", "until"].includes(name)) expect((await search(folder, { [name]: "other" })).count, name).toBe(0);
    }
    expect((await search(folder, { classes: ["sign-in"] })).count).toBe(0);
  });

  it(`count by group, and name what is not there (${ac(13)})`, async () => {
    const { buckets } = await ask(folder, "evidence_aggregate", { mode: "actor" });
    expect(buckets).toEqual([{ key: "Alex", count: 1 }, { key: "u-2", count: 1 }, { key: NOT_PROVIDED, count: 1, gap: "notProvided" }]);
    expect((await search(folder, { actor: NOT_PROVIDED })).count).toBe(1);
    expect((await ask(MIXED, "evidence_aggregate", { mode: "sourceIP" })).buckets[0]).toEqual({ key: "192.0.2.10", count: 8, sources: { cloudTrail: 2, ocsf: 6 } });
  });

  it(`search the other classes by their own fields (${ac(13)})`, async () => {
    const all = ocsfWith(...examples);
    const classes = async (args: Json) => (await search(all, args)).events.map((e: Json) => e.class);
    expect(await classes({ contains: "www.example" })).toEqual(["dns-lookup"]);
    expect(await classes({ contains: "report.csv" })).toEqual(["data-access"]);
    expect(await classes({ sourceIP: "198.51.100.20" })).toEqual(["network-connection"]);
    expect(await classes({ sourceIP: "server-1" })).toEqual(["dns-lookup"]);
    // The finding is no event.
    expect((await classes({})).length).toBe(7);
  });
});

describe("a field of an event", () => {
  it(`that is absent, or has the wrong type, is named and stops nothing (${ac(17)})`, async () => {
    const event = await shown({ ...apiActivity, src_endpoint: { ip: ["192.0.2.10"] }, cloud: undefined, api: "text", http_request: { user_agent: 5 } });
    expect(event).toMatchObject({ sourceIP: NOT_READABLE, region: NOT_PROVIDED, operation: NOT_READABLE, service: NOT_READABLE, userAgent: NOT_READABLE });
    expect(event.notReadable).toEqual(["service", "operation", "sourceIP", "userAgent"]);
    expect(event.notShown).toEqual(expect.arrayContaining(["api", "src_endpoint", "http_request"]));
  });

  it.each(examples.map((event) => [event.class_uid, event] as const))(`can hold anything in an event of class %i (${ac(17)})`, async (class_uid, event) => {
    const odd = [null, "text", 5, true, [], [null], {}, { x: [{}] }];
    const fields = [...new Set(copiedFrom(class_uid).map((path) => path.split(".")[0]))].filter((name) => name !== "metadata");
    const events = fields.flatMap((name) => odd.map((value) => ({ ...event, [name]: value })));
    const folder = ocsfWith(...events);
    const { count, coverage } = await ask(folder, class_uid === 2004 ? "get_original" : "evidence_search", class_uid === 2004 ? { id: "x" } : { limit: 1000 });
    if (class_uid !== 2004) expect(count).toBe(events.length);
    expect(coverage).toBeUndefined();
    expect(await entryOf(folder)).toMatchObject({ state: "available", events: events.length });
  });

  it(`can be nested very deep or be at the end of its range, in every tool (${ac(17)})`, async () => {
    // Written as text, because `JSON.stringify` cannot write such a value.
    const deep = `${'{"a":'.repeat(20_000)}1${"}".repeat(20_000)}`;
    const events = examples.flatMap((event) => {
      const names = Object.keys(event).filter((name) => !["class_uid", "time", "metadata"].includes(name));
      const nested = [...names, "nothing"].map((name) => `${JSON.stringify({ ...event, [name]: undefined }).slice(0, -1)},${JSON.stringify(name)}:${deep}}`);
      const extreme = [{ time: 8.64e15 }, { time: -8.64e15 }, { activity_id: 1e300 }, { status_id: -1 }, { severity_id: 1e300 }];
      return [...nested, ...extreme.map((more) => JSON.stringify({ ...event, ...more }))];
    });
    const folder = bundleWith({ "o.jsonl": events.join("\n") }, listed("o.jsonl", "ocsf"));
    const tools = ["list_sources", "evidence_search", "list_findings", "dns_search", "network_search", "data_access_search"];
    await withServer(new LocalBundleBackend(folder), async (send) => {
      // An answer with an error would be thrown.
      for (const tool of tools) await send(tool);
      for (const mode of ["operation", "actor", "sourceIP", "region", "service"]) await send("evidence_aggregate", { mode });
      await send("evidence_search", { contains: "a", since: "2000-01-01" });
    });
    expect(await entryOf(folder)).toMatchObject({ state: "available", events: events.length, notParsed: 0 });
  });

  it(`can be nested very deep in an event without a usable time (${ac(16, 17)}, code-review F4)`, async () => {
    const deep = `${'{"a":'.repeat(20_000)}1${"}".repeat(20_000)}`;
    const line = `${JSON.stringify({ ...apiActivity, time: "never" }).slice(0, -1)},"unmapped":${deep}}`;
    const folder = ocsfWith(line, apiActivity);
    expect(await entryOf(folder)).toMatchObject({ state: "available", events: 2, noUsableTime: 1, notParsed: 0 });
    const { events } = await search(folder);
    expect(events).toHaveLength(2);
    expect((await ask(folder, "get_original", { id: events[0].original.id })).found).toBe(true);
  });

  it(`is counted as a gap of the source (${ac(17)})`, async () => {
    const { missingFields } = await entryOf(ocsfWith({ ...authentication, user: {} }, { ...userManagement, actor: undefined }, { ...apiActivity, actor: { user: 5 } }));
    expect(missingFields.find((entry: Json) => entry.field === "actor")).toEqual({ field: "actor", notProvided: 2, notReadable: 1 });
  });
});

describe("lines that cannot be used", () => {
  const unversioned = { ...apiActivity, metadata: { product: apiActivity.metadata.product } };
  const folder = bundleWith({ "o.jsonl": ["{broken", "[]", ...[unversioned, { ...apiActivity, class_uid: 1001 }, { ...apiActivity, time: "yesterday" }, apiActivity].map((e) => JSON.stringify(e))].join("\n") }, listed("o.jsonl", "ocsf"));

  it(`are counted, and the file is loaded (${ac(16)})`, async () => {
    expect(await entryOf(folder)).toMatchObject({ state: "available", events: 2, notParsed: 3, unknownKind: 1, noUsableTime: 1 });
    const { coverage, events } = await search(folder);
    expect(coverage).toMatchObject([{ source: "ocsf", complete: false, notParsed: 3, unknownKind: 1, noUsableTime: 1 }]);
    expect(coverage[0]).not.toHaveProperty("notLoaded");
    expect(events.map((e: Json) => e.eventTime)).toEqual(["yesterday", TIME]);
    expect(events[0].notReadable).toEqual(["eventTime"]);
    expect((await search(folder, { since: "1960-01-01" })).count).toBe(1);
  });

  it(`do not show the stand-in for a time (${ac(16)})`, async () => {
    const text = JSON.stringify(await search(ocsfWith({ ...apiActivity, time: undefined })));
    expect(text).not.toContain("1970");
    expect(JSON.parse(text).events[0]).toMatchObject({ eventTime: NOT_PROVIDED });
  });
});

describe("a file that is refused", () => {
  const old = { ...apiActivity, metadata: { ...apiActivity.metadata, version: "1.1.0" } };
  const files = {
    "sso/events.jsonl": lines(apiActivity, { ...old, class_uid: 1 }),
    "good.jsonl": lines(authentication),
    "dns.jsonl": lines(query()),
    "findings.json": JSON.stringify([finding()]),
  };
  const folder = bundleWith(files, listed("sso/events.jsonl", "ocsf"), listed("good.jsonl", "ocsf"), listed("dns.jsonl", "dns"), listed("findings.json", "findings"));
  const REASON = `"sso/events.jsonl": an event has OCSF version 1.1.0. Only version ${OCSF_VERSION} can be loaded.`;

  it(`is failed with the versions, and the other sources are described (${ac(14)})`, async () => {
    expect(await entryOf(folder)).toEqual({ source: "ocsf", state: "failed", reason: REASON });
    expect(await entryOf(folder, "dns")).toMatchObject({ state: "available", events: 1 });
    // The other file of the source is not described here, so the tool says where to look (code-review F3, F17).
    const { LIST_SOURCES_DESCRIPTION } = await import("../list-sources.js");
    expect(LIST_SOURCES_DESCRIPTION).toMatch(/for `ocsf` with several files, .* only the answers of those tools give their number and scopes; for another source, a tool that needs it can return an error/);
  });

  it(`gives no event, and every answer says so (${ac(14)})`, async () => {
    const { events, coverage } = await search(folder);
    expect(events.map((e: Json) => e.class).sort()).toEqual(["dns-lookup", "sign-in"]);
    expect(coverage).toEqual([{ source: "ocsf", complete: false, notLoaded: REASON, note: expect.stringContaining("does not mean that nothing happened") }]);
    expect((await ask(folder, "evidence_aggregate", { mode: "sourceIP" })).coverage).toEqual(coverage);
    expect(await ask(folder, "get_original", { id: "none" })).toMatchObject({ found: false, coverage });
    // The findings of another source are still found.
    const { original } = (await ask(folder, "list_findings")).findings[0];
    expect(await ask(folder, "get_original", { id: original.id })).toMatchObject({ found: true });
  });

  it("is named without the counts of the other file when get_original finds no record (code-review F21)", async () => {
    const both = bundleWith({ "bad.jsonl": lines(old), "good.jsonl": lines("{broken", apiActivity) }, listed("bad.jsonl", "ocsf"), listed("good.jsonl", "ocsf"));
    expect((await search(both)).coverage).toMatchObject([{ source: "ocsf", notLoaded: expect.any(String), notParsed: 1 }]);
    const { coverage } = await ask(both, "get_original", { id: "none" });
    expect(coverage).toEqual([{ source: "ocsf", complete: false, notLoaded: expect.stringContaining("1.1.0"), note: expect.stringMatching(/^`notLoaded` names files .* visibility gap\.$/) }]);
    expect(coverage[0].note).not.toContain("counts");
  });

  it.skipIf(process.getuid?.() === 0)(`has the same form when it cannot be opened (${ac(14)})`, async () => {
    const locked = bundleWith({ "o.jsonl": lines(apiActivity), "p.jsonl": lines(apiActivity) }, listed("o.jsonl", "ocsf"), listed("p.jsonl", "ocsf"));
    chmodSync(join(locked, "o.jsonl"), 0o000);
    const { count, coverage } = await search(locked);
    expect(count).toBe(1);
    expect(coverage[0].notLoaded).toBe('"o.jsonl" could not be opened or read (EACCES).');
    chmodSync(join(locked, "o.jsonl"), 0o600);
  });

  it("does not hide that its place is a link out of the folder, made after the start", async () => {
    const target = bundleWith({ "o.jsonl": lines(apiActivity) }, listed("o.jsonl", "ocsf"));
    const backend = new LocalBundleBackend(target);
    rmSync(join(target, "o.jsonl"));
    symlinkSync(join(MIXED, "sso/events.jsonl"), join(target, "o.jsonl"));
    const { matched } = await backend.searchEvents({});
    expect(matched).toBe(0);
    expect((await backend.coverage("ocsf")).notLoaded).toContain("o.jsonl");
    expect((await backend.describeSource("ocsf")).state).toBe("failed");
  });

  it("has a short text for many files", async () => {
    const names = Array.from({ length: 30 }, (_, i) => `${i}.jsonl`);
    const many = bundleWith(Object.fromEntries(names.map((name) => [name, lines(old)])), ...names.map((name) => listed(name, "ocsf")));
    const { coverage } = await search(many);
    expect(coverage[0].notLoaded.match(/1\.1\.0/g)).toHaveLength(5);
    expect(coverage[0].notLoaded).toMatch(/ 25 more files could not be loaded\.$/);
  });
});

describe("the setting for sources without a scope", () => {
  it(`takes ocsf (${ac(19)})`, async () => {
    const folder = ocsfWith({ ...apiActivity, cloud: undefined });
    const statuses = async (accepted?: string) => (await ask(folder, "evidence_search", {}, readScopePolicy("tenant:example-org", accepted))).events.map((e: Json) => e.scopeStatus);
    expect(await statuses()).toEqual(["blocked"]);
    expect(await statuses("ocsf")).toEqual(["accepted"]);
  });
});

describe("a bundle without an OCSF file", () => {
  it.each([["has no manifest", []], ["has a manifest", [listed("dns-queries.jsonl", "dns")]]])(`that %s does not name the source, except in list_sources (${ac(23)})`, async (_what, entries) => {
    const folder = bundleWith({ "dns-queries.jsonl": lines(query()) }, ...entries);
    expect((await search(folder)).searched.map(({ source }: Json) => source)).not.toContain("ocsf");
    for (const [tool, args] of [["evidence_aggregate", { mode: "sourceIP" }], ["list_findings", {}], ["get_original", { id: "x" }]] as const) {
      expect(JSON.stringify(await ask(folder, tool, args)), tool).not.toContain("ocsf");
    }
    expect(await entryOf(folder)).toEqual({ source: "ocsf", state: "absent" });
  });

  it("does not load a file under a name that looks like one", async () => {
    expect(await entryOf(bundleWith({ "ocsf.jsonl": lines(detectionFinding) }))).toEqual({ source: "ocsf", state: "absent" });
  });
});
