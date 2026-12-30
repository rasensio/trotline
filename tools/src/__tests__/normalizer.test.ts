import { describe, expect, it } from "vitest";
import {
  normalizeRecord,
  type Conversion,
  type EvidenceScope,
  type NormalizedEvent,
  type Normalizer,
} from "../normalizer.js";
import { apiActivity, authentication } from "./ocsf/examples.js";

const TENANT: EvidenceScope = { type: "tenant", id: "example-tenant" };
const OTHER: EvidenceScope = { type: "tenant", id: "example-tenant-2" };

const returning = (conversion: Conversion): Normalizer => ({ convert: () => conversion });
const signIn: NormalizedEvent = { event: authentication, missing: [] };

/** Stands in for a source with one JSON record per line. */
const standIn: Normalizer = {
  convert(original) {
    if (typeof original !== "string") return { outcome: "unparsed", reason: "not text" };
    // Throws on invalid JSON, with part of the record in the message.
    const kind: unknown = JSON.parse(original).kind;
    if (kind === "sign-in") return { outcome: "converted", events: [signIn] };
    if (kind === "heartbeat") return { outcome: "no-event", reason: "a heartbeat is no activity" };
    return { outcome: "unclassified", reason: "the kind of record is not known" };
  },
};

describe("normalizeRecord", () => {
  it("carries several events from one record, each with its own missing fields (20261227-normalizer-interface/AC-1, 20261227-normalizer-interface/AC-6)", () => {
    const events: [NormalizedEvent, NormalizedEvent] = [
      { event: authentication, missing: ["src_endpoint.ip"] },
      { event: apiActivity, missing: ["actor.user.uid", "resources[].name"] },
    ];
    const result = normalizeRecord(returning({ outcome: "converted", events }), "record", { scope: TENANT });
    expect(result).toEqual({ outcome: "converted", events, original: "record", scope: TENANT });
  });

  it("does not let a converted record have no event (20261227-normalizer-interface/AC-1, 20261227-normalizer-interface/AC-2)", () => {
    // The build fails when this stops being an error.
    // @ts-expect-error an empty list is not allowed
    const empty: Conversion = { outcome: "converted", events: [] };
    expect(empty.outcome).toBe("converted");
  });

  it.each(["no-event", "unparsed", "unclassified"] as const)("carries the reason for %s (20261227-normalizer-interface/AC-2)", (outcome) => {
    const result = normalizeRecord(returning({ outcome, reason: "fixed text" }), "record", { scope: TENANT });
    expect(result).toEqual({ outcome, reason: "fixed text", original: "record", scope: TENANT });
  });

  it("accounts for every record of a set, also after a crash (20261227-normalizer-interface/AC-3)", () => {
    const records = ['{"kind":"sign-in"}', "{ broken", '{"kind":"heartbeat"}', '{"kind":"new"}', 7, '{"kind":"sign-in"}'];
    const results = records.map((record) => normalizeRecord(standIn, record, { scope: TENANT }));
    expect(results.map(({ outcome }) => outcome)).toEqual([
      "converted",
      "unparsed",
      "no-event",
      "unclassified",
      "unparsed",
      "converted",
    ]);
    expect(results.map(({ original }) => original)).toEqual(records);
  });

  it("does not repeat the text of a crash (20261227-normalizer-interface/AC-2)", () => {
    const record = "planted-secret";
    // Guards against a runtime that no longer puts the record into the message.
    expect(() => JSON.parse(record)).toThrow(/planted/);
    const result = normalizeRecord(standIn, record, { scope: TENANT });
    expect(result).toEqual({
      outcome: "unparsed",
      reason: "the normalizer failed on this record",
      original: record,
      scope: TENANT,
    });
  });

  it("returns the original as the same value (20261227-normalizer-interface/AC-5)", () => {
    const record = { nested: { list: [1, null] } };
    const before = structuredClone(record);
    for (const conversion of [
      { outcome: "converted", events: [signIn] },
      { outcome: "unparsed", reason: "fixed text" },
    ] satisfies Conversion[]) {
      const { original } = normalizeRecord(returning(conversion), record, { scope: TENANT });
      expect(original).toBe(record);
      expect(original).toEqual(before);
    }
  });

  it.each<[string, Conversion["scope"], EvidenceScope, EvidenceScope]>([
    ["the record", OTHER, TENANT, OTHER],
    ["the record, when the context has none", OTHER, "unknown", OTHER],
    ["the context, when the record has none", undefined, TENANT, TENANT],
    ["the context, when the record says unknown", "unknown", TENANT, TENANT],
    ["the context, when the record has a blank ID", { type: "tenant", id: " " }, TENANT, TENANT],
    ["the context, when the record has a blank type", { type: "" as "tenant", id: "example-tenant-2" }, TENANT, TENANT],
    ["the context, when the record has another type (20261227-typed-scopes/AC-1)", { type: "region" as "tenant", id: "example" }, TENANT, TENANT],
    ["nobody", undefined, "unknown", "unknown"],
    ["nobody, when the one in the record cannot be read (code-review F1)", "unreadable", TENANT, "unknown"],
    ["nobody, when the context has a blank ID", undefined, { type: "tenant", id: "" }, "unknown"],
    ["nobody, when the types are in capitals (20261227-typed-scopes/AC-1)", { type: "Tenant" as "tenant", id: "a" }, { type: "ACCOUNT" as "account", id: "b" }, "unknown"],
  ])("takes the scope from %s (20261227-normalizer-interface/AC-7)", (_from, fromRecord, given, expected) => {
    for (const conversion of [
      { scope: fromRecord, outcome: "converted", events: [signIn] },
      { scope: fromRecord, outcome: "unclassified", reason: "fixed text" },
    ] satisfies Conversion[]) {
      expect(normalizeRecord(returning(conversion), "record", { scope: given }).scope).toEqual(expected);
    }
  });

  it.each<[string, unknown]>([
    ["null", null],
    ["a numeric ID", { type: "account", id: 123456789012 }],
    ["no ID", { type: "account" }],
    ["plain text", "example-tenant"],
  ])("does not throw on a scope that is %s (20261227-normalizer-interface/AC-3, code-review F2)", (_name, value) => {
    // Stands in for a scope taken from parsed JSON, which the compiler cannot check.
    const scope = value as EvidenceScope;
    const conversion: Conversion = { scope, outcome: "no-event", reason: "fixed text" };
    expect(normalizeRecord(returning(conversion), "record", { scope: TENANT }).scope).toEqual(TENANT);
    expect(normalizeRecord(returning(conversion), "record", { scope }).scope).toBe("unknown");
  });

  it.each<[string, unknown]>([
    ["undefined", undefined],
    ["null", null],
    ["text", "converted"],
    ["an unknown outcome", { outcome: "skipped" }],
    ["a promise", Promise.resolve({ outcome: "no-event", reason: "fixed text" })],
    ["no events", { outcome: "converted" }],
    ["an empty list of events", { outcome: "converted", events: [] }],
    ["events that are no list", { outcome: "converted", events: signIn }],
    ["no reason", { outcome: "unparsed" }],
    ["a reason that is no text", { outcome: "no-event", reason: 7 }],
    ["an inherited outcome", Object.create({ outcome: "no-event", reason: "fixed text" })],
    ["a scope that throws", { outcome: "no-event", reason: "fixed text", get scope() { throw new Error("planted"); } }],
  ])("reports a normalizer that returns %s as failed (20261227-normalizer-interface/AC-3, code-review F2 and F12)", (_name, value) => {
    expect(normalizeRecord(returning(value as Conversion), "record", { scope: TENANT })).toEqual({
      outcome: "unparsed",
      reason: "the normalizer failed on this record",
      original: "record",
      scope: TENANT,
    });
  });

  it("gives the context to the normalizer (20261227-normalizer-interface/AC-7)", () => {
    const seen: unknown[] = [];
    const normalizer: Normalizer = {
      convert(original, context) {
        seen.push(original, context);
        return { outcome: "no-event", reason: "fixed text" };
      },
    };
    const context = { scope: TENANT };
    normalizeRecord(normalizer, "record", context);
    expect(seen).toEqual(["record", context]);
    // An unusable scope reaches the normalizer as "unknown", as it does the result (code-review F13).
    normalizeRecord(normalizer, "record", { scope: { type: "tenant", id: " " } });
    expect(seen.slice(2)).toEqual(["record", { scope: "unknown" }]);
  });
});
