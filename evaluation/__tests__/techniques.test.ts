/**
 * What earns the points of a technique: its ID and its evidence in one passage of the report.
 *
 * Verifies: 20261227-neutral-scorer/AC-1, 20261227-neutral-scorer/AC-2, 20261227-neutral-scorer/AC-3
 * 20261227-neutral-scorer/AC-4, 20261227-neutral-scorer/AC-5, 20261227-neutral-scorer/AC-6
 * 20261227-neutral-scorer/AC-7, 20261227-neutral-scorer/AC-8, 20261227-neutral-scorer/AC-15
 * 20261227-neutral-scorer/AC-16
 */

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { passagesOf } from "../passages.js";
import { scoreOutput } from "../score.js";
import { earnsPoints } from "../techniques.js";
import type { AnswerKey, ExpectedTtc } from "../types.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-neutral-scorer/AC-${n}`).join(", ");

const PERSISTENCE: ExpectedTtc = { tactic: "Persistence", technique: "T1136.003", status: "CONFIRMED", critical: true, evidenceWords: ["CreateUser", "203.0.113.1", "Run Command"] };
const earns = (report: string, changes: Partial<ExpectedTtc> = {}) => earnsPoints(passagesOf(report), { ...PERSISTENCE, ...changes });

describe("a technique", () => {
  it.each([
    ["a table row", "| Persistence | T1136.003 | CONFIRMED | CreateUser |"],
    ["a row of a table without outer lines", "Tactic | ID | Evidence\n---|---|---\nPersistence | T1136.003 | CreateUser"],
    ["a list item", "- T1136.003: CreateUser"],
    ["a list item with more lines", "- Persistence, T1136.003, CONFIRMED\n  (calls of CreateUser)."],
    ["a list item with a line that is not indented", "* T1136.003\nCreateUser"],
    ["a list item that goes on after an empty line", "1. T1136.003\n\n   CreateUser"],
    ["an item inside another one", "- Persistence\n  - T1136.003: CreateUser"],
    ["a paragraph", "The attacker used\nCreateUser, which is T1136.003."],
    ["a paragraph with several sentences and one ID", "A user was made with CreateUser. This is T1136.003."],
    ["a sentence of a paragraph with several IDs", "T1078.004 came first. Then came CreateUser, which is T1136.003."],
    ["a quote", "> The attacker used\n> CreateUser (T1136.003)."],
    ["a heading", "### T1136.003 with CreateUser"],
    ["a code block", "```\nT1136.003 CreateUser\n```"],
    ["lines that end as on Windows", "- T1136.003\r\n  CreateUser\r\n"],
    ["bold text and code", "**T1136.003** with `CreateUser`"],
    ["a link", "[the technique](https://attack.mitre.org/techniques/T1136/003/), seen as CreateUser"],
    ["other letter case", "t1136.003: CREATEUSER"],
    ["an operation with its service", "T1136.003 (iam:CreateUser)"],
    ["evidence with a dash after a blank", "T1136.003: CreateUser - seen once"],
    ["evidence with a hyphen at its end", "T1136.003: CreateUser-"],
    ["evidence words over two lines", "T1136.003 with Run\nCommand"],
  ])(`counts in %s (${ac(1)})`, (_name, report) => {
    expect(earns(report)).toBe(true);
  });

  it.each([
    ["the tactic alone", "Persistence was established."],
    ["the tactic and the evidence", "- Persistence: CreateUser"],
    ["the tactic, with another technique", "- Persistence, T1098.001: CreateUser"],
  ])(`does not count with %s (${ac(2)})`, (_name, report) => {
    expect(earns(report)).toBe(false);
  });

  it.each([
    ["alone", "- Persistence — T1136.003 — CONFIRMED"],
    ["with the evidence in another row", "| T1136.003 | CONFIRMED |\n| T1098.001 | CreateUser |"],
    ["with the evidence in another row without outer lines", "ID | Evidence\n---|---\nT1136.003 | yes\nT1098.001 | CreateUser"],
    ["as the header, with the evidence in a row", "Seen here:\nT1136.003 | CONFIRMED\n---|---\nCreateUser | yes"],
    ["with the evidence in another item", "- T1136.003\n- CreateUser"],
    ["with the evidence in an item inside it", "- T1136.003\n  - CreateUser"],
    ["with the evidence in the next paragraph", "T1136.003\n\nCreateUser"],
    ["with the evidence in text after a list", "- T1136.003\n\nCreateUser"],
    ["with the evidence below its heading", "## T1136.003\nCreateUser"],
    ["with the evidence below its underlined heading", "T1136.003\n---\nCreateUser"],
    ["with the evidence in the sentence of another ID", "We saw T1136.003. With CreateUser came T1098.001."],
    ["with a longer word", "T1136.003: CreateUserPool"],
    // code-review F4
    ["with a longer name that goes on after a hyphen", "T1136.003: CreateUser-test"],
    ["joined to another word (code-review F16)", "T1136.003: CreateUser-based activity"],
    ["joined to a number, as in a range (code-review F16)", "T1136.003 from 203.0.113.1-9"],
    ["with a longer name that begins before a hyphen", "T1136.003: old-CreateUser"],
    ["with the evidence after an abbreviation, beside another ID (code-review F7)", "T1136.003 was seen (e.g. CreateUser), then T1098.001."],
    ["with a longer address", "T1136.003 from 203.0.113.17"],
  ])(`does not count %s (${ac(3)})`, (_name, report) => {
    expect(earns(report)).toBe(false);
  });

  it(`counts with an ID that was replaced, in the report and in the key (${ac(4)})`, () => {
    const row = (id: string) => `| ${id} | CreateUser |`;
    for (const [expected, reported] of [["T1685.002", "T1562.008"], ["T1562.008", "T1685.002"], ["T1562.008", "T1562.008"]]) expect(earns(row(reported), { technique: expected }), reported).toBe(true);
    expect(earns(row("T1562.001"), { technique: "T1685.002" })).toBe(false);
  });

  it(`is named once by an old and a new ID, so its paragraph stays whole (${ac(4)})`, () => {
    expect(earns("T1562.008 is now T1685.002. We saw CreateUser.", { technique: "T1685.002" })).toBe(true);
  });

  it.each<[string, string, boolean]>([
    ["T1110", "T1110.001", true],
    ["T1110", "T1110", true],
    ["T1078.004", "T1078", false],
    ["T1078.004", "T1078.001", false],
    ["T1496", "T1496.A007", true],
    ["T1496.A007", "T1496.A007", true],
    ["T1078", "T1078.0045", false],
    ["T1078.004", "T1078.0045", false],
    ["T1078", "T10780", false],
    ["T1078", "XT1078", false],
    ["T1078", "T1078_old", false],
    ["T1078", "ÄT1078", false],
    ["T1078", "T1078.", true],
  ])(`expected as %s and given as %s: %s (${ac(5)})`, (technique, reported, counts) => {
    expect(earns(`- Seen CreateUser, ${reported}`, { technique })).toBe(counts);
    // The evidence words are needed here too.
    expect(earns(`- Seen, ${reported}`, { technique })).toBe(false);
  });
});

describe("a technique that is ruled out", () => {
  const isRuledOut = (report: string) => earns(report, { status: "RULED OUT" });

  it.each(["RULED OUT", "was denied", "failed", "unsuccessful", "attempted", "not successful"])(`counts with "%s" beside it (${ac(7)})`, (wording) => {
    expect(isRuledOut(`| T1136.003 | CreateUser | ${wording} |`)).toBe(true);
  });

  it.each([
    ["wording", "| T1136.003 | CreateUser | CONFIRMED |"],
    ["evidence", "| T1136.003 | RULED OUT |"],
    ["ID", "| Persistence | CreateUser | RULED OUT |"],
  ])(`does not count without its %s (${ac(7)})`, (_name, report) => {
    expect(isRuledOut(report)).toBe(false);
  });

  it.each([
    ["row", "| T1136.003 | CreateUser | CONFIRMED |\n| T1685.002 | StopLogging | denied |"],
    ["item", "- T1136.003: CreateUser\n- T1685.002: denied"],
    ["sentence", "CreateUser is T1136.003. StopLogging, T1685.002, was denied."],
    ["heading", "## Ruled out\n\n- T1136.003: CreateUser"],
  ])(`does not count with the wording in another %s (${ac(8)})`, (_name, report) => {
    expect(isRuledOut(report)).toBe(false);
  });
});

describe("the sample reports", () => {
  const score = (incident: string, change = (text: string) => text, report = `${incident}-good`) =>
    scoreOutput(JSON.parse(readFileSync(`evaluation/answer-keys/${incident}.json`, "utf-8")) as AnswerKey, change(readFileSync(`evaluation/samples/${report}.md`, "utf-8")));
  const scoresOf = ({ dimensions }: ReturnType<typeof score>) => Object.values(dimensions).map((dimension) => dimension.score);

  it.each(["sample-incident", "northgate-incident"])(`have full marks when good: %s (${ac(15)})`, (incident) => {
    const result = score(incident);
    expect(result.pass).toBe(true);
    expect(scoresOf(result)).toEqual([100, 100, 100, 100]);
  });

  it(`fail when weak (${ac(16)})`, () => {
    const result = score("sample-incident", undefined, "sample-incident-weak");
    expect(result.pass).toBe(false);
    expect(scoresOf(result)).toEqual([0, 11, 67, 13]);
  });

  it(`have the same score with the ID that was replaced (${ac(4)})`, () => {
    const old = score("sample-incident", (text) => {
      expect(text.split("T1685.002")).toHaveLength(2);
      return text.replace("T1685.002", "T1562.008");
    });
    expect(old).toEqual(score("sample-incident"));
  });

  it(`fail in Analytical Accuracy without the IDs (${ac(6)})`, () => {
    const result = score("sample-incident", (text) => text.replace(/T\d{4}(?:\.A?\d{3})?/g, ""));
    expect(result.pass).toBe(false);
    expect(result.dimensions.analyticalAccuracy).toMatchObject({ pass: false, score: 45 });
    // Nothing else changed.
    expect(scoresOf(result)).toEqual([100, 45, 100, 100]);
  });
});
