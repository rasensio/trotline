/** Checks an answer key before it is used, so that an incomplete key gives an error and not a wrong score. */

import type { AnswerKey } from "./types.js";

/** A key that cannot be used. The message names each problem, one per line. */
export class AnswerKeyError extends Error {}

const THRESHOLDS = ["informationCoverage", "analyticalAccuracy", "communicationCompliance", "investigationDepth", "overall"] as const;

const isWord = (word: unknown) => typeof word === "string" && /[\p{L}\p{N}]/u.test(word);
const isMark = (value: unknown) => typeof value === "number" && value >= 0 && value <= 100;

/** Throws an AnswerKeyError when a technique lacks evidence words, or a threshold is missing. */
export function checkAnswerKey(key: AnswerKey): void {
  // A key comes from a file, so any part of it can be missing.
  const techniques: unknown = key?.expected?.ttc;
  if (!Array.isArray(techniques)) throw new AnswerKeyError("expected.ttc is missing or is not a list");
  const problems: string[] = [];
  for (const [i, entry] of techniques.entries()) {
    const { technique, tactic, evidenceWords } = entry ?? {};
    if (typeof technique !== "string" || !isWord(technique)) {
      problems.push(`expected.ttc[${i}] has no technique ID`);
      continue;
    }
    const name = `${technique} (${tactic})`;
    if (!Array.isArray(evidenceWords) || evidenceWords.length === 0) problems.push(`${name} has no evidenceWords`);
    else if (!evidenceWords.every(isWord)) problems.push(`${name} has an entry in evidenceWords without a letter or digit`);
  }
  for (const name of THRESHOLDS) {
    if (!isMark(key.thresholds?.[name])) problems.push(`thresholds.${name} is missing or is not a number from 0 to 100`);
  }
  if (problems.length > 0) throw new AnswerKeyError(problems.join("\n"));
}

/** The key in this JSON text, checked. */
export function parseAnswerKey(json: string): AnswerKey {
  let key: AnswerKey;
  try {
    key = JSON.parse(json);
  } catch {
    // The message of JSON.parse quotes the file.
    throw new AnswerKeyError("it is not valid JSON");
  }
  checkAnswerKey(key);
  return key;
}
