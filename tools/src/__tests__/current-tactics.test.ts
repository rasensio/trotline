/**
 * Every file that names a tactic uses the current ones: the 15 in catalog/attack.json.
 *
 * Files are read from their folders, so a new report format or answer key is checked without a change here.
 *
 * Verifies:
 *   20261227-current-tactics/AC-1, 20261227-current-tactics/AC-2, 20261227-current-tactics/AC-3,
 *   20261227-current-tactics/AC-4, 20261227-current-tactics/AC-5, 20261227-current-tactics/AC-6,
 *   20261227-current-tactics/AC-7, 20261227-current-tactics/AC-8, 20261227-current-tactics/AC-12
 */

import { readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadCatalog } from "../../../catalog/load.js";
import type { TacticAnswer, TechniqueAnswer } from "../../../catalog/types.js";
import type { AnswerKey } from "../../../evaluation/types.js";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { withServer } from "./ask.js";
import { read } from "./imports.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-current-tactics/AC-${n}`).join(", ");
const flat = (file: string) => read(file).replace(/\s+/g, " ");

const { attack, active, revoked, deprecated, aws, awsOnly } = loadCatalog();
/** The old name in any letter case, also with a hyphen or across a line break. */
const OLD_NAME = /defen[sc]e[\s_-]+evasion/i;

const NAMES = attack.tactics.map(({ name }) => name);

const ROOT = fileURLToPath(new URL("../../..", import.meta.url));
/** The files in a folder and the folders in it, by their path from the root. */
const filesIn = (folder: string) =>
  readdirSync(join(ROOT, folder), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(ROOT, join(entry.parentPath, entry.name)))
    .sort();

/** The files that list all tactics, with the words around the list. */
const LISTS: Record<string, RegExp> = {
  "workflow/system-prompt.md": /using the tactics of the technique catalog: ([^.]+)\./,
  "workflow/schemas/technique-coverage.md": /a MITRE ATT&CK tactic \(([^)]+)\)\./,
};

/** The tactics between the words around a list. Throws when the words are not there. */
function listedIn(text: string, list: RegExp): string[] {
  const found = list.exec(text.replace(/\s+/g, " "));
  if (!found) throw new Error(`No list of tactics: ${list}`);
  return found[1].split(", ");
}

/** What differs between a list and the current tactics. */
const listProblems = (listed: string[]) => [
  ...NAMES.filter((name) => !listed.includes(name)).map((name) => `lacks ${name}`),
  ...listed.filter((name) => !NAMES.includes(name)).map((name) => `has ${name}`),
  ...listed.filter((name, i) => listed.indexOf(name) !== i).map((name) => `repeats ${name}`),
];

/** The cells of every column "Tactic" in the Markdown tables of a text. */
function tacticCells(text: string): string[] {
  const cells: string[] = [];
  let column = -1;
  for (const line of text.split("\n")) {
    if (!line.startsWith("|")) {
      column = -1;
      continue;
    }
    const row = line.split("|").slice(1, -1).map((cell) => cell.trim());
    if (row.includes("Tactic")) column = row.indexOf("Tactic");
    else if (column !== -1 && !/^:?-+:?$/.test(row[column])) cells.push(row[column]);
  }
  return cells;
}

/** The names of the tactics of an active or AWS-only technique, or why it has none. */
function tacticsOf(id: string): string[] | string {
  const official = active.get(id);
  if (official) return attack.tactics.filter((tactic) => official.tactics.includes(tactic.id)).map(({ name }) => name);
  const extension = awsOnly.get(id);
  if (extension) return extension.tactics.map(({ name }) => name);
  return revoked.has(id) ? "revoked" : deprecated.has(id) ? "deprecated" : "unknown";
}

/** What is wrong with the technique and tactic of each expected item. */
const keyProblems = (name: string, key: AnswerKey) =>
  key.expected.ttc.flatMap(({ tactic, technique }) => {
    const tactics = tacticsOf(technique);
    return [
      ...(NAMES.includes(tactic) ? [] : [`${name}: ${tactic} is not a current tactic`]),
      ...(typeof tactics === "string" ? [`${name}: ${technique} is ${tactics}`] : tactics.includes(tactic) ? [] : [`${name}: ${technique} is not in ${tactic}`]),
    ];
  });

/** The answer keys among the files of their folder, which can hold others, such as the .DS_Store of macOS. */
const keysAmong = (files: string[]) => files.filter((file) => file.endsWith(".json"));
const KEYS = keysAmong(filesIn("evaluation/answer-keys"));
const keyIn = (file: string) => JSON.parse(read(file)) as AnswerKey;

/** Each entry of ttc.json that had the old tactic, with the one that it has now. Written by hand. */
const REPLACED_TACTIC: Record<string, string[]> = {
  TA0005: ["T1070", "T1070.A001", "T1078", "T1078.004", "T1078.A001", "T1078.A002", "T1535"],
  TA0112: [
    "T1484", "T1484.002", "T1562", "T1562.007", "T1562.008", "T1562.A001", "T1578", "T1578.001", "T1578.002", "T1578.003",
    "T1578.005", "T1666", "T1666.A001", "T1666.A002",
  ],
};
/** The tactics of the AWS-only entries among them. Written by hand. */
const AWS_ONLY: Record<string, string[]> = {
  "T1070.A001": ["Stealth"],
  "T1078.A001": ["Stealth", "Persistence", "Privilege Escalation", "Initial Access"],
  "T1078.A002": ["Stealth", "Persistence", "Privilege Escalation", "Initial Access"],
  "T1562.A001": ["Defense Impairment"],
  "T1666.A001": ["Persistence", "Defense Impairment", "Lateral Movement"],
  "T1666.A002": ["Defense Impairment"],
};

const lookUp = async <T>(args: Record<string, string>): Promise<T> =>
  withServer(new LocalBundleBackend(join(ROOT, "evidence/sample-incident")), async (ask) => JSON.parse(await ask("catalog_lookup", args)) as T);

describe("the current tactics", () => {
  it(`are 15, with Stealth and Defense Impairment (${ac(1)})`, () => {
    expect(attack.tactics).toHaveLength(15);
    expect(attack.tactics).toContainEqual(expect.objectContaining({ id: "TA0005", name: "Stealth" }));
    expect(attack.tactics).toContainEqual(expect.objectContaining({ id: "TA0112", name: "Defense Impairment" }));
  });
});

describe("the workflow", () => {
  it.each(Object.entries(LISTS))(`lists exactly the current tactics in %s (${ac(1)})`, (file, list) => {
    expect(listProblems(listedIn(read(file), list))).toEqual([]);
  });

  it(`names only current tactics in the tables of the report formats (${ac(1)})`, () => {
    const formats = filesIn("workflow/schemas");
    const cells = formats.flatMap((file) => tacticCells(read(file)).map((tactic) => ({ file, tactic })));
    // Guards against tables that are not read.
    for (const file of ["workflow/schemas/technique-coverage.md", "workflow/schemas/timeline.md"]) expect(cells.filter((cell) => cell.file === file)).toHaveLength(5);
    // An event of the timeline can have no tactic.
    expect(cells.filter(({ tactic }) => tactic !== "—" && !NAMES.includes(tactic))).toEqual([]);
  });

  it(`gives the removal of logging the tactic Defense Impairment (${ac(3)}, 20270101-practice-answers-in-the-prompt/AC-12)`, () => {
    const rows = read("workflow/schemas/timeline.md").split("\n");
    const header = rows.find((row) => row.startsWith("| Time (UTC) |"))!;
    const row = rows.filter((one) => /\| (?:Turn off audit logging|`DeleteLogGroup`) \|/.test(one));
    expect(row).toHaveLength(1);
    expect(tacticCells(`${header}\n${row[0]}`)).toEqual(["Defense Impairment"]);
  });

  it.each([["workflow", 5], ["adapters", 5], ["evaluation/answer-keys", 3], ["evaluation/samples", 3]] as const)(`does not have the old name in %s/ (${ac(2)})`, (folder, atLeast) => {
    const files = filesIn(folder);
    expect(files.length).toBeGreaterThanOrEqual(atLeast);
    expect(files.filter((file) => OLD_NAME.test(read(file)))).toEqual([]);
  });
});

describe("the answer keys", () => {
  it("are found", () => {
    expect(KEYS).toEqual(expect.arrayContaining(["demo", "northgate", "sample"].map((name) => `evaluation/answer-keys/${name}-incident.json`)));
  });

  it.each(KEYS)(`has only current techniques, each with a current tactic of its own: %s (${ac(1, 7)})`, (file) => {
    const key = keyIn(file);
    expect(key.expected.ttc.length).toBeGreaterThan(0);
    expect(keyProblems(file, key)).toEqual([]);
  });

  it.each([["demo", "RULED OUT"], ["northgate", "RULED OUT"], ["sample", "CONFIRMED"]])(`expects Defense Impairment with T1685.002 for %s-incident (${ac(8)})`, (name, status) => {
    const { ttc } = keyIn(`evaluation/answer-keys/${name}-incident.json`).expected;
    const items = ttc.filter(({ tactic, technique }) => tactic === "Defense Impairment" || technique === "T1685.002");
    expect(items).toEqual([expect.objectContaining({ tactic: "Defense Impairment", technique: "T1685.002", status })]);
  });

  it(`do not say that the catalog uses an old ID (${ac(8)})`, () => {
    expect(read("evaluation/answer-keys/demo-incident.json")).not.toMatch(/bundled catalog|still uses/);
  });
});

describe("the checks", () => {
  it(`find a tactic that is missing, wrong or there twice in a list (${ac(1)})`, () => {
    const text = `(${NAMES.join(", ")})`;
    const list = /\(([^)]+)\)/;
    expect(listProblems(listedIn(text, list))).toEqual([]);
    expect(listProblems(listedIn(text.replace("Stealth, ", ""), list))).toEqual(["lacks Stealth"]);
    expect(listProblems(listedIn(text.replace("Stealth", "Defense\nEvasion"), list))).toEqual(["lacks Stealth", "has Defense Evasion"]);
    expect(listProblems(listedIn(text.replace("Impact", "Impact, Impact, etc."), list))).toEqual(["has etc.", "repeats Impact"]);
    expect(() => listedIn("Other words.", list)).toThrow("No list of tactics");
  });

  it(`read the column of the tactic, and no other table (${ac(1)})`, () => {
    expect(tacticCells("| A | Tactic |\n|---|:---|\n| x | Impact |\n| y | Other |\n\n| A | B |\n|---|---|\n| x | z |")).toEqual(["Impact", "Other"]);
  });

  it.each([
    ["T1562.008", "Defense Impairment", ["k: T1562.008 is revoked"]],
    ["T1108", "Persistence", ["k: T1108 is deprecated"]],
    ["T9999", "Impact", ["k: T9999 is unknown"]],
    ["T1685.002", "Stealth", ["k: T1685.002 is not in Stealth"]],
    ["T1685.002", "Defense Evasion", ["k: Defense Evasion is not a current tactic", "k: T1685.002 is not in Defense Evasion"]],
    ["T1562.A001", "Stealth", ["k: T1562.A001 is not in Stealth"]],
    ["T1562.A001", "Defense Impairment", []],
    ["T1685.002", "Defense Impairment", []],
  ])(`judge %s with %s in a key (${ac(1, 7)})`, (technique, tactic, problems) => {
    const key = keyIn("evaluation/answer-keys/sample-incident.json");
    const [item] = key.expected.ttc;
    expect(keyProblems("k", { ...key, expected: { ...key.expected, ttc: [{ ...item, technique, tactic }] } })).toEqual(problems);
  });

  it("take only the JSON files of the folder as answer keys (code-review F2)", () => {
    expect(keysAmong(["keys/.DS_Store", "keys/README.md", "keys/a-incident.json"])).toEqual(["keys/a-incident.json"]);
  });

  it.each(["Defense Evasion", "defense-evasion", "DEFENCE EVASION", "Defense\n  Evasion", "defense_evasion"])(`find the old name as %j (${ac(2)})`, (name) => {
    expect(`a ${name} b`).toMatch(OLD_NAME);
  });
});

describe("the AWS part of the catalog", () => {
  it(`has only current tactics, each with its own ID and short name (${ac(1, 2)})`, () => {
    const current = attack.tactics.map(({ shortName, name, id }) => ({ shortName, name, id }));
    for (const { id, tactics } of aws.techniques) {
      expect(tactics.length, id).toBeGreaterThan(0);
      for (const tactic of tactics) expect(current, id).toContainEqual(tactic);
    }
    expect(JSON.stringify([attack.tactics.map(({ shortName, name }) => [shortName, name]), aws.techniques.map(({ tactics }) => tactics)])).not.toMatch(OLD_NAME);
  });

  it(`gives each replaced tactic as ATT&CK does for the current technique or parent (${ac(4)})`, () => {
    const replaced = Object.entries(REPLACED_TACTIC).flatMap(([tactic, ids]) => ids.map((id) => ({ tactic, id })));
    expect(replaced).toHaveLength(21);
    for (const { tactic, id } of replaced) {
      const entry = aws.techniques.find((technique) => technique.id === id)!;
      const either = (ids: string[]) => ids.filter((one) => one in REPLACED_TACTIC);
      expect(either(entry.tactics.map((one) => one.id)), id).toEqual([tactic]);
      const official = awsOnly.has(id) ? entry.parentId! : id;
      expect(either(active.get(revoked.get(official)?.replacedBy ?? official)!.tactics), id).toEqual([tactic]);
    }
    // No other entry has one of the two.
    const having = aws.techniques.filter(({ tactics }) => tactics.some(({ id }) => id in REPLACED_TACTIC)).map(({ id }) => id);
    expect(having.sort()).toEqual(replaced.map(({ id }) => id).sort());
  });

  it.each(Object.entries(AWS_ONLY))(`gives %s its tactics in an answer (${ac(5)})`, async (techniqueId, names) => {
    const { technique } = await lookUp<TechniqueAnswer>({ techniqueId });
    expect(technique!.id).toBe(techniqueId);
    expect(technique!.tactics.map(({ name }) => name)).toEqual(names);
  });

  it.each([["TA0005", "Stealth"], ["TA0112", "Defense Impairment"]])(`lists the right AWS-only techniques under %s, %s (${ac(6)})`, async (tacticId, name) => {
    const answer = await lookUp<TacticAnswer>({ tacticId });
    expect(answer.tactic).toEqual({ id: tacticId, name });
    const listed = answer.techniques.map(({ id }) => id).filter((id) => id in AWS_ONLY);
    expect(listed.sort()).toEqual(Object.keys(AWS_ONLY).filter((id) => AWS_ONLY[id].includes(name)).sort());
  });
});

describe("the documents", () => {
  it(`say that the tactics of the AWS part were updated (${ac(12)})`, () => {
    expect(flat("catalog/README.md")).toContain("The tactics in `ttc.json` were updated to the names of ATT&CK 20.2: Stealth or Defense Impairment replaced Defense Evasion.");
    expect(flat("docs/ARCHITECTURE.md")).toContain("they are returned as they are in `ttc.json`, so the parent ID of one can be out of date.");
  });

  it(`use the current tactic and technique for the sample incident (${ac(12)})`, () => {
    const readme = read("evidence/sample-incident/README.md");
    expect(readme).toContain("5. **Defense impairment** — S3 access logging is turned off");
    expect(readme).toContain(`| Defense Impairment | T1685.002 ${active.get("T1685.002")!.name} | CONFIRMED`);
    expect(readme).not.toMatch(OLD_NAME);
    expect(readme).not.toContain("T1562.008");
  });

  it(`quote the new prompt beside the old words (${ac(12)})`, () => {
    const entry = read("docs/workflow-safeguards.md").split(/^### /m).find((part) => part.startsWith("SG-053:"))!;
    const [oldWords, newWords] = entry.split("\n").find((line) => line.startsWith("| Structure findings"))!.split(" | ");
    expect(oldWords).toContain("Defense Evasion");
    expect(listProblems(listedIn(newWords, LISTS["workflow/system-prompt.md"]))).toEqual([]);
  });
});
