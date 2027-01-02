// tools/src/__tests__/acme-docs.test.ts
/** The source `acmeDocs`: records of AcmeDocs in a bundle with a manifest. */

import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { acmeDocsLog } from "../acme-docs/log.js";
import { normalizeRecord } from "../normalizer.js";
import { withServer } from "./ask.js";
import { ROOT, read } from "./imports.js";
import { validateEvent } from "./ocsf/validate.js";

const FOLDER = "tools/src/__tests__/fixtures/acme-docs";
const LINES = read(`${FOLDER}/events.jsonl`).trimEnd().split("\n");

/** What a tool answers about the bundle. */
const ask = (tool: string, args: Record<string, unknown> = {}) =>
  withServer(new LocalBundleBackend(join(ROOT, FOLDER)), async (send) => JSON.parse(await send(tool, args)));

describe("the normalizer", () => {
  const results = LINES.map((line) => normalizeRecord(acmeDocsLog, line, { scope: { type: "tenant", id: "example-workspace" } }));

  it("gives each record the right outcome", () => {
    expect(results.map(({ outcome }) => outcome)).toEqual([
      "converted", "converted", "converted", "converted", "converted", "converted", "unparsed", "unclassified", "unparsed",
    ]);
  });

  it("gives only valid OCSF events", () => {
    for (const result of results) {
      if (result.outcome === "converted") expect(result.events.flatMap(({ event }) => validateEvent(event))).toEqual([]);
    }
  });

  it("names what a record lacks", () => {
    const [, , onlyTypeAndTime, , , withoutDocument] = results;
    expect(onlyTypeAndTime.outcome === "converted" && onlyTypeAndTime.events[0].missing).toEqual([
      "metadata.original_event_uid", "src_endpoint.ip", "severity_id", "status_id", "user.name",
    ]);
    expect(withoutDocument.outcome === "converted" && withoutDocument.events[0].missing).toEqual(["resources[].name", "severity_id"]);
  });
});

describe("the tools", () => {
  it("return the events", async () => {
    const { events } = await ask("evidence_search");
    // The record without a usable time is returned too.
    expect(events).toHaveLength(7);
    expect(events).toContainEqual(
      expect.objectContaining({
        source: "acmeDocs", class: "sign-in", eventTime: "2026-01-15T10:00:00Z", operation: "user.login", actor: "alex@example.com",
        sourceIP: "192.0.2.10", userAgent: "example-browser/1.0", signInResult: "succeeded", errorCode: null,
      }),
    );
    expect(events).toContainEqual(
      expect.objectContaining({
        source: "acmeDocs", class: "sign-in", eventTime: "2026-01-15T10:05:00Z", operation: "user.login", actor: "sam@example.org",
        sourceIP: "198.51.100.20", signInResult: "failed", errorCode: "wrong password",
      }),
    );
    // Which document was shared is not in the answer, but the answer says so.
    expect(events).toContainEqual(
      expect.objectContaining({
        class: "api-activity", eventTime: "2026-01-15T10:12:00Z", operation: "share_link.create", actor: "alex@example.com",
        errorCode: null, notShown: ["id", "outcome", "document"],
      }),
    );
    expect(events).toContainEqual(
      expect.objectContaining({ class: "api-activity", eventTime: "2026-01-15T10:13:00Z", actor: "sam@example.org", errorCode: "sharing is turned off" }),
    );
    // A record with only its type and time. Each list of gaps is in the order of the returned fields, and errorCode comes last.
    expect(events).toContainEqual(
      expect.objectContaining({
        eventTime: "2026-01-15T10:10:00Z", actor: "not provided by source", signInResult: "unclear", errorCode: "not provided by source",
        notProvided: ["region", "sourceIP", "userAgent", "actor", "errorCode"],
      }),
    );
    // The outcome is neither "ok" nor "denied".
    expect(events).toContainEqual(expect.objectContaining({ eventTime: "2026-01-15T10:14:00Z", errorCode: "not readable", notReadable: ["errorCode"] }));
  });

  it("count the lines that cannot be used", async () => {
    const { sources } = await ask("list_sources");
    expect(sources.find(({ source }: { source: string }) => source === "acmeDocs")).toMatchObject({
      state: "available", events: 7, notParsed: 1, unknownKind: 1, noUsableTime: 1,
    });
  });

  it.each([
    ["user.login", "T1078.004"],
    ["share_link.create", "T1537"],
  ])("give the technique of %s", async (event, technique) => {
    const idsFor = async (name: string) => (await ask("catalog_lookup", { event: name })).techniques.map(({ id }: { id: string }) => id);
    // Another source can have an event of the same name. With the service before it, it is only this one's.
    expect(await idsFor(event)).toContain(technique);
    expect(await idsFor(`AcmeDocs:${event}`)).toEqual([technique]);
  });
});
