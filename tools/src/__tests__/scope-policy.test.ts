/** Every status, and every way to write the two settings wrong. All IDs are invented. */

import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import { buildBackendFromEnv } from "../config.js";
import { readScopePolicy, type ScopeStatus } from "../scope-policy.js";
import { SCOPED_SOURCES, SCOPE_TYPES, type EvidenceScope } from "../types.js";

const TENANT: EvidenceScope = { type: "tenant", id: "example-org" };
const ACCOUNT: EvidenceScope = { type: "account", id: "011122223333" };
const OTHER: EvidenceScope = { type: "account", id: "999988887777" };
const DECLARED = "tenant:example-org,account:011122223333";

describe("the status of a scope", () => {
  it.each<[string, string | undefined, string | undefined, EvidenceScope, ScopeStatus]>([
    ["unknown, nothing set", undefined, undefined, "unknown", "blocked"],
    ["unknown, scopes declared", DECLARED, undefined, "unknown", "blocked"],
    ["unknown, another source accepted", DECLARED, "dns,accountState", "unknown", "blocked"],
    ["unknown and accepted", undefined, "s3Access", "unknown", "accepted"],
    ["unknown and accepted, scopes declared", DECLARED, "s3Access", "unknown", "accepted"],
    ["the declared tenant", DECLARED, undefined, TENANT, "inScope"],
    ["the declared account", DECLARED, undefined, ACCOUNT, "inScope"],
    ["a third scope", DECLARED, undefined, OTHER, "outOfScope"],
    ["a third scope of an accepted source", DECLARED, "s3Access", OTHER, "outOfScope"],
    ["known, nothing declared", undefined, undefined, ACCOUNT, "notCompared"],
    ["known, only the source accepted", undefined, "s3Access", ACCOUNT, "notCompared"],
  ])("%s (20261227-typed-scopes/AC-7, 20261227-typed-scopes/AC-9, 20261227-typed-scopes/AC-12)", (_name, scopes, accepted, scope, status) => {
    expect(readScopePolicy(scopes, accepted).statusOf("s3Access", scope)).toBe(status);
  });

  it.each(SCOPED_SOURCES)("accepts only %s when only that is accepted (20261227-typed-scopes/AC-12)", (accepted) => {
    const { statusOf } = readScopePolicy(undefined, accepted);
    for (const source of SCOPED_SOURCES) expect(statusOf(source, "unknown")).toBe(source === accepted ? "accepted" : "blocked");
  });

  it.each<[string, EvidenceScope, ScopeStatus]>([
    ["other letter case and blanks", { type: "tenant", id: " Example-ORG " }, "inScope"],
    ["a part of the ID", { type: "account", id: "0111222233" }, "outOfScope"],
    ["no leading zero", { type: "account", id: "11122223333" }, "outOfScope"],
    ["another type", { type: "project", id: "011122223333" }, "outOfScope"],
    ["the ID `unknown`", { type: "account", id: "unknown" }, "outOfScope"],
  ])("compares %s (20261227-typed-scopes/AC-5, 20261227-typed-scopes/AC-8)", (_name, scope, status) => {
    expect(readScopePolicy(DECLARED).statusOf("cloudTrail", scope)).toBe(status);
  });
});

describe("the settings", () => {
  it("take every type, blanks, any letter case, and an ID with a colon (20261227-typed-scopes/AC-6)", () => {
    const { declared, statusOf } = readScopePolicy(" Tenant : Example-Org ,domain:a:b, account:1,subscription:2,project:3");
    expect(declared).toBe("tenant:Example-Org, domain:a:b, account:1, subscription:2, project:3");
    expect(statusOf("dns", { type: "domain", id: "a:b" })).toBe("inScope");
    expect(readScopePolicy(undefined, " S3ACCESS , dns").statusOf("s3Access", "unknown")).toBe("accepted");
  });

  it.each([undefined, "", "  "])("are not set when they are %j (20261227-typed-scopes/AC-9)", (value) => {
    const { declared, statusOf } = readScopePolicy(value, value);
    expect(declared).toBeUndefined();
    expect(statusOf("dns", ACCOUNT)).toBe("notCompared");
    expect(statusOf("dns", "unknown")).toBe("blocked");
  });

  it.each([
    ["account:1,acount:111122223333", 'SEC_SCOPES, entry 2 ("acount:111122223333"): the type must be one of'],
    ["111122223333", 'SEC_SCOPES, entry 1 ("111122223333"): the type must be one of'],
    ["unknown", 'SEC_SCOPES, entry 1 ("unknown"): the type must be one of'],
    ["account", 'SEC_SCOPES, entry 1 ("account"): the ID is missing.'],
    ["account: ,tenant:a", 'SEC_SCOPES, entry 1 ("account:"): the ID is missing.'],
    [":111122223333", 'SEC_SCOPES, entry 1 (":111122223333"): the type must be one of'],
    ["account:1,", 'SEC_SCOPES, entry 2 (""): the type must be one of'],
  ])("refuse the scopes %j (20261227-typed-scopes/AC-6)", (scopes, message) => {
    const read = () => readScopePolicy(scopes);
    expect(read).toThrow(message);
    expect(read).toThrow(SCOPE_TYPES.join(", "));
    expect(read).toThrow("Write each scope as type:id.");
  });

  it.each([
    ["s3Access,s3", 'SEC_ACCEPT_UNKNOWN_SCOPE, entry 2 ("s3")'],
    ["all", 'SEC_ACCEPT_UNKNOWN_SCOPE, entry 1 ("all")'],
    ["dns,", 'SEC_ACCEPT_UNKNOWN_SCOPE, entry 2 ("")'],
  ])("refuse the sources %j (20261227-typed-scopes/AC-12)", (accepted, message) => {
    const read = () => readScopePolicy(undefined, accepted);
    expect(read).toThrow(message);
    expect(read).toThrow(SCOPED_SOURCES.join(", "));
  });

  it("are read from the environment (20261227-typed-scopes/AC-6, 20261227-typed-scopes/AC-12)", () => {
    const SEC_BUNDLE = fileURLToPath(new URL("fixtures/mini-bundle", import.meta.url));
    const { policy } = buildBackendFromEnv({ SEC_BUNDLE, SEC_SCOPES: DECLARED, SEC_ACCEPT_UNKNOWN_SCOPE: "dns" });
    expect(policy.declared).toBe("tenant:example-org, account:011122223333");
    expect(policy.statusOf("dns", "unknown")).toBe("accepted");
    expect(() => buildBackendFromEnv({ SEC_BUNDLE, SEC_SCOPES: "nope" })).toThrow("SEC_SCOPES, entry 1");
  });
});
