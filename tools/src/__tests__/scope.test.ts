import { describe, expect, it } from "vitest";
import { normalizeRecord, type EvidenceScope as InterfaceScope } from "../normalizer.js";
import * as scopeFile from "../scope.js";
import { SCOPE_TYPES, scopeKey, type EvidenceScope } from "../types.js";

const ACCOUNT: EvidenceScope = { type: "account", id: "011122223333" };

describe("the definition of a scope (20261227-typed-scopes/AC-1)", () => {
  it("has the five types", () => {
    expect(SCOPE_TYPES).toEqual(["account", "subscription", "project", "tenant", "domain"]);
  });

  it("is the same one in types.ts and in the normalizer interface", () => {
    expect(SCOPE_TYPES).toBe(scopeFile.SCOPE_TYPES);
    // The build fails when the two types differ.
    const same: InterfaceScope = ACCOUNT;
    expect(same).toBe(ACCOUNT);
  });

  it.each(SCOPE_TYPES)("lets a normalizer give the type %s", (type) => {
    const scope = { type, id: "example" };
    const { scope: given } = normalizeRecord({ convert: () => ({ outcome: "no-event", reason: "fixed text", scope }) }, "", { scope: "unknown" });
    expect(given).toEqual(scope);
  });
});

describe("equal scopes (20261227-typed-scopes/AC-8)", () => {
  it.each<[string, EvidenceScope, EvidenceScope]>([
    ["letter case", { type: "tenant", id: "Example-Org" }, { type: "tenant", id: "example-ORG" }],
    ["blanks at the ends", { type: "account", id: " 011122223333\t" }, ACCOUNT],
    ["two unknown ones", "unknown", "unknown"],
  ])("ignore %s", (_name, a, b) => {
    expect(scopeKey(a)).toBe(scopeKey(b));
  });

  it.each<[string, EvidenceScope, EvidenceScope]>([
    ["a part of the ID", { type: "account", id: "0111222233" }, ACCOUNT],
    ["the ID without its leading zero", { type: "account", id: "11122223333" }, ACCOUNT],
    ["another type", { type: "project", id: "011122223333" }, ACCOUNT],
    ["a blank inside the ID", { type: "account", id: "0111 22223333" }, ACCOUNT],
    ["the ID `unknown` (20261227-typed-scopes/AC-5)", { type: "account", id: "unknown" }, "unknown"],
    ["a type inside the ID", { type: "tenant", id: "account:011122223333" }, ACCOUNT],
  ])("differ by %s", (_name, a, b) => {
    expect(scopeKey(a)).not.toBe(scopeKey(b));
  });
});
