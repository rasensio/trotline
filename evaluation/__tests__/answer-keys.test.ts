/**
 * The answer keys: every technique has words that show its evidence, and these come from the evidence.
 *
 * Verifies: 20261227-neutral-scorer/AC-14, 20261227-neutral-scorer/AC-20
 */

import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { AnswerKey } from "../types.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-neutral-scorer/AC-${n}`).join(", ");
const textOf = (name: string) => readFileSync(`evaluation/answer-keys/${name}.json`, "utf-8");
const keyOf = (name: string) => JSON.parse(textOf(name)) as AnswerKey;

/** SHA-256 of `JSON.stringify(JSON.parse(file))` at efc2ed3, before the keys had evidence words. */
const BEFORE: Record<string, string> = {
  "sample-incident": "e61cf4c3e90b15a8356400e52f82f9d8db254c240ff3d1df24c2b3cf3e57d00b",
  "demo-incident": "00a9749a29a3bba5793688faa572fc693f3bdc38263bb1a4e387a40daac4d6b1",
  "northgate-incident": "df6869f1468f603bde90c34ce7d39330461abf842e8b2cd09a1d12fb6aa8a559",
};
const KEYS = readdirSync("evaluation/answer-keys").filter((file) => file.endsWith(".json")).map((file) => file.replace(/\.json$/, ""));

/** The words that rule a technique out, as in the scorer. */
const RULING_OUT = ["ruled out", "denied", "failed", "unsuccessful", "attempted", "not successful"];

describe("the evidence words of a key", () => {
  it(`are checked for every key (${ac(14)})`, () => {
    expect(KEYS).toEqual(expect.arrayContaining(Object.keys(BEFORE)));
  });

  it.each(KEYS)(`come from the evidence: %s (${ac(14)})`, (name) => {
    const { evidenceBundle, expected } = keyOf(name);
    const evidence = readdirSync(evidenceBundle)
      .filter((file) => /\.jsonl?$/.test(file))
      .map((file) => readFileSync(`${evidenceBundle}/${file}`, "utf-8").toLowerCase())
      .join("\n");
    expect(expected.ttc.length).toBeGreaterThan(0);
    for (const { technique, evidenceWords } of expected.ttc) {
      expect(evidenceWords.length, technique).toBeGreaterThan(0);
      expect(evidenceWords.some((word) => evidence.includes(word.toLowerCase())), technique).toBe(true);
    }
  });

  it.each(KEYS)(`are not the tactic, the ID or wording that rules out: %s (${ac(14)})`, (name) => {
    for (const { tactic, technique, evidenceWords } of keyOf(name).expected.ttc) {
      for (const word of evidenceWords.map((written) => written.toLowerCase())) {
        for (const other of [tactic, technique, ...RULING_OUT].map((written) => written.toLowerCase())) {
          expect(other.includes(word) || word.includes(other), `${technique}: ${word} and ${other}`).toBe(false);
        }
      }
    }
  });

  it.each(KEYS)(`are different for a technique that is there twice: %s (${ac(14)})`, (name) => {
    const { ttc } = keyOf(name).expected;
    for (const [i, first] of ttc.entries()) {
      for (const second of ttc.slice(i + 1).filter(({ technique }) => technique === first.technique)) {
        const words = first.evidenceWords.map((word) => word.toLowerCase());
        expect(second.evidenceWords.filter((word) => words.includes(word.toLowerCase())), first.technique).toEqual([]);
      }
    }
  });
});

it.each(Object.entries(BEFORE))(`only the evidence words are new in %s (${ac(20)})`, (name, before) => {
  const withoutWords = JSON.stringify(JSON.parse(textOf(name)), (field, value) => (field === "evidenceWords" ? undefined : value));
  expect(createHash("sha256").update(withoutWords).digest("hex")).toBe(before);
});
