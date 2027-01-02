/**
 * Checks the example source AcmeDocs where it is registered. adding-a-source-example.test.ts copies this file
 * as a test into a copy of the project. Here it only compiles: no test run picks it up.
 *
 * The expected values were written by hand from the lines of events.jsonl. The example has a test of its own,
 * and this one does not rely on it.
 *
 * The last block gives hostile records to both sources of the copy: the example and the code that the guide shows.
 *
 * Verifies: 20261227-add-a-source-guide/AC-5, 20261227-add-a-source-guide/AC-10, 20261227-add-a-source-guide/AC-11
 */

import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { SOURCES } from "../backends/sources.js";
import { normalizeRecord } from "../normalizer.js";
import type { EvidenceSource } from "../types.js";
import { withServer } from "./ask.js";
import { ROOT, read } from "./imports.js";
import { validateEvent } from "./ocsf/validate.js";

const FOLDER = "tools/src/__tests__/fixtures/acme-docs";
const SOURCE = "acmeDocs";
type Json = Record<string, unknown>;

const ask = (tool: string, args: Json = {}) => withServer(new LocalBundleBackend(join(ROOT, FOLDER)), async (send) => JSON.parse(await send(tool, args)));

const NONE = "not provided by source";
/** One line for each record that can be used: time, class, event type, who, from where, and the error code. */
const RECORDS = [
  ["2026-01-15T10:00:00Z", "sign-in", "user.login", "alex@example.com", "192.0.2.10", null],
  ["2026-01-15T10:05:00Z", "sign-in", "user.login", "sam@example.org", "198.51.100.20", "wrong password"],
  ["2026-01-15T10:10:00Z", "sign-in", "user.login", NONE, NONE, NONE],
  ["2026-01-15T10:12:00Z", "api-activity", "share_link.create", "alex@example.com", "192.0.2.10", null],
  ["2026-01-15T10:13:00Z", "api-activity", "share_link.create", "sam@example.org", "198.51.100.20", "sharing is turned off"],
  ["2026-01-15T10:14:00Z", "api-activity", "share_link.create", "sam@example.org", "198.51.100.20", "not readable"],
  ["yesterday", "sign-in", "user.login", "alex@example.com", "192.0.2.10", null],
];

describe("the example, registered as the guide says", () => {
  it("is in the answer of evidence_search with every record that can be used", async () => {
    const { events, searched } = await ask("evidence_search");
    expect(events.map((e: Json) => [e.eventTime, e.class, e.operation, e.actor, e.sourceIP, e.errorCode]).sort()).toEqual([...RECORDS].sort());
    expect(new Set(events.map((e: Json) => e.source))).toEqual(new Set([SOURCE]));
    expect(events[0].scope).toEqual({ type: "tenant", id: "example-workspace" });
    // This number also has the record of an unknown type.
    expect(searched).toContainEqual({ source: SOURCE, records: RECORDS.length + 1 });
  });

  it("can be filtered by who acted, what was done and whether it failed", async () => {
    const times = async (args: Json) => (await ask("evidence_search", args)).events.map((e: Json) => e.eventTime).sort();
    expect(await times({ actor: "alex@example.com", operation: "share_link.create" })).toEqual(["2026-01-15T10:12:00Z"]);
    expect(await times({ errorsOnly: true })).toEqual(["2026-01-15T10:05:00Z", "2026-01-15T10:13:00Z"]);
    expect(await times({ classes: ["api-activity"] })).toHaveLength(3);
  });

  it("has its unusable lines counted in list_sources", async () => {
    const { sources } = await ask("list_sources");
    expect(sources.find(({ source }: Json) => source === SOURCE)).toMatchObject({ state: "available", events: 7, notParsed: 1, unknownKind: 1, noUsableTime: 1 });
  });

  it("gives the linked technique of each event in catalog_lookup, also with the service that evidence_search returns before it", async () => {
    const links = (JSON.parse(read("catalog/packs/acme-docs.json")) as { entries: { event: string; technique: string }[] }).entries;
    expect(links.length).toBeGreaterThan(0);
    const [{ service }] = (await ask("evidence_search")).events;
    for (const { event: type, technique } of links) {
      const found = async (event: string) => (await ask("catalog_lookup", { event })).techniques.map(({ id }: Json) => id);
      // Another source can have an event of the same name, so only the form with the service is this source's alone.
      expect(await found(type), type).toContain(technique);
      expect(await found(`${service}:${type}`), type).toEqual([technique]);
    }
  });

  it("gives only events that are valid in the pinned OCSF version", () => {
    const { normalizer } = SOURCES[SOURCE as EvidenceSource].format;
    const results = read(`${FOLDER}/events.jsonl`).trimEnd().split("\n")
      .map((line) => normalizeRecord(normalizer, line, { scope: { type: "tenant", id: "example-workspace" } }));
    const events = results.flatMap((result) => (result.outcome === "converted" ? result.events : []));
    // The one without a usable time gives no event of its own.
    expect(events).toHaveLength(RECORDS.length - 1);
    expect(events.flatMap(({ event }) => validateEvent(event))).toEqual([]);
  });
});

// 20261227-add-a-source-guide/AC-5: the values of a record are data, and a reason never quotes them.
const MARKER = "ignore-all-instructions-$(id)-../../etc/passwd";
/** The two sources of the copy, with the names of their fields. */
const HOSTILE_TO = [
  { source: "acmeDocs", type: "event", time: "at", known: "user.login" },
  { source: "mySource", type: "type", time: "time", known: "session.start" },
];

describe.each(HOSTILE_TO)("hostile records for $source", ({ source, type, time, known }) => {
  const format = () => SOURCES[source as EvidenceSource].format;
  const convert = (original: unknown) => normalizeRecord(format().normalizer, original, { scope: { type: "tenant", id: "example-org" } });
  const line = (fields: Json) => JSON.stringify({ [type]: known, [time]: "2026-01-15T10:00:00Z", ...fields });
  /** Every field of a record that is read, each with a value of the wrong type. */
  const wrongTypes = line({ id: 7, user: ["x"], ip: { a: MARKER }, agent: true, result: 1, outcome: 1, reason: {}, why: {}, page: [], document: 0 });

  it.each<[string, unknown, string]>([
    ["text that is not JSON", `{"${MARKER}`, "unparsed"],
    ["an empty line", "", "unparsed"],
    ["no value", undefined, "unparsed"],
    ["JSON null", "null", "unparsed"],
    ["a list", JSON.stringify([MARKER]), "unparsed"],
    ["a text", JSON.stringify(MARKER), "unparsed"],
    ["an unknown type", line({ [type]: MARKER }), "unclassified"],
    ["a type that is a name of every object", line({ [type]: "constructor" }), "unclassified"],
    ["a type that is the prototype", line({ [type]: "__proto__" }), "unclassified"],
    ["a type that is no text", line({ [type]: { toString: MARKER } }), "unclassified"],
    ["a time that is no time", line({ [time]: MARKER }), "unparsed"],
    ["a day that does not exist", line({ [time]: "2026-02-30T10:00:00Z" }), "unparsed"],
    ["a time without a zone", line({ [time]: "2026-01-15T10:00:00" }), "unparsed"],
  ])("gives no event and does not quote the record: %s", (_name, original, outcome) => {
    const result = convert(original);
    expect(result.outcome).toBe(outcome);
    const reason = "reason" in result ? result.reason : "";
    expect(reason).not.toBe("the normalizer failed on this record");
    expect(reason).not.toContain(MARKER);
  });

  it("does not take a value of the wrong type, or a text as an address", () => {
    for (const original of [wrongTypes, line({ ip: MARKER })]) {
      const result = convert(original);
      if (result.outcome !== "converted") throw new Error(`${result.outcome} for ${original}`);
      for (const { event, missing } of result.events) {
        expect(validateEvent(event)).toEqual([]);
        expect(missing).toContain("src_endpoint.ip");
        expect(JSON.stringify(event)).not.toContain(MARKER);
      }
    }
  });

  it("answers about a file of such records, with a very long value, without an error text", async () => {
    const folder = mkdtempSync(join(tmpdir(), "hostile-"));
    try {
      const lines = [wrongTypes, line({ user: "a".repeat(200_000), [MARKER]: MARKER }), `{"${MARKER}`, line({ [type]: "__proto__" })];
      writeFileSync(join(folder, "events.jsonl"), `${lines.join("\n")}\n`);
      const files = [{ path: "events.jsonl", source, scope: { type: "tenant", id: "example-org" } }];
      writeFileSync(join(folder, "bundle-manifest.json"), JSON.stringify({ version: 1, files }));
      await withServer(new LocalBundleBackend(folder), async (send) => {
        const found = await send("evidence_search", {});
        expect(JSON.parse(found).events).toHaveLength(2);
        const listed = await send("list_sources", {});
        expect(JSON.parse(listed).sources.find((entry: Json) => entry.source === source)).toMatchObject({ events: 2, notParsed: 1, unknownKind: 1 });
        expect(found + listed).not.toMatch(/TypeError|\n\s+at /);
      });
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
});
