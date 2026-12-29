/**
 * The mapping packs in catalog/, and the check that finds what is wrong with one.
 *
 * fixtures/ttc-events.json holds the links as they were in ttc.json at 1cd87c4, before they moved into
 * the AWS pack. It was made from that commit and not from the pack.
 *
 * Verifies:
 *   20261227-mapping-packs/AC-1, 20261227-mapping-packs/AC-4, 20261227-mapping-packs/AC-5,
 *   20261227-mapping-packs/AC-6,
 *   20261227-mapping-packs/AC-12, 20261227-mapping-packs/AC-13, 20261227-mapping-packs/AC-14,
 *   20261227-mapping-packs/AC-16, 20261227-attack-catalog/AC-24, 20261227-current-tactics/AC-13
 */

import { createHash } from "node:crypto";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadCatalog } from "../../../catalog/load.js";
import type { Catalog, MappingEntry, MappingPack } from "../../../catalog/types.js";
import { packProblems } from "./check-packs.js";
import { read } from "./imports.js";

const CATALOG = fileURLToPath(new URL("../../../catalog", import.meta.url));
const ac = (...numbers: number[]) => numbers.map((n) => `20261227-mapping-packs/AC-${n}`).join(", ");

/** The data files of the catalog that are not packs. */
const NOT_PACKS = ["attack.json", "ttc.json"];
/** Read from the folder, so a pack that nobody registered is found too. */
const packFiles = readdirSync(CATALOG, { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".json") && !NOT_PACKS.includes(file));

const aws = JSON.parse(read("catalog/packs/aws.json")) as MappingPack;
const ttc = (JSON.parse(read("catalog/ttc.json")) as Catalog).techniques;
const before = JSON.parse(read("tools/src/__tests__/fixtures/ttc-events.json")) as Record<string, string[]>;
/** The linked IDs that ATT&CK replaced. Written by hand. */
const REPLACED: Record<string, string> = { "T1562.007": "T1686.001", "T1562.008": "T1685.002" };

const problemsOf = (pack: unknown) => packProblems("made-up.json", pack, loadCatalog());

describe("every pack in catalog/", () => {
  it(`is found (${ac(14)})`, () => {
    expect(packFiles).toContain("packs/aws.json");
  });

  it.each(packFiles)(`has no fault: %s (${ac(12, 13, 14)})`, (file) => {
    expect(packProblems(file, JSON.parse(read(`catalog/${file}`)), loadCatalog())).toEqual([]);
  });
});

describe("the AWS pack", () => {
  it(`holds every link from before the move, in the same order, and no other (${ac(4)})`, () => {
    const links = Object.entries(before).flatMap(([id, events]) => events.map((event) => ({ id, event })));
    expect(links).toHaveLength(138);
    expect(new Set(links.map(({ event }) => event)).size).toBe(130);
    expect(aws.entries.map(({ source, event, technique, formerTechnique }) => ({ source, event, technique, formerTechnique }))).toEqual(
      links.map(({ id, event }) => ({ source: "cloudTrail", event, technique: REPLACED[id] ?? id, formerTechnique: id in REPLACED ? id : undefined })),
    );
    expect(aws.entries.filter(({ formerTechnique }) => formerTechnique)).toHaveLength(15);
  });

  it(`refers to the page that lists the event, and has a reason of its own for each link (${ac(6)})`, () => {
    const pages = new Map(ttc.map(({ id, ttcUrl }) => [id, ttcUrl]));
    for (const { event, technique, formerTechnique, reference } of aws.entries) {
      expect(reference, event).toMatch(/^https:\/\/aws-samples\.github\.io\/threat-technique-catalog-for-aws\//);
      expect(reference, event).toBe(pages.get(formerTechnique ?? technique));
    }
    expect(new Set(aws.entries.map(({ reason }) => reason)).size).toBe(aws.entries.length);
  });

  it(`is attributed in NOTICE (${ac(16)})`, () => {
    const section = read("NOTICE").split(/^Threat Technique Catalog for AWS$/m)[1].split(/^MITRE ATT&CK\(R\)$/m)[0];
    expect(section).toContain("catalog/packs/aws.json");
  });
});

describe("the documents", () => {
  const flat = (file: string) => read(file).replace(/\s+/g, " ");

  it(`show an example of a pack that has no fault and is part of the AWS pack (${ac(1)})`, () => {
    const [, example] = read("catalog/README.md").match(/```json\n([\s\S]*?)```/)!;
    const pack = JSON.parse(example) as MappingPack;
    expect(packProblems("README.md", pack, loadCatalog())).toEqual([]);
    expect(pack.entries).toHaveLength(1);
    expect(aws.entries).toContainEqual(pack.entries[0]);
  });

  it(`describe each field, how an event is matched, and how to add a pack (${ac(1)})`, () => {
    const readme = flat("catalog/README.md");
    for (const field of ["source", "event", "technique", "reason", "reference"]) expect(readme).toContain(`| \`${field}\` | Yes |`);
    for (const part of ["the whole name of the event. Letter case and blanks around it do not matter.", "### Adding a pack", "[`packs.ts`](./packs.ts)"]) {
      expect(readme).toContain(part);
    }
    // code-review F4
    for (const part of ["Write it the same in every entry: here, letter case matters.", "The links of a source are all in one pack"]) {
      expect(readme).toContain(part);
    }
  });

  it.each(["catalog/README.md", "README.md", "docs/ARCHITECTURE.md", "docs/ocsf-aws-mapping.md"])(`say in %s where the links are, and what the new parts of an answer mean (${ac(16)})`, (file) => {
    const text = flat(file);
    expect(text).toMatch(/packs\//);
    expect(text).toMatch(/not mean (?:that the event is )?harmless/);
    expect(text).toMatch(/extension/);
  });
});

describe("ttc.json", () => {
  it(`holds no event links, and is otherwise byte for byte as it was, apart from the replaced tactics (${ac(5)}, 20261227-attack-catalog/AC-24, 20261227-current-tactics/AC-13)`, () => {
    const now = JSON.parse(read("catalog/ttc.json")) as Catalog;
    expect(now.techniques.filter((entry) => "cloudtrailEvents" in entry)).toEqual([]);
    // The stored events put back in their place, which is before `awsServices`. This proves the stored copy too.
    // The old tactic is put back too. No entry had TA0112 before it was replaced.
    const old = { shortName: "defense-evasion", name: "Defense Evasion", id: "TA0005" };
    const withOldTactic = now.techniques.map((entry) => ({ ...entry, tactics: entry.tactics.map((tactic) => (["TA0005", "TA0112"].includes(tactic.id) ? old : tactic)) }));
    const techniques = withOldTactic.map((entry) =>
      Object.fromEntries(Object.entries(entry).flatMap(([key, value]) => (key === "awsServices" ? [["cloudtrailEvents", before[entry.id]], [key, value]] : [[key, value]]))),
    );
    const text = `${JSON.stringify({ ...now, techniques }, null, 2)}\n`;
    expect(createHash("sha256").update(text).digest("hex")).toBe("1a96446a35fb5853c0f80435f1a1a3b613f9e4a2d1c3f74e4f952e31b80df99e");
  });
});

describe("the check of a pack", () => {
  const right: MappingEntry = { source: "example", event: "app:SignIn", technique: "T1136.003", reason: "Made up.", reference: "https://example.com" };
  const withEntry = (change: Record<string, unknown>) => problemsOf({ entries: [right, { ...right, event: "app:Other", ...change }] });

  it(`accepts an active technique, each of the 32 extensions, and a replaced ID that is named (${ac(12)})`, () => {
    const extensions = [...loadCatalog().awsOnly.keys()];
    expect(extensions).toHaveLength(32);
    expect(problemsOf({ entries: [right, ...extensions.map((technique) => ({ ...right, technique }))] })).toEqual([]);
    expect(withEntry({ technique: "T1685.002", formerTechnique: "T1562.008" })).toEqual([]);
  });

  it.each([
    ["T1562.008", "T1562.008 is revoked. Use T1685.002"],
    ["T1108", "T1108 is deprecated"],
    ["T9999", "T9999 is unknown"],
    ["T1496.A999", "T1496.A999 is unknown"],
    ["t1136.003", "t1136.003 is unknown"],
    ["__proto__", "__proto__ is unknown"],
  ])(`finds the technique %s (${ac(12, 14)})`, (technique, problem) => {
    expect(withEntry({ technique })).toEqual([`made-up.json, entry 2 (app:Other): ${problem}`]);
  });

  it.each(["source", "technique", "reason", "reference"])(`finds an entry without its %s (${ac(13, 14)})`, (part) => {
    for (const value of [undefined, null, "", " \n", 1, ["x"]]) expect(withEntry({ [part]: value })).toEqual([`made-up.json, entry 2 (app:Other): has no ${part}`]);
  });

  it(`finds an entry without its event, or with nothing (${ac(13, 14)})`, () => {
    expect(withEntry({ event: " " })).toEqual(["made-up.json, entry 2: has no event"]);
    expect(problemsOf({ entries: [null] })).toEqual(["source", "event", "technique", "reason", "reference"].map((part) => `made-up.json, entry 1: has no ${part}`));
  });

  it(`finds a link that is there twice, as the lookup compares events (${ac(13, 14)})`, () => {
    expect(withEntry({ event: " APP:signin ", reason: "Another." })).toEqual(["made-up.json, entry 2 ( APP:signin ): repeats entry 1"]);
    // Another source or technique makes another link.
    expect(withEntry({ event: right.event, source: "other" })).toEqual([]);
    expect(withEntry({ event: right.event, technique: "T1078" })).toEqual([]);
  });

  it(`finds a former technique that was not replaced by this one (${ac(12, 14)})`, () => {
    for (const formerTechnique of ["T1562.008", "T1078", "T9999"]) {
      expect(withEntry({ formerTechnique })).toEqual([`made-up.json, entry 2 (app:Other): ${formerTechnique} was not replaced by T1136.003`]);
    }
  });

  it.each([null, [], {}, { entries: {} }, "text"])(`finds that %j has no entries (${ac(13, 14)})`, (pack) => {
    expect(problemsOf(pack)).toEqual(['made-up.json: has no list "entries"']);
  });

  it(`names every problem of a pack (${ac(12, 13)})`, () => {
    expect(problemsOf({ entries: [{ ...right, technique: "T9999", reason: "" }, right, right] })).toEqual([
      "made-up.json, entry 1 (app:SignIn): has no reason",
      "made-up.json, entry 1 (app:SignIn): T9999 is unknown",
      "made-up.json, entry 3 (app:SignIn): repeats entry 2",
    ]);
  });
});
