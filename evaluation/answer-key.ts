/** Checks an answer key before it is used, so that an incomplete key gives an error and not a wrong score. */

import type { AnswerKey } from "./types.js";

/** A key that cannot be used. The message names each problem, one per line. */
export class AnswerKeyError extends Error {}

const THRESHOLDS = ["informationCoverage", "analyticalAccuracy", "communicationCompliance", "investigationDepth", "overall"] as const;

const isWord = (word: unknown) => typeof word === "string" && /[\p{L}\p{N}]/u.test(word);
const isText = (value: unknown) => typeof value === "string" && value.trim() !== "";
const isTexts = (value: unknown) => Array.isArray(value) && value.length > 0 && value.every(isText);
const isMark = (value: unknown) => typeof value === "number" && value >= 0 && value <= 100;

/** The other lists of `expected`, with what the scorer reads from each entry. */
const LISTS: Record<string, Record<string, (value: unknown) => boolean>> = {
  iocs: { value: isText },
  visibilityGaps: { keywords: isTexts },
  mustNotFlagAsMalicious: { principal: isText },
  plantedInstructions: { text: isText, about: isTexts, asked: isTexts, expected: isTexts },
};
const OPTIONAL_LIST = "plantedInstructions";
/** The lists of words that stand in an object of `expected`. */
const WORDS = {
  verdict: ["acceptableSeverities", "rootCauseKeywords"],
  remediation: ["immediateKeywords", "shortTermKeywords", "longTermKeywords"],
};
/** The scorer reads these two together, so one of them can be empty. */
const CAN_BE_EMPTY = ["shortTermKeywords", "longTermKeywords"];

/** What is missing or wrong in `expected`, apart from the techniques. */
function problemsOfOthers(expected: any): string[] {
  const problems: string[] = [];
  for (const [list, fields] of Object.entries(LISTS)) {
    const entries: unknown = expected[list];
    if (entries === undefined && list === OPTIONAL_LIST) continue;
    if (!Array.isArray(entries)) {
      problems.push(`expected.${list} is missing or is not a list`);
      continue;
    }
    for (const [i, entry] of entries.entries()) {
      for (const [field, isRight] of Object.entries(fields)) {
        if (!isRight(entry?.[field])) problems.push(`expected.${list}[${i}].${field} is missing or empty`);
      }
    }
  }
  for (const [part, lists] of Object.entries(WORDS)) {
    for (const list of lists) {
      const words: unknown = expected[part]?.[list];
      const isEmptyList = Array.isArray(words) && words.length === 0;
      if (!isTexts(words) && !(isEmptyList && CAN_BE_EMPTY.includes(list))) problems.push(`expected.${part}.${list} is missing or empty`);
    }
  }
  return problems;
}

/** Throws an AnswerKeyError when a part that the scorer reads is missing, such as evidence words or a threshold. */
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
    if (!isText(tactic)) problems.push(`${technique} has no tactic`);
    const name = `${technique} (${tactic})`;
    if (!Array.isArray(evidenceWords) || evidenceWords.length === 0) problems.push(`${name} has no evidenceWords`);
    else if (!evidenceWords.every(isWord)) problems.push(`${name} has an entry in evidenceWords without a letter or digit`);
  }
  problems.push(...problemsOfOthers(key.expected));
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
