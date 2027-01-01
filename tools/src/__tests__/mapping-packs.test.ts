/**
 * The mapping packs in catalog/, and the check that finds what is wrong with one.
 *
 * fixtures/ttc-events.json holds the links as they were in ttc.json at 1cd87c4, before they moved into
 * the AWS pack. It was made from that commit and not from the pack. corrected-events.ts lists the events
 * whose name was corrected since.
 *
 * Verifies:
 *   20261227-mapping-packs/AC-1, 20261227-mapping-packs/AC-4, 20261227-mapping-packs/AC-5,
 *   20261227-mapping-packs/AC-6,
 *   20261227-mapping-packs/AC-12, 20261227-mapping-packs/AC-13, 20261227-mapping-packs/AC-14,
 *   20261227-mapping-packs/AC-16, 20261227-attack-catalog/AC-24,
 *   20261227-sigma-import/AC-1, 20261227-sigma-import/AC-20, 20261227-sigma-import/AC-21,
 *   20261227-sigma-import/AC-22, 20261227-sigma-import/AC-23, 20261227-sigma-import/AC-24,
 *   20261227-current-tactics/AC-13,
 *   20261229-correct-aws-event-names/AC-4, 20261229-correct-aws-event-names/AC-5,
 *   20261229-correct-aws-event-names/AC-7
 */

import { createHash } from "node:crypto";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadCatalog } from "../../../catalog/load.js";
import { MAX_FILE_KB } from "../../../catalog/sigma-files.js";
import { MAX_OUTPUT_MB, readArguments } from "../../../catalog/suggest.js";
import type { Catalog, MappingEntry, MappingPack, SigmaSource } from "../../../catalog/types.js";
import { noticeProblems, packProblems, repeatedLinks } from "./check-packs.js";
import { CORRECTED, correctedName } from "./corrected-events.js";
import { read } from "./imports.js";

const CATALOG = fileURLToPath(new URL("../../../catalog", import.meta.url));
const ac = (...numbers: number[]) => numbers.map((n) => `20261227-mapping-packs/AC-${n}`).join(", ");
const names = (...numbers: number[]) => numbers.map((n) => `20261229-correct-aws-event-names/AC-${n}`).join(", ");
const sigma = (...numbers: number[]) => numbers.map((n) => `20261227-sigma-import/AC-${n}`).join(", ");

/** The data files of the catalog that are not packs. */
const NOT_PACKS = ["attack.json", "ttc.json"];
/** Read from the folder, so a pack that nobody registered is found too. */
const packFiles = readdirSync(CATALOG, { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".json") && !NOT_PACKS.includes(file));

const packs = packFiles.map((file): [string, MappingPack] => [file, JSON.parse(read(`catalog/${file}`)) as MappingPack]);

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

  it(`has no link that another pack has (${sigma(22)})`, () => {
    expect(repeatedLinks(packs)).toEqual([]);
  });

  it.each(packs)(`is attributed in NOTICE when it has links from Sigma rules: %s (${sigma(23)})`, (file, pack) => {
    expect(noticeProblems(file, pack, read("NOTICE"))).toEqual([]);
  });
});

describe("the repository", () => {
  // A pack with links from rules may be added later. The checks above hold for it.
  it(`holds no Sigma rule outside the made-up ones of the tests (${sigma(24)})`, () => {
    const files = readdirSync(CATALOG, { recursive: true, encoding: "utf8" });
    expect(files.filter((file) => /\.ya?ml$/i.test(file))).toEqual([]);
  });
});

describe("the AWS pack", () => {
  it(`holds every link from before the move, in the same order, and no other, with the corrected names (${ac(4)}, ${names(4, 7)})`, () => {
    const links = Object.entries(before).flatMap(([id, events]) => events.map((event) => ({ id, event })));
    expect(links).toHaveLength(138);
    expect(new Set(links.map(({ event }) => event)).size).toBe(130);
    expect(new Set(aws.entries.map(({ event }) => event)).size).toBe(129);
    expect(aws.entries.map(({ source, event, technique, formerTechnique }) => ({ source, event, technique, formerTechnique }))).toEqual(
      links.map(({ id, event }) => ({ source: "cloudTrail", event: correctedName(event), technique: REPLACED[id] ?? id, formerTechnique: id in REPLACED ? id : undefined })),
    );
    expect(aws.entries.filter(({ formerTechnique }) => formerTechnique)).toHaveLength(15);
  });

  it("keeps the number and order of the links, and their techniques and references (20261229-correct-aws-event-names/AC-7)", () => {
    const pages = new Map(ttc.map(({ id, ttcUrl }) => [id, ttcUrl]));
    const links = Object.entries(before).flatMap(([id, events]) => events.map(() => id));
    expect(aws.entries.map(({ technique, formerTechnique, reference }) => ({ technique, formerTechnique, reference }))).toEqual(
      links.map((id) => ({ technique: REPLACED[id] ?? id, formerTechnique: id in REPLACED ? id : undefined, reference: pages.get(id) })),
    );
  });

  it(`refers to the page that the link comes from, and has a reason of its own for each link (${ac(6)}, ${names(7)})`, () => {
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

  it(`give the numbers of the AWS pack, and say where and why its names differ from the TTC (${names(5)})`, () => {
    const readme = flat("catalog/README.md");
    const events = new Set(aws.entries.map(({ event }) => event)).size;
    expect(readme).toContain(`${aws.entries.length} links from ${events} CloudTrail events to techniques`);
    for (const part of [
      "nine events have another name than in the TTC", "because CloudTrail records these events under another name",
      "[`aws-event-names.md`](./aws-event-names.md)", "the page of the TTC that the link comes from, and it may show the event under its old name",
    ]) {
      expect(readme).toContain(part);
    }
    expect(Object.keys(CORRECTED)).toHaveLength(9);
    expect(aws.description).toContain("Where the TTC names an event differently from CloudTrail, the event has the name that CloudTrail records.");
    // Neither may claim more than the record shows (code-review F2).
    expect(aws.description).toContain("For three of these nine events, AWS does not fully confirm the new name: see catalog/aws-event-names.md.");
    expect(readme).toContain("For three of the nine events, AWS does not fully confirm the new name either: `cognito-idp:SignUp`, `rds:CopyDBSnapshot` and `signin:SwitchRole`.");
  });

  it(`describe each field, how an event is matched, and how to add a pack (${ac(1)})`, () => {
    const readme = flat("catalog/README.md");
    for (const field of ["source", "event", "technique", "reason", "reference"]) expect(readme).toContain(`| \`${field}\` | Yes |`);
    for (const part of ["the whole name of the event. Letter case and blanks around it do not matter.", "### Adding a pack", "[`packs.ts`](./packs.ts)"]) {
      expect(readme).toContain(part);
    }
    // code-review F4
    for (const part of ["Write it the same in every entry: here, letter case matters.", "A source has one pack, and can have a second one for its links from Sigma rules. No link is in both"]) {
      expect(readme).toContain(part);
    }
  });

  it(`show the command for Sigma rules, its arguments and what it skips (${sigma(1)})`, () => {
    const readme = flat("catalog/README.md");
    const [, example] = readme.match(/npm run catalog:suggest -- (.*?) ```/)!;
    expect(readArguments(example.split(" "))).toMatchObject({ paths: [expect.any(String)], out: "aws-sigma.json", license: "DRL-1.1" });
    for (const part of ["`--rules-url <address>`", `larger than ${MAX_FILE_KB} KB`, `at most ${MAX_OUTPUT_MB} MB`, "revoked, deprecated or not in ATT&CK", "It uses no network and downloads no rules"]) {
      expect(readme).toContain(part);
    }
  });

  it(`describe the review of a suggestion, and where the file goes (${sigma(21, 22)})`, () => {
    const readme = flat("catalog/README.md");
    for (const part of [
      "Sigma tags describe what a rule detects, not what a single event means.", "So many suggestions are poor, and you have to reject them.",
      "Ask whether the event alone, without the other conditions of the rule, fits the technique.", "**Write the reason**",
      'change `"reviewed": false` to `"reviewed": true`', "Move it to `catalog/packs/aws-sigma.json`", "Do not put a link into both",
      "| `reviewed` | With `sigmaRules` |", "| `sigmaRules` | Only for a link from Sigma rules |",
    ]) {
      expect(readme).toContain(part);
    }
    for (const file of ["README.md", "docs/ARCHITECTURE.md"]) {
      expect(flat(file)).toContain("can have a second one for");
      expect(flat(file)).toContain("npm run catalog:suggest");
      expect(flat(file)).not.toContain("one per source");
    }
  });

  it(`have the text for NOTICE, which the check accepts (${sigma(24)})`, () => {
    const [, text] = read("catalog/README.md").match(/```text\n(Detection Rule License[\s\S]*?)```/)!;
    const pack: MappingPack = { description: "", license: "DRL-1.1", entries: [{ ...aws.entries[0], sigmaRules: [] }] };
    expect(noticeProblems("packs/aws-sigma.json", pack, `${read("NOTICE")}\n\n${text}`)).toEqual([]);
    expect(noticeProblems("packs/aws-sigma.json", pack, "")).toHaveLength(1);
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

describe("the check of links from Sigma rules", () => {
  const rule: SigmaSource = { id: "00000000-0000-4000-8000-000000000001", title: "Made-up rule", author: "A. Author", license: "DRL-1.1", reference: "https://example.com/rule.yml" };
  const link: MappingEntry = { source: "cloudTrail", event: "iam:CreateUser", technique: "T1136.003", reason: "", reference: rule.reference, reviewed: false, sigmaRules: [rule] };
  const checked = (change: Record<string, unknown>) => problemsOf({ entries: [{ ...link, ...change }] });
  const problem = (text: string) => `made-up.json, entry 1 (iam:CreateUser): ${text}`;

  it(`asks for a reason only when the entry is marked as reviewed (${sigma(20)})`, () => {
    expect(checked({})).toEqual([]);
    expect(checked({ reviewed: undefined })).not.toContain(problem("has no reason"));
    expect(checked({ reviewed: true, reason: "Made up." })).toEqual([]);
    for (const reason of ["", " ", undefined]) expect(checked({ reviewed: true, reason })).toEqual([problem("has no reason")]);
  });

  it(`asks for the reason of an entry that is not from a Sigma rule, whatever its mark (${sigma(20)})`, () => {
    const { sigmaRules: _, ...other } = link;
    expect(problemsOf({ entries: [other] })).toEqual([problem("has no reason")]);
  });

  it(`makes every other check of an entry that is not reviewed (${sigma(20)})`, () => {
    expect(checked({ technique: "T1562.008" })).toEqual([problem("T1562.008 is revoked. Use T1685.002")]);
    expect(checked({ reference: "" })).toEqual([problem("has no reference")]);
    expect(problemsOf({ entries: [link, link] })).toEqual(["made-up.json, entry 2 (iam:CreateUser): repeats entry 1"]);
  });

  it.each(["true", "yes", 1, null])(`finds the mark %j, which is neither true nor false (${sigma(20)})`, (reviewed) => {
    expect(checked({ reviewed })).toEqual([problem("reviewed is neither true nor false")]);
  });

  it.each([undefined, null, [], {}, "text"])(`finds that %j is no list of rules (${sigma(23)})`, (sigmaRules) => {
    expect(checked({ sigmaRules })).toEqual([problem("has no Sigma rule")]);
  });

  it.each(["id", "title", "author", "reference"])(`finds a rule without its %s, and accepts "not stated" (${sigma(23)})`, (part) => {
    expect(checked({ sigmaRules: [rule, { ...rule, [part]: "" }] })).toEqual([problem(`Sigma rule 2 has no ${part}`)]);
    expect(checked({ sigmaRules: [{ ...rule, [part]: "not stated" }] })).toEqual([]);
  });

  it.each([undefined, "", "not stated", " Not stated "])(`finds the licence %j, which states none, reviewed or not (${sigma(23)})`, (license) => {
    for (const change of [{}, { reviewed: true, reason: "Made up." }]) {
      expect(checked({ ...change, sigmaRules: [{ ...rule, license }] })).toEqual([problem("Sigma rule 1 states no licence")]);
    }
  });

  it(`finds a reviewed link that has lost its rules (${sigma(23)}, code-review F6)`, () => {
    const { sigmaRules: _, ...lost } = link;
    expect(problemsOf({ entries: [{ ...lost, reviewed: true, reason: "Made up." }] })).toEqual([problem("is marked as reviewed and names no Sigma rule. Put sigmaRules back, or remove reviewed when it is not from a Sigma rule")]);
  });

  it(`accepts a reviewed pack that was put into use as README.md says (${sigma(19, 22, 23)}, code-review F5)`, () => {
    const [, text] = read("catalog/README.md").match(/```text\n(Detection Rule License[\s\S]*?)```/)!;
    const event = "example:MadeUp"; // in no other pack
    const pack: MappingPack = { description: "", license: "DRL-1.1", entries: [{ ...link, event, reviewed: true, reason: "Made up." }] };
    expect(packProblems("packs/aws-sigma.json", pack, loadCatalog())).toEqual([]);
    expect(repeatedLinks([["packs/aws.json", aws], ["packs/aws-sigma.json", pack]])).toEqual([]);
    expect(noticeProblems("packs/aws-sigma.json", pack, `${read("NOTICE")}\n\n${text}`)).toEqual([]);
  });

  it(`finds a link that two packs have, and names both (${sigma(22)})`, () => {
    const pack = (...entries: MappingEntry[]): MappingPack => ({ description: "", license: "", entries });
    const one = pack({ ...link, event: "iam:Other" }, link);
    expect(repeatedLinks([["a.json", one], ["b.json", pack({ ...link, event: " IAM:createuser" })]])).toEqual([
      "b.json, entry 1 ( IAM:createuser): repeats entry 2 of a.json",
    ]);
    // Another source or technique makes another link.
    expect(repeatedLinks([["a.json", one], ["b.json", pack({ ...link, source: "other" }, { ...link, technique: "T1078" })]])).toEqual([]);
    expect(repeatedLinks([["packs/aws.json", aws], ["packs/aws-sigma.json", pack(link)]])).toEqual([
      expect.stringMatching(/^packs\/aws-sigma\.json, entry 1 \(iam:CreateUser\): repeats entry \d+ of packs\/aws\.json$/),
    ]);
  });

  describe("in NOTICE", () => {
    const pack: MappingPack = { description: "", license: "DRL-1.1", entries: [link] };
    const other = "MITRE ATT&CK(R)\n---------------\n\ncatalog/attack.json\n";
    const notice = (text: string) => `Trotline\n========\n\nDetection Rule License 1.1\n--------------------------\n\n${text}\n\n\n${other}`;
    const ADDRESS = "https://github.com/SigmaHQ/Detection-Rule-License";
    const problems = (text: string, checkedPack = pack) => noticeProblems("packs/made-up.json", checkedPack, text);
    const missing = (wanted: string) => `packs/made-up.json: the section "Detection Rule License 1.1" of NOTICE does not name ${wanted}`;

    it(`accepts a section with the file and the address (${sigma(23)})`, () => {
      expect(problems(notice(`catalog/packs/made-up.json has links from Sigma rules:\n${ADDRESS}.`))).toEqual([]);
    });

    it(`finds that the section, the file or the address is missing (${sigma(23)})`, () => {
      expect(problems(other)).toEqual(['packs/made-up.json: NOTICE has no section "Detection Rule License 1.1"']);
      expect(problems(notice(ADDRESS))).toEqual([missing("catalog/packs/made-up.json")]);
      expect(problems(notice("catalog/packs/made-up.json"))).toEqual([missing(ADDRESS)]);
      expect(problems(notice(""))).toEqual([missing("catalog/packs/made-up.json"), missing(ADDRESS)]);
    });

    it(`does not take another section or a longer name for it (${sigma(23)})`, () => {
      expect(problems(`${notice(ADDRESS)}\ncatalog/packs/made-up.json\n`)).toEqual([missing("catalog/packs/made-up.json")]);
      expect(problems(notice(`catalog/packs/made-up.json.old ${ADDRESS}`))).toEqual([missing("catalog/packs/made-up.json")]);
    });

    it(`asks for it also when a link is reviewed, and for no pack without such links (${sigma(23)})`, () => {
      expect(problems(other, { ...pack, entries: [{ ...link, reviewed: true, reason: "Made up." }] })).toHaveLength(1);
      expect(problems(other, aws)).toEqual([]);
    });
  });
});
