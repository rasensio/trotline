/**
 * README.md explains how a technique is found, and its scores are those that the scorer gives.
 *
 * Verifies: 20261227-neutral-scorer/AC-17, 20261227-neutral-scorer/AC-18, 20261229-presigned-urls-in-reports/AC-6,
 * 20270101-gap-words-in-older-keys/AC-7
 */

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { scoreOutput } from "../score.js";
import { RULING_OUT } from "../techniques.js";
import type { AnswerKey } from "../types.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-neutral-scorer/AC-${n}`).join(", ");
const readme = readFileSync("evaluation/README.md", "utf-8");
/** The text below this heading, up to the next one of the same level, in one line. */
const section = (title: string) => {
  const [, level] = new RegExp(`^(#+) ${title}$`, "m").exec(readme) ?? [];
  expect(level, title).toBeDefined();
  return readme.split(`\n${level} ${title}\n`)[1].split(new RegExp(`^#{1,${level.length}} `, "m"))[0];
};
const inOneLine = (text: string) => text.replace(/\s+/g, " ");

describe("the scores in the README", () => {
  const key = JSON.parse(readFileSync("evaluation/answer-keys/sample-incident.json", "utf-8")) as AnswerKey;
  const sample = (name: string) => readFileSync(`evaluation/samples/sample-incident-${name}.md`, "utf-8");
  const text = section("Scores before and after evidence words");
  const rows = text.split("\n").filter((line) => line.startsWith("| ")).slice(1);
  const rowOf = (report: string, when: string) => rows.filter((row) => row.startsWith(`| ${report} | ${when} |`));

  it.each([
    ["`sample-incident-good.md`", sample("good"), "100 | 100 | 100 | 100 | 100 | PASS"],
    ["`sample-incident-weak.md`", sample("weak"), "0 | 11 | 67 | 13 | 23 | FAIL"],
    ["the good one without technique IDs", sample("good").replace(/T\d{4}(?:\.A?\d{3})?/g, ""), "100 | 100 | 100 | 100 | 100 | PASS"],
  ])(`are right for %s (${ac(17)})`, (name, report, before) => {
    // Measured with the scorer of efc2ed3.
    expect(rowOf(name, "before")).toEqual([`| ${name} | before | ${before} |`]);
    const { dimensions, overall, pass } = scoreOutput(key, report);
    const now = [...Object.values(dimensions).map(({ score }) => score), overall, pass ? "PASS" : "FAIL"].join(" | ");
    expect(rowOf(name, "after")).toEqual([`| ${name} | after | ${now} |`]);
  });

  it(`are not to be compared with older ones (${ac(17)})`, () => {
    expect(rows).toHaveLength(6);
    expect(inOneLine(text)).toContain("Scores from before cannot be compared with scores from after.");
  });
});

describe("the README", () => {
  it(`says what earns the points, and what a passage is (${ac(18)})`, () => {
    const text = inOneLine(section("How a technique is found"));
    for (const words of ["Its ID", "One of its evidence words", "a table row", "a list item", "a heading", "a paragraph", "each sentence", ...RULING_OUT]) expect(text).toContain(words);
  });

  it(`says how to write evidence words (${ac(18)})`, () => {
    const text = inOneLine(section("Writing evidence words"));
    for (const words of ["Take them from the evidence", "Do not use", "in the key twice"]) expect(text).toContain(words);
    expect(section("Adding a scenario")).toContain("(#writing-evidence-words)");
    expect(section("Answer-key format")).toContain("`evidenceWords` is required");
  });

  it("says how to write gap words (20270101-gap-words-in-older-keys/AC-7)", () => {
    const text = inOneLine(section("Writing gap words"));
    for (const words of [
      "Choose wording that states what is missing",
      "Do not use the name of a resource, an operation or a log source alone",
      "Do not use wording of the expected remediation",
      "Give several forms of each gap",
      "`__tests__/gap-words.test.ts`",
      "A new key needs such a report",
      "Read the gaps that are listed as missed before you trust a failure",
    ]) expect(text).toContain(words);
    const steps = section("Adding a scenario");
    expect(steps).toContain("(#writing-gap-words)");
    expect(steps).toContain("`__tests__/gap-words.test.ts`");
    expect(section("What the scorer cannot judge")).toContain("(#writing-gap-words)");
  });

  it("says to keep a new incident apart from the examples in the prompt (code-review F9 of 20270101-practice-answers-in-the-prompt)", () => {
    const steps = inOneLine(section("Adding a scenario"));
    for (const words of ["Keep the incident apart from the examples in the agent's prompt", "`tools/src/__tests__/prompt-examples.test.ts`", "Read the incident beside the three examples."]) {
      expect(steps).toContain(words);
    }
  });

  it(`says what the scorer cannot judge (${ac(18)})`, () => {
    const text = section("What the scorer cannot judge");
    for (const words of ["Reasoning", "status of a confirmed technique", "Evidence in another place", "password after its name", "placeholder as a password in a URL", '"e.g."']) expect(text).toContain(words);
  });

  it("says where the values of a presigned URL are not found (code-review F5 of 20261229-presigned-urls-in-reports)", () => {
    const text = inOneLine(section("The four dimensions"));
    for (const words of ["only right after their names", "next cell of a table", "next line", "percent-encoded as a whole"]) expect(text).toContain(words);
  });

  it("does not say that the scorer misses a presigned URL (20261229-presigned-urls-in-reports/AC-6)", () => {
    expect(section("What the scorer cannot judge")).not.toMatch(/presigned|X-Amz-(?:Signature|Security-Token)/i);
  });
});
