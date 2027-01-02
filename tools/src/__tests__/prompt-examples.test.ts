/**
 * The agent's prompt gives away no answer of a practice incident, and its examples name operations as the sources do.
 * No model is called. Keys, evidence and mapping packs are read from their folders, so new ones are checked too.
 * A test cannot tell whether two stories are alike: a person compares them.
 *
 * Verifies:
 *   20270101-practice-answers-in-the-prompt/AC-1, 20270101-practice-answers-in-the-prompt/AC-2,
 *   20270101-practice-answers-in-the-prompt/AC-4, 20270101-practice-answers-in-the-prompt/AC-5,
 *   20270101-practice-answers-in-the-prompt/AC-6, 20270101-practice-answers-in-the-prompt/AC-8,
 *   20270101-practice-answers-in-the-prompt/AC-11
 */

import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadCatalog } from "../../../catalog/load.js";
import type { AnswerKey } from "../../../evaluation/types.js";
import { read, ROOT } from "./imports.js";
import { withoutStrayFiles } from "./stray-files.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20270101-practice-answers-in-the-prompt/AC-${n}`).join(", ");

const PROMPT = read("adapters/claude-code/prompt.md");
/** The prompt of the published runs, whose examples were taken from `sample-incident`. */
const OLD_PROMPT = read("evaluation/runs/prompt-f6a7ce7.md");
const FORMATS = ["indicator-matrix", "technique-coverage", "timeline"] as const;
type Format = (typeof FORMATS)[number];

const KEYS = readdirSync(join(ROOT, "evaluation/answer-keys"))
  .filter((file) => file.endsWith(".json"))
  .map((file) => ({ name: file.replace(/\.json$/, ""), ...(JSON.parse(read(`evaluation/answer-keys/${file}`)) as AnswerKey).expected }));
const EVIDENCE = withoutStrayFiles(
  readdirSync(join(ROOT, "evidence"), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(ROOT.length)),
).map((file) => ({ file, text: read(file).toLowerCase() }));
const EVENTS = loadCatalog().linksByEvent;

/** Whole values in any letter case: T1087 is not in T1087.004. */
const has = (text: string, value: string) =>
  new RegExp(`(?<![\\w.-])${value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-]|\\.\\w)`, "i").test(text);
const flat = (text: string) => text.replace(/\s+/g, " ");

/** A report format as it is in a prompt. */
function formatIn(prompt: string, name: Format): string {
  const found = prompt.split(`<reference_file path="schemas/${name}.md">`)[1]?.split("</reference_file>")[0];
  if (!found) throw new Error(`Not in the prompt: ${name}`);
  return found;
}
/** The rows of an example, without the two of the header. */
const rowsIn = (prompt: string, name: Format) =>
  formatIn(prompt, name).split("\n## Example\n")[1].split("\n").filter((line) => line.startsWith("|")).slice(2);
const allRows = (prompt: string) => FORMATS.flatMap((name) => rowsIn(prompt, name));
const cells = (row: string) => row.split("|").slice(1, -1).map((cell) => cell.trim());
const operationsIn = (text: string) => [...text.matchAll(/`([^`]+)`/g)].map(([, name]) => name);
const techniqueIn = (row: string) => /\bT\d{4}(?:\.\w+)?\b/.exec(row)?.[0];
const confirmedRows = (prompt: string) => rowsIn(prompt, "technique-coverage").filter((row) => cells(row)[2] === "CONFIRMED");

type Key = (typeof KEYS)[number];
const indicatorsOf = ({ iocs, mustNotFlagAsMalicious, requiredLinks = [] }: Key) => [
  ...iocs.map(({ value }) => value),
  ...mustNotFlagAsMalicious.map(({ principal }) => principal),
  ...requiredLinks.flatMap(({ names }) => names),
];

/** Each indicator that a prompt has, with its key. For `ssm:SendCommand`, the operation alone counts too. */
const givenIndicators = (prompt: string) =>
  KEYS.flatMap((key) =>
    [...new Set(indicatorsOf(key))]
      .filter((value) => has(prompt, value) || (/^[a-z][\w-]*:[A-Z]\w+$/.test(value) && has(prompt, value.split(":")[1])))
      .map((value) => `${value} (${key.name})`));

/** An IPv6 address. A time such as 11:09 has one colon only. */
const IPV6 = /\b[0-9a-f]{1,4}(?::{1,2}[0-9a-f]{1,4}){2,}\b/gi;
/** The addresses in the examples, and the names with a dot or a hyphen. Not the words that a format defines. */
const namesIn = (prompt: string) => [
  ...new Set(
    FORMATS.flatMap((name) => {
      const defined = new Set(operationsIn(formatIn(prompt, name).split("\n## Format\n")[1].split("\n## ")[0]));
      const rows = rowsIn(prompt, name).join("\n");
      return [...(rows.match(/[A-Za-z0-9]+(?:[.-][A-Za-z0-9]+)+/g) ?? []), ...(rows.match(IPV6) ?? [])].filter((word) => !defined.has(word) && !techniqueIn(word));
    }),
  ),
];
const namesInEvidence = (prompt: string) => namesIn(prompt).filter((name) => EVIDENCE.some(({ text }) => text.includes(name.toLowerCase())));

/** The start of each address in the examples, as far as its network, that an address in the evidence has too. */
const networksInEvidence = (prompt: string) => {
  const networks = namesIn(prompt).flatMap((name) => /^(?:\d+\.){3}(?=\d+$)|^(?:[0-9a-f]+:){3}/i.exec(name)?.[0] ?? []);
  return [...new Set(networks)].filter((network) => EVIDENCE.some(({ text }) => new RegExp(`(?<![\\w.:])${network.replace(/\./g, "\\.")}`, "i").test(text)));
};

const gapWordsIn = (prompt: string) => {
  const text = flat(allRows(prompt).join("\n")).toLowerCase();
  return KEYS.flatMap(({ name, visibilityGaps }) =>
    visibilityGaps.flatMap(({ keywords }) => keywords).filter((word) => text.includes(word.toLowerCase())).map((word) => `${word} (${name})`));
};

/** Each technique whose row has a word that a key accepts for it, or for its parent. In any status: ruling out can earn points too. */
const earnedTechniques = (prompt: string) =>
  rowsIn(prompt, "technique-coverage").filter(techniqueIn).flatMap((row) => {
    const id = techniqueIn(row)!;
    return KEYS.flatMap(({ name, ttc }) =>
      ttc.filter(({ technique }) => technique === id || technique === id.split(".")[0])
        .flatMap(({ evidenceWords }) => evidenceWords)
        .filter((word) => has(row, word))
        .map((word) => `${id}: ${word} (${name})`));
  });

const linksOf = (operation: string) => {
  const name = operation.toLowerCase();
  return [...EVENTS].filter(([event]) => event === name || event.endsWith(`:${name}`)).flatMap(([, links]) => links);
};
/** What is wrong with the operations of the examples. */
function operationProblems(prompt: string): string[] {
  const inRows = allRows(prompt).flatMap((row) =>
    operationsIn(row).flatMap((operation) => {
      const links = linksOf(operation);
      const technique = techniqueIn(row);
      // The packs write names as the sources do, also in the case of their letters.
      if (!links.some(({ event }) => event === operation || event.endsWith(`:${operation}`))) return [`in no mapping pack: ${operation}`];
      return technique && !links.some((link) => link.technique === technique) ? [`not linked: ${operation}, ${technique}`] : [];
    }));
  return [
    ...inRows,
    ...confirmedRows(prompt).filter((row) => operationsIn(row).length === 0).map((row) => `no operation: ${techniqueIn(row)}`),
    ...rowsIn(prompt, "timeline").map((row) => cells(row)[3]).filter((event) => operationsIn(event).length === 0).map((event) => `no operation: ${event}`),
  ];
}

const NAMES_RULE = 'Write accounts and operations as the source writes them, such as `first.last` and not only "First Last".';
const PLAIN_WORDS = "The operations are in plain words here.";

/** The prompt with a change in one text, which has to be there. */
function changed(from: string, to: string): string {
  expect(PROMPT).toContain(from);
  return PROMPT.replace(from, to);
}

describe("what the checks read", () => {
  it("is there, so that no check passes on nothing", () => {
    const names = readdirSync(join(ROOT, "evidence"), { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
    expect(names.length).toBeGreaterThanOrEqual(5);
    expect(KEYS.map(({ name }) => name).sort()).toEqual(expect.arrayContaining(names));
    for (const name of names) expect(EVIDENCE.filter(({ file }) => file.startsWith(`evidence/${name}/`)).length, name).toBeGreaterThan(1);
    for (const key of KEYS) {
      expect(indicatorsOf(key).length, key.name).toBeGreaterThan(0);
      expect(key.ttc.flatMap(({ evidenceWords }) => evidenceWords).length, key.name).toBeGreaterThan(0);
      expect(key.visibilityGaps.flatMap(({ keywords }) => keywords).length, key.name).toBeGreaterThan(0);
    }
    expect(KEYS.some(({ requiredLinks }) => requiredLinks?.length)).toBe(true);
    expect(FORMATS.map((name) => rowsIn(PROMPT, name).length)).toEqual([3, 5, 5]);
    expect(confirmedRows(PROMPT)).toHaveLength(3);
    expect(namesIn(PROMPT)).toEqual(expect.arrayContaining(["greta.olsen", "shop-notices", "2001:db8:9c::4e", "10.24.0.0", "10.60.8.15"]));
  });

  it("is the same in the prompt as in the files under workflow/", () => {
    for (const name of FORMATS) expect(formatIn(PROMPT, name).trim()).toBe(read(`workflow/schemas/${name}.md`).trim());
  });
});

describe(`the prompt and the answer keys (${ac(1)})`, () => {
  it("have no indicator in common", () => {
    expect(givenIndicators(PROMPT)).toEqual([]);
  });

  it("had four in common in the published runs", () => {
    expect(givenIndicators(OLD_PROMPT).sort()).toEqual(
      ["198.51.100.42", "198.51.100.44", "backup-monitor-svc", "ci-deploy-svc"].map((value) => `${value} (sample-incident)`),
    );
  });

  it("are compared for every indicator of every key", () => {
    for (const key of KEYS) {
      for (const value of indicatorsOf(key)) expect(givenIndicators(`${PROMPT}\nSearch ${value.toUpperCase()}.`), value).toContain(`${value} (${key.name})`);
    }
    expect(givenIndicators(`${PROMPT}\nSearch SendCommand.`)).toEqual(["ssm:SendCommand (sample-incident)"]);
  });
});

describe(`the examples and the practice incidents (${ac(2)})`, () => {
  it("share no account, address or resource", () => {
    expect(namesInEvidence(PROMPT)).toEqual([]);
    expect(namesInEvidence(OLD_PROMPT)).toEqual(expect.arrayContaining(["ci-deploy-svc", "backup-monitor-svc", "198.51.100.42", "198.51.100.44"]));
  });

  it("share no network, so that no range looks harmless or hostile (code-review F3)", () => {
    expect(networksInEvidence(PROMPT)).toEqual([]);
    expect(networksInEvidence(changed("2001:db8:9c::4e (unrecognized external)", "192.0.2.77 (unrecognized external)"))).toEqual(["192.0.2."]);
    expect(networksInEvidence(changed("2001:db8:9c::4e (unrecognized external)", "2001:db8:40::4e (unrecognized external)"))).toEqual(["2001:db8:40:"]);
  });

  it("share no gap", () => {
    expect(gapWordsIn(PROMPT)).toEqual([]);
    expect(gapWordsIn(changed("The source for access to mailboxes is absent", "There are no data events"))).toContain("no data event (sample-incident)");
  });

  it("give no technique evidence that a key accepts for it", () => {
    expect(earnedTechniques(PROMPT)).toEqual([]);
    expect(earnedTechniques(OLD_PROMPT)).toEqual(["T1136.003: backup-monitor-svc (sample-incident)"]);
    // A key with the parent technique counts too.
    expect(earnedTechniques(changed("`Publish` by shop-notices", "`RunInstances` by shop-notices"))).toEqual(["T1496.003: RunInstances (demo-incident)"]);
  });

  it("do so for a technique that is ruled out too (code-review F4)", () => {
    const found = earnedTechniques(changed("| T1685.002 | CONFIRMED | `DeleteLogGroup`", "| T1685.002 | RULED OUT | `StopLogging`"));
    expect(found).toContain("T1685.002: StopLogging (demo-incident)");
  });
});

describe(`the operations in the examples (${ac(4, 8)})`, () => {
  it("are in a mapping pack, which links them to the technique of their row", () => {
    expect(operationProblems(PROMPT)).toEqual([]);
  });

  it.each([
    ["an operation that no pack has", "| `UpdateService` |", "| `UpdateShop` |", "in no mapping pack: UpdateShop"],
    ["other letters than the source has", "| `UpdateService` |", "| `updateservice` |", "in no mapping pack: updateservice"],
    ["another technique", "| T1685.002 | CONFIRMED |", "| T1098.003 | CONFIRMED |", "not linked: DeleteLogGroup, T1098.003"],
    ["a confirmed row in plain words", "`DeleteLogGroup` on shop-notices-log", "Deleted shop-notices-log", "no operation: T1685.002"],
    ["an event in plain words", "| `UpdateService` |", "| Release the shop |", "no operation: Release the shop"],
  ])("fail for %s", (_name, from, to, problem) => {
    expect(operationProblems(changed(from, to))).toEqual([problem]);
  });

  it("were in plain words in the published runs", () => {
    expect(operationProblems(OLD_PROMPT)).toHaveLength(8);
    expect(OLD_PROMPT).toContain(PLAIN_WORDS);
    expect(PROMPT).not.toContain(PLAIN_WORDS);
  });
});

describe(`names as the source writes them (${ac(5)})`, () => {
  it.each(FORMATS)("are asked for in the rules of %s", (name) => {
    const rulesOf = (prompt: string) => flat(formatIn(prompt, name).split("\n## Rules\n")[1].split("\n## ")[0]);
    expect(rulesOf(PROMPT)).toContain(NAMES_RULE);
    expect(rulesOf(OLD_PROMPT)).not.toContain(NAMES_RULE);
  });
});

describe(`what each log does not cover (${ac(6)})`, () => {
  /** The step of Phase 4 that asks for it, or nothing. */
  const stepIn = (text: string) =>
    flat(text.split("\n### Phase 4 — Scope Determination\n")[1].split("\n### ")[0]).split("- [ ] ").find((step) => step.startsWith("For each kind of log,")) ?? "";

  it.each([["workflow/system-prompt.md", read("workflow/system-prompt.md")], ["the prompt", PROMPT]])("is asked for in Phase 4 of %s", (_name, text) => {
    expect(stepIn(text)).toContain("say which resources it covers and which it does not.");
    expect(stepIn(text)).toContain("Write each one that is not covered as a visibility gap, with what cannot be determined.");
  });

  it("is asked for in general, without a name or a gap of a practice incident", () => {
    for (const { name, visibilityGaps } of KEYS) {
      const words = visibilityGaps.flatMap(({ keywords }) => keywords).filter((word) => stepIn(PROMPT).toLowerCase().includes(word.toLowerCase()));
      expect(words, name).toEqual([]);
    }
  });

  it("names nothing that the evidence of a practice incident has", () => {
    const step = stepIn(PROMPT);
    expect(operationsIn(step)).toEqual([]);
    const names = step.match(/[A-Za-z0-9]+(?:[._-][A-Za-z0-9]+)+/g) ?? [];
    expect(names.filter((name) => EVIDENCE.some(({ text }) => text.includes(name.toLowerCase())))).toEqual([]);
  });

  it("was not asked for in the published runs", () => {
    expect(stepIn(OLD_PROMPT)).toBe("");
  });
});

describe("the form of the examples", () => {
  /** The header of each table of a format, and the status words that it allows. */
  const formOf = (prompt: string, name: Format) => ({
    headers: formatIn(prompt, name).split("\n").filter((line, i, lines) => line.startsWith("|") && lines[i + 1]?.startsWith("|-")),
    statuses: [...new Set(formatIn(prompt, name).match(/confirmed-unauthorized|suspicious|\b(?:CONFIRMED|RULED OUT|VISIBILITY GAP)\b/g) ?? [])].sort(),
  });

  it.each(FORMATS)(`keeps the headers and the status words of %s (20270101-practice-answers-in-the-prompt/AC-11)`, (name) => {
    expect(formOf(PROMPT, name).headers.length).toBeGreaterThan(0);
    expect(formOf(PROMPT, name)).toEqual(formOf(OLD_PROMPT, name));
  });
});
