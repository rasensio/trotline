/**
 * What the lookups answer when a registered pack has links from Sigma rules, reviewed and not.
 *
 * Verifies: 20261227-sigma-import/AC-11, 20261227-sigma-import/AC-18, 20261227-sigma-import/AC-19, 20261227-sigma-import/AC-25
 */

import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { list } from "../../../catalog/list.js";
import { isInUse, loadCatalog } from "../../../catalog/load.js";
import { lookUpEvent, lookUpTactic, lookUpTechnique } from "../../../catalog/lookup.js";
import { suggest } from "../../../catalog/suggest.js";
import type { MappingEntry, MappingPack } from "../../../catalog/types.js";
import { read } from "./imports.js";

const PACK = "../../tools/src/__tests__/fixtures/packs/sigma-review.json";
vi.mock("../../../catalog/packs.js", () => ({ PACKS: ["aws.json", "../../tools/src/__tests__/fixtures/packs/sigma-review.json"] }));

/** Without the mark `true`: no mark, another value, or a person marked it as not reviewed. */
const NOT_IN_USE = ["example:NotReviewed", "example:NoMark", "example:WrongMark", "example:EmptyMark", "example:MarkedByHand"];

const printed = (...args: string[]) => {
  const lines: string[] = [];
  list(args, (line) => lines.push(line));
  return lines.join("\n");
};

describe("a link from a Sigma rule that is not marked as reviewed (20261227-sigma-import/AC-18)", () => {
  it.each(NOT_IN_USE)("is not found by its event: %s", (event) => {
    expect(lookUpEvent(event)).toEqual({ techniques: [], noMapping: expect.any(String) });
    expect(printed("--event", event)).toContain(`Techniques for event "${event}": 0`);
  });

  it("is not shown with its technique", () => {
    // T1014 has only such links here, and none in the AWS pack.
    expect(lookUpTechnique("T1014").technique).not.toHaveProperty("cloudtrailEvents");
    expect(printed("--id", "T1014")).not.toContain("example:");
    expect(printed("--events")).not.toContain("T1014  ");
  });

  it("is in no list of a tactic, and in no other output", () => {
    const everything = [
      JSON.stringify(loadCatalog().attack.tactics.map(({ id }) => lookUpTactic(id))),
      printed(),
      printed("--events"),
    ].join("\n");
    for (const event of NOT_IN_USE) expect(everything).not.toContain(event);
    // One link is in use. The others are not counted.
    expect(everything).toContain("sigma-review.json: 1 links for 1 events");
  });

  it("is in no index, and is kept apart by the name of its pack", () => {
    const { packs, notReviewed, linksByEvent, eventsByTechnique } = loadCatalog();
    expect(packs.get(PACK)!.entries.map(({ event, technique }) => [event, technique])).toEqual([["example:Reviewed", "T1621"]]);
    expect([...linksByEvent.keys()].filter((event) => event.startsWith("example:"))).toEqual(["example:reviewed"]);
    expect(eventsByTechnique.has("T1014")).toBe(false);
    expect(notReviewed.get(PACK)!.map(({ event }) => event)).toEqual([...NOT_IN_USE, "example:Reviewed"]);
  });
});

describe("a link that a person marked as reviewed (20261227-sigma-import/AC-19)", () => {
  it("is used as any other link", () => {
    // The same event has a second link, to T1014, that nobody reviewed.
    expect(lookUpEvent("example:Reviewed").techniques.map(({ id }) => id)).toEqual(["T1621"]);
    expect(lookUpTechnique("T1621").technique).toMatchObject({ cloudtrailEvents: ["example:Reviewed"] });
    expect(printed("--event", "example:Reviewed")).toContain("T1621  ");
    expect(printed("--events")).toContain("T1621  ");
  });

  it("does not bring the text of its rule into an answer", () => {
    expect(JSON.stringify([lookUpEvent("example:Reviewed"), lookUpTechnique("T1621")])).not.toMatch(/Made-up rule|A\. Author|sigmaRules|reviewed"/);
  });
});

describe("a link that is not from a Sigma rule (20261227-sigma-import/AC-25)", () => {
  it("needs no mark", () => {
    const aws = JSON.parse(read("catalog/packs/aws.json")) as MappingPack;
    expect(loadCatalog().packs.get("aws.json")).toEqual(aws);
    expect(loadCatalog().notReviewed.get("aws.json")).toEqual([]);
    expect(isInUse({ ...aws.entries[0], reviewed: true } satisfies MappingEntry)).toBe(true);
  });
});

describe("npm run catalog:suggest (20261227-sigma-import/AC-11)", () => {
  it("does not suggest a link again that waits for its review in a registered pack", () => {
    const folder = mkdtempSync(join(tmpdir(), "sigma-review-"));
    const lines: string[] = [];
    try {
      const rule = join(folder, "rule.yml");
      writeFileSync(rule, `title: Made up
tags: [attack.t1014]
logsource: {product: aws, service: cloudtrail}
detection: {a: {eventSource: example.amazonaws.com, eventName: NotReviewed}, condition: a}
`);
      suggest({ paths: [rule], out: join(folder, "out.json") }, (line) => lines.push(line));
      expect(lines).toContain(`  example:NotReviewed to T1014 is in ${PACK}, not reviewed: ${rule} (Made up)`);
      expect(lines).toContain("Entries suggested: 0");
      expect(existsSync(join(folder, "out.json"))).toBe(false);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
});
