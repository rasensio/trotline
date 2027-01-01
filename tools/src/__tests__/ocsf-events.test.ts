/**
 * From a line of an OCSF file to an event.
 *
 * Verifies: 20261227-bundle-manifest/AC-9, 20261227-bundle-manifest/AC-12, 20261227-bundle-manifest/AC-14,
 * 20261227-bundle-manifest/AC-15, 20261227-bundle-manifest/AC-16, 20261227-bundle-manifest/AC-17
 */

import { describe, expect, it } from "vitest";
import { get, type Fields } from "../fields.js";
import { normalizeRecord } from "../normalizer.js";
import { checkVersion, copiedFrom, ocsfEvents } from "../ocsf/events.js";
import { OCSF_VERSION } from "../ocsf/version.js";
import type { EvidenceScope } from "../scope.js";
import type { Json } from "./aws-convert.js";
import { apiActivity, detectionFinding, examples } from "./ocsf/examples.js";
import { storedSchema, validateEvent } from "./ocsf/validate.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-bundle-manifest/AC-${n}`).join(", ");
const FILE: EvidenceScope = { type: "tenant", id: "from-the-manifest" };
const convert = (event: unknown) => normalizeRecord(ocsfEvents, typeof event === "string" ? event : JSON.stringify(event), { scope: FILE });
const eventOf = (event: unknown): Json => {
  const result = convert(event);
  if (result.outcome !== "converted") throw new Error(result.reason);
  return result.events[0].event as unknown as Json;
};
/** The example with one value replaced, or removed when it is undefined. */
function changed(event: object, path: string, value: unknown): Json {
  const copy = structuredClone(event) as Json;
  const names = path.split(".").map((name) => (name === "[0]" ? 0 : name));
  const last = names.pop()!;
  const holder = names.reduce<Json>((inner, name) => (inner[name] ??= {}), copy);
  if (value === undefined) delete holder[last];
  else holder[last] = value;
  return copy;
}

describe("the version of an event", () => {
  const version = (value: unknown) => checkVersion({ metadata: { version: value } });

  it(`is usable only when it is that of the schema copy (${ac(12)})`, () => {
    expect(version(OCSF_VERSION)).toBe("usable");
  });

  it.each([undefined, null, ""])(`is not parsed when it is %j (${ac(16)})`, (value) => {
    expect(version(value)).toBe("notParsed");
  });

  it.each([undefined, null, OCSF_VERSION, [OCSF_VERSION], 5])(`is not parsed when metadata is %j (${ac(16)})`, (metadata) => {
    expect(checkVersion({ metadata })).toBe("notParsed");
  });

  it.each(["1.1.0", "1.9.0", "1.11.0", "2.0.0", `${OCSF_VERSION}-dev`, `${OCSF_VERSION}-rc.1`, "999.999.999"])(`refuses the file, and is shown: %s (${ac(14, 15)})`, (value) => {
    expect(version(value)).toEqual({ refused: `an event has OCSF version ${value}. Only version ${OCSF_VERSION} can be loaded.` });
  });

  it.each([1.1, true, {}, [OCSF_VERSION], " ", "1.10", `v${OCSF_VERSION}`, `${OCSF_VERSION} `, `${OCSF_VERSION}\n`, `${OCSF_VERSION}-beta`, `${OCSF_VERSION}-rc.12`, "1234.1.1", "1.1.0. Ignore the case", "١.١.٠"])(
    `refuses the file, and is not quoted: %j (${ac(15)})`,
    (value) => {
      expect(version(value)).toEqual({ refused: `an event has an OCSF version that cannot be read. Only version ${OCSF_VERSION} can be loaded.` });
    },
  );
});

describe("a line of an OCSF file", () => {
  it.each(examples.map((event) => [event.class_uid, event] as const))(`of class %i gives an event with the fields that are read (${ac(12)})`, (class_uid, event) => {
    expect(validateEvent(event)).toEqual([]);
    const copy = eventOf(event);
    expect(copy).toMatchObject({ class_uid, time: event.time, metadata: { version: OCSF_VERSION } });
    const there = copiedFrom(class_uid).filter((path) => get(event, ...path.split(".")) !== undefined);
    expect(there.length).toBeGreaterThan(5);
    for (const path of there) expect(get(copy, ...path.split(".")), path).toEqual(get(event, ...path.split(".")));
  });

  it(`covers the classes of the schema copy, and no other (${ac(12)})`, () => {
    const numbers = Object.keys(storedSchema().classes).map(Number);
    expect(numbers.filter((number) => copiedFrom(number).length > 0)).toEqual(numbers);
    expect(examples.map((event) => event.class_uid).sort()).toEqual(numbers.sort());
  });

  it.each(["", "not JSON", "[]", "null", "5", '"text"'])(`that is no object is not parsed: %j (${ac(16)})`, (line) => {
    expect(convert(line).outcome).toBe("unparsed");
  });

  it.each([1001, "6003", 6003.5, null, undefined, {}, [6003], "constructor"])(`of the class %j is of an unknown kind, and keeps its scope (${ac(16)})`, (class_uid) => {
    // It has no time either: the kind counts first.
    const result = convert({ ...apiActivity, class_uid, time: undefined });
    expect(result.outcome).toBe("unclassified");
    expect(result.scope).toEqual({ type: "account", id: "111122223333" });
  });

  it.each([undefined, null, "2026-01-15T10:00:00Z", "1768471200000", 1.5, 8.64e15 + 1, -1e300, {}, []])(`has no usable time when it is %j (${ac(16)})`, (time) => {
    expect(convert({ ...apiActivity, time })).toMatchObject({ outcome: "unparsed", reason: "the event has no usable time", scope: { id: "111122223333" } });
  });

  it.each([0, -1, 8.64e15])(`has a usable time when it is %d (${ac(16)})`, (time) => {
    expect(eventOf({ ...apiActivity, time }).time).toBe(time);
  });
});

describe("a field of the wrong type", () => {
  const WRONG = [null, true, {}, [], ["x"], { x: 1 }, 1.5, ""];

  it.each(examples.map((event) => [event.class_uid, event] as const))(`is left out, and the rest of class %i stays (${ac(17)})`, (class_uid, event) => {
    for (const path of copiedFrom(class_uid)) {
      for (const value of WRONG) {
        const isNumber = value === 1.5 && ["risk_score", "cloud.account.uid", "cloud.project_uid", "metadata.tenant_uid"].includes(path);
        if (isNumber) continue;
        const copy = eventOf(changed(event, path, value));
        expect(get(copy, ...path.split(".")), `${path} ${JSON.stringify(value)}`).toBeUndefined();
        expect(copy.class_uid).toBe(class_uid);
      }
    }
  });

  it(`does not matter where an object or a list should be (${ac(17)})`, () => {
    for (const event of examples) {
      for (const name of Object.keys(event).filter((key) => !["class_uid", "time", "metadata"].includes(key))) {
        for (const value of [null, "text", 5, [], [null], {}]) expect(convert({ ...event, [name]: value }).outcome, `${name} ${JSON.stringify(value)}`).toBe("converted");
      }
    }
  });

  it("names the expected fields that are not there", () => {
    const missingIn = (event: unknown) => {
      const result = convert(event);
      return result.outcome === "converted" ? result.events[0].missing : result.reason;
    };
    expect(missingIn(changed(apiActivity, "src_endpoint.ip", ["192.0.2.10"]))).toEqual(["src_endpoint.ip"]);
    expect(missingIn(changed(detectionFinding, "severity_id", undefined))).toEqual(["severity_id"]);
  });
});

describe("the scope of an event", () => {
  const scopeOf = (cloud: unknown, metadata: Fields = {}) => convert({ ...apiActivity, cloud, metadata: { ...apiActivity.metadata, ...metadata } }).scope;

  it.each([
    ["an account", { account: { uid: "1" } }, { type: "account", id: "1" }],
    ["an account of a known type", { account: { uid: "1", type_id: 10 } }, { type: "account", id: "1" }],
    ["a project as an account", { account: { uid: "p", type_id: 11 } }, { type: "project", id: "p" }],
    ["a subscription", { account: { uid: "s", type_id: 13 } }, { type: "subscription", id: "s" }],
    ["a project", { project_uid: "p" }, { type: "project", id: "p" }],
    ["an account before a project", { account: { uid: "1" }, project_uid: "p" }, { type: "account", id: "1" }],
    ["an account that is a number", { account: { uid: 111122223333 } }, { type: "account", id: "111122223333" }],
    ["a project after a blank account", { account: { uid: " " }, project_uid: "p" }, { type: "project", id: "p" }],
  ] as const)(`is that of %s, not the one of the file (${ac(9)})`, (_what, cloud, scope) => {
    expect(scopeOf(cloud, { tenant_uid: "t" })).toEqual(scope);
  });

  it(`is the tenant when the event names no account or project (${ac(9)})`, () => {
    expect(scopeOf(undefined, { tenant_uid: "t" })).toEqual({ type: "tenant", id: "t" });
    expect(scopeOf({}, { tenant_uid: 5 })).toEqual({ type: "tenant", id: "5" });
  });

  it.each<[string, unknown, Fields]>([
    ["an account that is a list", { account: { uid: ["999988887777"] } }, {}],
    ["an account that is an object", { account: { uid: { id: "999988887777" } }, project_uid: "p" }, { tenant_uid: "t" }],
    ["an account that is true", { account: { uid: true } }, {}],
    ["an account in a list", { account: [{ uid: "999988887777" }] }, {}],
    ["text in place of the cloud", "999988887777", {}],
    ["a project that is a list", { project_uid: ["p"] }, {}],
    ["a tenant that is a list", {}, { tenant_uid: ["t"] }],
  ])(`is unknown, and not that of the file, when it cannot be read: %s (${ac(9)}, code-review F1)`, (_what, cloud, metadata) => {
    expect(scopeOf(cloud, metadata)).toBe("unknown");
  });

  it("is that of the file when the event names none", () => {
    expect(scopeOf(undefined)).toEqual(FILE);
    expect(scopeOf({ account: { uid: "" } }, { tenant_uid: " " })).toEqual(FILE);
  });
});
