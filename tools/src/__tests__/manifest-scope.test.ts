/**
 * The scope that a manifest states for a file, and the one that a record names.
 *
 * Verifies: 20261227-bundle-manifest/AC-8, 20261227-bundle-manifest/AC-9, 20261227-bundle-manifest/AC-10, 20261227-bundle-manifest/AC-11
 */

import { afterAll, describe, expect, it } from "vitest";
import { rmSync } from "node:fs";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { readScopePolicy, type ScopePolicy } from "../scope-policy.js";
import type { EvidenceScope, ScopedSource } from "../types.js";
import type { Json } from "./aws-convert.js";
import { withServer } from "./ask.js";
import { listed, manifestOf, writeBundle } from "./manifest-evidence.js";
import { dnsActivity } from "./ocsf/examples.js";
import { event, finding, flow, lines, query, request } from "./scope-evidence.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-bundle-manifest/AC-${n}`).join(", ");
const folders: string[] = [];
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));

const ORG: EvidenceScope = { type: "tenant", id: "example-org" };
const OTHER: EvidenceScope = { type: "tenant", id: "other-org" };
const A = "111122223333";
const ACCOUNT: EvidenceScope = { type: "account", id: A };

/** A bundle with one file of each entry. */
function bundleWith(...files: [path: string, source: ScopedSource, scope: EvidenceScope, content: string][]): string {
  const folder = writeBundle(Object.fromEntries(files.map(([path, , , content]) => [path, content])), manifestOf(...files.map(([path, source, scope]) => listed(path, source, scope))));
  folders.push(folder);
  return folder;
}
const ask = (folder: string, tool: string, args: Json = {}, policy?: ScopePolicy): Promise<Json> =>
  withServer(new LocalBundleBackend(folder), async (send) => JSON.parse(await send(tool, args)), policy);

/** Of each source: a record without a scope, one with an account, the tool that returns them, and its arguments. */
const RECORDS: [ScopedSource, without: string, named: string | undefined, tool: string, args: Json, list: string][] = [
  ["cloudTrail", lines(event(undefined)), lines(event(A)), "evidence_search", { classes: ["api-activity"] }, "events"],
  ["findings", JSON.stringify([finding()]), JSON.stringify([finding({ AccountId: A })]), "list_findings", {}, "findings"],
  ["dns", lines(query()), lines(query({ account_id: A })), "dns_search", {}, "records"],
  ["flowLogs", lines(flow()), lines(flow({ "account-id": A })), "network_search", {}, "records"],
  ["s3Access", lines(request()), undefined, "data_access_search", {}, "records"],
  ["accountState", '{"iam-users":[{"id":"a"}]}', undefined, "inventory_search", { type: "user" }, "records"],
];

describe("the scope that the manifest states", () => {
  it.each(RECORDS)(`is that of a record of %s which names none (${ac(8)})`, async (source, without, _named, tool, args, list) => {
    const answer = await ask(bundleWith(["x", source, ORG, without]), tool, args);
    expect(answer[list].map((r: Json) => [r.scope, r.scopeStatus])).toEqual([[ORG, "notCompared"]]);
    expect(answer.scopes.found.map((entry: Json) => [entry.source, entry.scope, entry.records])).toEqual([[source, ORG, 1]]);
    // Without a stated scope it stays unknown.
    expect((await ask(bundleWith(["x", source, "unknown", without]), tool, args))[list][0].scope).toBe("unknown");
  });

  it.each(RECORDS.filter(([, , named]) => named))(`does not replace the one that a record of %s names (${ac(9)})`, async (source, _without, named, tool, args, list) => {
    const folder = bundleWith(["x", source, ORG, named!]);
    const answer = await ask(folder, tool, args);
    const [record] = answer[list];
    expect(record.scope).toEqual(ACCOUNT);
    expect(answer.scopes.found.map((entry: Json) => entry.scope)).toEqual([ACCOUNT]);
    expect(await ask(folder, "get_original", { id: record.original.id })).toMatchObject({ found: true, scope: ACCOUNT });
  });

  it.each<[ScopedSource, string, string, string]>([
    ["cloudTrail", lines(event(undefined, { recipientAccountId: [A] })), "evidence_search", "events"],
    ["findings", JSON.stringify([finding({ AccountId: { id: A } })]), "list_findings", "findings"],
    ["dns", lines(query({ account_id: [A] })), "dns_search", "records"],
    ["dns", lines(query({ account_id: [A], query_timestamp: "never" })), "dns_search", "records"],
    ["flowLogs", lines(flow({ "account-id": { id: A } })), "network_search", "records"],
    ["ocsf", lines({ ...dnsActivity, cloud: { account: { uid: [A] } } }), "dns_search", "records"],
  ])(`is not given to a record of %s whose own scope cannot be read (${ac(9)}, code-review F1)`, async (source, content, tool, list) => {
    const folder = bundleWith(["x", source, ORG, content]);
    const [record] = (await ask(folder, tool, {}, readScopePolicy("tenant:example-org")))[list];
    expect([record.scope, record.scopeStatus]).toEqual(["unknown", "blocked"]);
    expect(await ask(folder, "get_original", { id: record.original.id })).toMatchObject({ scope: "unknown" });
  });

  it(`is that of its own file only (${ac(8)})`, async () => {
    const folder = bundleWith(
      ["a", "s3Access", ORG, lines(request())], ["b", "s3Access", OTHER, lines(request(), request())], ["c", "s3Access", "unknown", lines(request())],
      ["d", "accountState", ORG, '{"iam-users":[{"id":"d"}]}'], ["e", "accountState", "unknown", '{"iam-users":[{"id":"e"}]}'],
    );
    const { sources } = await ask(folder, "list_sources");
    const scopesOf = (name: string) => sources.find((s: Json) => s.source === name).scopes.found.map((entry: Json) => [entry.scope, entry.records]);
    expect(scopesOf("s3Access")).toEqual(expect.arrayContaining([[ORG, 1], [OTHER, 2], ["unknown", 1]]));
    expect(scopesOf("accountState")).toEqual(expect.arrayContaining([[ORG, 1], ["unknown", 1]]));
    expect((await ask(folder, "inventory_search", { type: "user" })).records.map((r: Json) => [r.id, r.scope])).toEqual([["d", ORG], ["e", "unknown"]]);
  });

  it(`is also that of a record without a usable time, and of its original (${ac(8)})`, async () => {
    const folder = bundleWith(["a", "dns", ORG, lines(query({ query_timestamp: "never" }))]);
    const [record] = (await ask(folder, "dns_search")).records;
    expect(record.scope).toEqual(ORG);
    expect(await ask(folder, "get_original", { id: record.original.id })).toMatchObject({ scope: ORG });
  });
});

describe("list_sources", () => {
  it(`names the files whose scope the manifest states, in every state of the source (${ac(10)})`, async () => {
    const folder = bundleWith(
      ["a", "dns", ORG, lines(query({ account_id: A }))], ["b", "dns", "unknown", ""], ["c", "dns", ACCOUNT, ""],
      ["f", "findings", ORG, "{"], ["s", "accountState", ORG, "{}"], ["t", "s3Access", "unknown", lines(request())],
    );
    const { sources } = await ask(folder, "list_sources");
    const stated = Object.fromEntries(sources.map((s: Json) => [s.source, s.scopeFromManifest]));
    expect(stated).toMatchObject({ dns: ["a", "c"], findings: ["f"], accountState: ["s"] });
    for (const source of ["s3Access", "cloudTrail", "flowLogs"]) expect(stated[source], source).toBeUndefined();
    const { LIST_SOURCES_DESCRIPTION } = await import("../list-sources.js");
    expect(LIST_SOURCES_DESCRIPTION).toContain("`scopeFromManifest` names files for which the manifest states the scope");
  });
});

describe("a scope from the manifest does not say what belongs to the case", () => {
  const folder = bundleWith(["a", "s3Access", ORG, lines(request())], ["b", "s3Access", OTHER, lines(request())]);
  const statuses = async (policy?: ScopePolicy) => (await ask(folder, "data_access_search", {}, policy)).records.map((r: Json) => r.scopeStatus);

  it(`it is compared with the declared scopes like any other (${ac(11)})`, async () => {
    expect(await statuses(readScopePolicy("tenant:example-org"))).toEqual(["inScope", "outOfScope"]);
    expect(await statuses(readScopePolicy("account:1", "s3Access"))).toEqual(["outOfScope", "outOfScope"]);
  });

  it(`it is not compared when none is declared (${ac(11)})`, async () => {
    expect(await statuses()).toEqual(["notCompared", "notCompared"]);
    const { scopes } = await ask(folder, "list_sources");
    expect(scopes.note).toContain("No scopes are declared");
    expect(scopes).not.toHaveProperty("declared");
  });
});
