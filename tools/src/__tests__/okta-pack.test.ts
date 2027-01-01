/**
 * The mapping pack of Okta, and the answers of `catalog_lookup` about its events.
 *
 * Verifies: 20261227-okta-source/AC-12, 20261227-okta-source/AC-13, 20261227-okta-source/AC-14,
 * 20261227-okta-source/AC-20
 */

import { describe, expect, it } from "vitest";
import { loadCatalog } from "../../../catalog/load.js";
import type { MappingPack } from "../../../catalog/types.js";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { EVENT_TYPES } from "../okta/event-types.js";
import type { Json } from "./aws-convert.js";
import { withServer } from "./ask.js";
import { packProblems } from "./check-packs.js";
import { read } from "./imports.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-okta-source/AC-${n}`).join(", ");
const pack = JSON.parse(read("catalog/packs/okta.json")) as MappingPack;
const linked = new Set(pack.entries.map(({ event }) => event));
const lookUp = (args: Json): Promise<Json> => withServer(new LocalBundleBackend("no-such-folder"), async (send) => JSON.parse(await send("catalog_lookup", args)));

/** Written by hand from 20261227-okta-source/AC-12 and the design. */
const REQUIRED: [event: string, techniques: string[]][] = [
  ["user.session.start", ["T1078.004", "T1110"]],
  ["user.account.lock", ["T1110"]],
  ["user.mfa.okta_verify.deny_push", ["T1621"]],
  ["user.mfa.factor.activate", ["T1098.005"]],
  ["user.mfa.factor.deactivate", ["T1556.006"]],
  ["user.mfa.factor.reset_all", ["T1556.006"]],
  ["user.lifecycle.create", ["T1136"]],
  ["user.account.privilege.grant", ["T1098.003"]],
  ["group.privilege.grant", ["T1098.003"]],
  ["system.api_token.create", ["T1098"]],
];

describe("the Okta pack", () => {
  it(`is loaded, and passes the checks for packs (${ac(12)})`, () => {
    expect(packProblems("okta.json", pack, loadCatalog())).toEqual([]);
    expect(loadCatalog().packs.get("okta.json")?.entries).toHaveLength(pack.entries.length);
  });

  it(`has the page of the technique, and a reason of its own, for each link (${ac(12)})`, () => {
    for (const { source, event, technique, reference } of pack.entries) {
      expect(source, event).toBe("okta");
      expect(reference, event).toBe(`https://attack.mitre.org/techniques/${technique.replace(".", "/")}/`);
    }
    expect(new Set(pack.entries.map(({ reason }) => reason)).size).toBe(pack.entries.length);
  });

  it(`links only event types that are converted, and the document has a reason for each other one (${ac(13)})`, () => {
    expect([...linked].filter((event) => !EVENT_TYPES.has(event))).toEqual([]);
    const text = read("docs/ocsf-okta-mapping.md");
    const rows = text.split("| Event type without a link | Reason |\n|---|---|\n")[1].split("\n\n")[0].split("\n");
    const reasons = rows.map((row) => row.split("|").slice(1, 3).map((cell) => cell.trim()));
    expect(reasons.map(([event]) => event.replaceAll("`", "")).sort()).toEqual([...EVENT_TYPES.keys()].filter((type) => !linked.has(type)).sort());
    for (const [event, reason] of reasons) expect(reason.length, event).toBeGreaterThan(15);
  });

  it("is in the README of the catalog, with its numbers (code-review F5)", () => {
    const readme = read("catalog/README.md");
    expect(readme).toContain("[`packs/okta.json`](./packs/okta.json)");
    expect(readme).toContain(`${pack.entries.length} links from ${linked.size} events of the Okta System Log`);
  });

  it(`links no technique that a stored or frozen answer about AWS holds (${ac(20)})`, () => {
    const techniques = new Set(pack.entries.map(({ technique }) => technique));
    for (const technique of ["T1098.001", "T1136.003", "T1078", "T1496.A007"]) expect(techniques, technique).not.toContain(technique);
  });
});

describe("catalog_lookup", () => {
  it.each(REQUIRED)(`gives the techniques of %s (${ac(12, 14)})`, async (event, techniques) => {
    const answer = await lookUp({ event });
    expect(answer.techniques.map(({ id }: Json) => id)).toEqual(techniques);
    expect(answer).not.toHaveProperty("noMapping");
  });

  it(`says that an event without a link has no mapping, which does not mean that it is harmless (${ac(14)})`, async () => {
    for (const event of [...EVENT_TYPES.keys()].filter((type) => !linked.has(type))) {
      const { techniques, noMapping } = await lookUp({ event });
      expect(techniques, event).toEqual([]);
      expect(noMapping, event).toMatch(/harmless|benign/);
    }
  });

  it("knows an event by its type alone, not with a service before it, as the document says (code-review F9)", async () => {
    expect((await lookUp({ event: "user.session.start" })).techniques).not.toEqual([]);
    expect(await lookUp({ event: "Okta:user.session.start" })).toMatchObject({ techniques: [], noMapping: expect.any(String) });
    expect(read("docs/ocsf-okta-mapping.md")).toContain("`Okta:user.session.start`\n  gives `noMapping`");
  });

  it(`names the events of Okta beside those of AWS for a technique (${ac(14)})`, async () => {
    const answer = JSON.stringify(await lookUp({ techniqueId: "T1098.003" }));
    expect(answer).toContain("user.account.privilege.grant");
    expect(answer).toContain("iam:AttachRolePolicy");
  });
});
