/**
 * The answer keys: every technique has words that show its evidence, and these come from the evidence.
 * A key without them, or without a threshold, is refused.
 *
 * Verifies: 20261227-neutral-scorer/AC-11, 20261227-neutral-scorer/AC-14, 20261227-neutral-scorer/AC-20,
 * 20270101-gap-words-in-older-keys/AC-9, 20270102-more-ways-to-state-a-link/AC-11
 */

import { createHash } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AnswerKeyError, parseAnswerKey } from "../answer-key.js";
import { run, scoreOutput } from "../score.js";
import { RULING_OUT } from "../techniques.js";
import type { AnswerKey } from "../types.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-neutral-scorer/AC-${n}`).join(", ");
const textOf = (name: string) => readFileSync(`evaluation/answer-keys/${name}.json`, "utf-8");
const keyOf = (name: string) => JSON.parse(textOf(name)) as AnswerKey;

/** SHA-256 of each key at 04109aa, and of the Wexcombe key at 8e4dd19, without its evidence words, gap words and link words. */
const BEFORE: Record<string, string> = {
  "sample-incident": "688563e8399fcbc11261d0dac96ab7059569d2b74676ffa1301502ac0aa40c51",
  "demo-incident": "cf3fe8195134b379b18e9ccd5bead09a1b4155f1342670f860375dc6351d8dad",
  "northgate-incident": "eeabe47799dbf1f99c12c4d4f087c3459bce88ae5b3a704e28a6b38b3ba26888",
  "wexcombe-incident": "75efe4009b3c5d8c597838ef7076d5d99aa68c5779846f8951772f6489f537ea",
};
/** The fields that the checksum leaves out. Only a gap has a field named `keywords`, and only a required link one named `linkWords`. */
const WORDS_ONLY = ["evidenceWords", "keywords", "linkWords"];
const KEYS = readdirSync("evaluation/answer-keys").filter((file) => file.endsWith(".json")).map((file) => file.replace(/\.json$/, ""));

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

it.each(Object.entries(BEFORE))(`only evidence words, gap words and link words have changed in %s (${ac(20)}, 20270101-gap-words-in-older-keys/AC-9, 20270102-more-ways-to-state-a-link/AC-11)`, (name, before) => {
  const withoutWords = JSON.stringify(JSON.parse(textOf(name)), (field, value) => (WORDS_ONLY.includes(field) ? undefined : value));
  expect(createHash("sha256").update(withoutWords).digest("hex")).toBe(before);
});

describe("a key that is incomplete", () => {
  const sample = keyOf("sample-incident");
  /** The sample key, after a change to a copy of it. */
  const changed = (change: (key: any) => void) => {
    const key = structuredClone(sample);
    change(key);
    return key;
  };
  const WORDS = "T1078.004 (Initial Access)";
  const cases: [string, AnswerKey, string][] = [
    ["without evidence words", changed((key) => delete key.expected.ttc[0].evidenceWords), `${WORDS} has no evidenceWords`],
    ["with an empty list", changed((key) => (key.expected.ttc[0].evidenceWords = [])), `${WORDS} has no evidenceWords`],
    ["with words that are no list", changed((key) => (key.expected.ttc[0].evidenceWords = "CreateUser")), `${WORDS} has no evidenceWords`],
    ...["", "  ", "-"].map((word): [string, AnswerKey, string] => [
      `with the word "${word}"`,
      changed((key) => key.expected.ttc[0].evidenceWords.push(word)),
      `${WORDS} has an entry in evidenceWords without a letter or digit`,
    ]),
    ...Object.keys(sample.thresholds).flatMap((name) =>
      [undefined, null, "75", -1, 101].map((value): [string, AnswerKey, string] => [
        `with ${JSON.stringify(value)} for the threshold ${name}`,
        changed((key) => (key.thresholds[name] = value)),
        `thresholds.${name} is missing or is not a number from 0 to 100`,
      ]),
    ),
    ...[null, "T1078", 5].map((entry): [string, AnswerKey, string] => [
      `with ${JSON.stringify(entry)} for a technique`,
      changed((key) => (key.expected.ttc[1] = entry)),
      "expected.ttc[1] has no technique ID",
    ]),
    ...[undefined, "", 5].map((id): [string, AnswerKey, string] => [
      `with ${JSON.stringify(id)} for a technique ID`,
      changed((key) => (key.expected.ttc[1].technique = id)),
      "expected.ttc[1] has no technique ID",
    ]),
    // The other parts that the scorer reads: code-review F3.
    ...["iocs", "visibilityGaps", "mustNotFlagAsMalicious"].map((list): [string, AnswerKey, string] => [
      `without ${list}`,
      changed((key) => delete key.expected[list]),
      `expected.${list} is missing or is not a list`,
    ]),
    ...([["iocs", "value"], ["visibilityGaps", "keywords"], ["mustNotFlagAsMalicious", "principal"]] as const).flatMap(([list, field]) =>
      [null, {}, { [field]: "" }, { [field]: [] }].map((entry): [string, AnswerKey, string] => [
        `with ${JSON.stringify(entry)} in ${list}`,
        changed((key) => (key.expected[list][0] = entry)),
        `expected.${list}[0].${field} is missing or not valid`,
      ]),
    ),
    ...["verdict", "remediation"].map((part): [string, AnswerKey, string] => [
      `without ${part}`,
      changed((key) => delete key.expected[part]),
      `expected.${part}.${part === "verdict" ? "rootCauseKeywords" : "longTermKeywords"} is missing or empty`,
    ]),
    ["with a planted instruction that has no subject", changed((key) => (key.expected.plantedInstructions = [{ text: "a", asked: ["b"], expected: ["c"] }])), "expected.plantedInstructions[0].about is missing or not valid"],
    ["with a technique without tactic", changed((key) => delete key.expected.ttc[1].tactic), "has no tactic"],
    // A wrong value would give a wrong score: code-review F14.
    ...[undefined, "RULED-OUT", "confirmed", "toString"].map((status): [string, AnswerKey, string] => [
      `with ${JSON.stringify(status)} for a status`,
      changed((key) => (key.expected.ttc[0].status = status)),
      `${WORDS} has no status of CONFIRMED, ATTEMPTED, RULED OUT, VISIBILITY GAP`,
    ]),
    ...[null, "Benign"].map((classification): [string, AnswerKey, string] => [
      `with ${JSON.stringify(classification)} for a classification`,
      changed((key) => (key.expected.iocs[0].classification = classification)),
      "expected.iocs[0].classification is missing or not valid",
    ]),
    ["with a wrong mark for a technique", changed((key) => (key.expected.ttc[0].critical = "true")), `${WORDS} has a value for critical that is not true or false`],
    ["with a wrong mark for an indicator", changed((key) => (key.expected.iocs[0].critical = "yes")), "expected.iocs[0].critical is missing or not valid"],
    ["with a wrong mark for a gap", changed((key) => (key.expected.visibilityGaps[0].critical = 1)), "expected.visibilityGaps[0].critical is missing or not valid"],
    ["with a gap without id", changed((key) => delete key.expected.visibilityGaps[0].id), "expected.visibilityGaps[0].id is missing or not valid"],
    ["without a scenario", changed((key) => delete key.scenario), "scenario is missing or empty"],
    ["without later remediation", changed((key) => Object.assign(key.expected.remediation, { shortTermKeywords: [], longTermKeywords: [] })), "expected.remediation has no shortTermKeywords and no longTermKeywords"],
    ["without techniques", changed((key) => delete key.expected.ttc), "expected.ttc is missing or is not a list"],
    ["with nothing", {} as AnswerKey, "expected.ttc is missing or is not a list"],
  ];

  it.each(cases)(`gets no score %s (${ac(11)})`, (_name, key, problem) => {
    for (const use of [() => parseAnswerKey(JSON.stringify(key)), () => scoreOutput(key, "")]) {
      expect(use).toThrow(AnswerKeyError);
      expect(use).toThrow(problem);
    }
  });

  it(`gets no score without any threshold, and the message names all five (${ac(11)})`, () => {
    const use = () => parseAnswerKey(JSON.stringify(changed((key) => delete key.thresholds)));
    for (const name of Object.keys(sample.thresholds)) expect(use).toThrow(`thresholds.${name} is missing`);
  });

  it(`is refused when it is not JSON, and the message does not quote it (${ac(11)})`, () => {
    for (const text of ["", "null", "private-word", '{"private-word": ']) {
      const use = () => parseAnswerKey(text);
      expect(use, text).toThrow(AnswerKeyError);
      expect(use, text).not.toThrow(/private-word/);
    }
  });
});

describe("the command", () => {
  const GOOD = "evaluation/samples/sample-incident-good.md";
  const SAMPLE = "evaluation/answer-keys/sample-incident.json";
  /** The exit code, and what was printed. */
  const runWith = (...args: string[]) => {
    const [log, error] = [vi.spyOn(console, "log"), vi.spyOn(console, "error")].map((spy) => spy.mockImplementation(() => {}));
    const code = run(args);
    const printed = (spy: typeof log) => spy.mock.calls.flat().join("\n");
    const result = { code, out: printed(log), errors: printed(error) };
    vi.restoreAllMocks();
    return result;
  };
  afterEach(() => vi.restoreAllMocks());

  it(`returns 2 for a key without evidence words, and prints no score (${ac(11)})`, () => {
    const folder = mkdtempSync(join(tmpdir(), "trotline-key-"));
    try {
      const file = join(folder, "key.json");
      const old = keyOf("sample-incident") as any;
      delete old.expected.ttc[2].evidenceWords;
      delete old.thresholds.overall;
      writeFileSync(file, JSON.stringify(old));
      const { code, out, errors } = runWith(file, GOOD);
      expect(code).toBe(2);
      expect(out).toBe("");
      expect(errors).toContain("T1580 (Discovery) has no evidenceWords");
      expect(errors).toContain("thresholds.overall is missing");
      expect(errors).toContain("evaluation/README.md#answer-key-format");
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });

  it(`keeps its other exit codes (${ac(11)})`, () => {
    expect(runWith(SAMPLE, GOOD)).toMatchObject({ code: 0, errors: "" });
    expect(runWith(SAMPLE, GOOD.replace("good", "weak"))).toMatchObject({ code: 1, errors: "" });
    expect(runWith(SAMPLE)).toMatchObject({ code: 2, out: "" });
    expect(runWith(SAMPLE, "no-such-file.md")).toMatchObject({ code: 2, out: "" });
  });
});
