/**
 * Checks the example source AcmeDocs where it is registered. adding-a-source-example.test.ts copies this file
 * as a test into a copy of the project. Here it only compiles: no test run picks it up.
 *
 * The expected values were written by hand from the lines of events.jsonl. The example has a test of its own,
 * and this one does not rely on it.
 *
 * Verifies: 20261227-add-a-source-guide/AC-10, 20261227-add-a-source-guide/AC-11
 */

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

  it("gives the linked technique of each event in catalog_lookup", async () => {
    const links = (JSON.parse(read("catalog/packs/acme-docs.json")) as { entries: { event: string; technique: string }[] }).entries;
    expect(links.length).toBeGreaterThan(0);
    for (const { event, technique } of links) {
      const { techniques } = await ask("catalog_lookup", { event });
      expect(techniques.map(({ id }: Json) => id), event).toEqual([technique]);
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
