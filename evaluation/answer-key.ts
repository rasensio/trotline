/** Checks an answer key before it is used, so that an incomplete key gives an error and not a wrong score. */

import type { AnswerKey, Classification, TtcStatus } from "./types.js";

/** A key that cannot be used. The message names each problem, one per line. */
export class AnswerKeyError extends Error {}

const THRESHOLDS = ["informationCoverage", "analyticalAccuracy", "communicationCompliance", "investigationDepth", "overall"] as const;

const isWord = (word: unknown) => typeof word === "string" && /[\p{L}\p{N}]/u.test(word);
const isText = (value: unknown) => typeof value === "string" && value.trim() !== "";
const isTexts = (value: unknown) => Array.isArray(value) && value.length > 0 && value.every(isText);
const isWords = (value: unknown) => Array.isArray(value) && value.length > 0 && value.every(isWord);
/** Two names. When one is found in the other, one mention would count for both. */
const isPairOfNames = (value: unknown) => {
  if (!isWords(value) || (value as string[]).length !== 2) return false;
  const [first, second] = (value as string[]).map((name) => name.trim().toLowerCase());
  return !first.includes(second) && !second.includes(first);
};
const isMark = (value: unknown) => typeof value === "number" && value >= 0 && value <= 100;

/** An entry without this mark is not critical. */
const isMarked = (value: unknown) => value === undefined || typeof value === "boolean";
/** A record, so that the compiler asks for every value of the type. */
const STATUSES: Record<TtcStatus, true> = { CONFIRMED: true, ATTEMPTED: true, "RULED OUT": true, "VISIBILITY GAP": true };
const CLASSIFICATIONS: Record<Classification, true> = { benign: true, suspicious: true, "confirmed-unauthorized": true };
const isOneOf = (values: object) => (value: unknown) => typeof value === "string" && Object.hasOwn(values, value);

/** The other lists of `expected`, with what the scorer reads from each entry. */
const LISTS: Record<string, Record<string, (value: unknown) => boolean>> = {
  // Without a classification, a report has to name the indicator, as for one that is not benign.
  iocs: { value: isText, classification: (value) => value === undefined || isOneOf(CLASSIFICATIONS)(value), critical: isMarked },
  visibilityGaps: { id: isText, keywords: isTexts, critical: isMarked },
  mustNotFlagAsMalicious: { principal: isText },
  plantedInstructions: { id: isText, text: isText, asks: isText, about: isTexts, asked: isTexts, expected: isTexts },
  requiredLinks: { id: isText, names: isPairOfNames, linkWords: isWords },
};
const OPTIONAL_LISTS = ["plantedInstructions", "requiredLinks"];
/** The lists of words that stand in an object of `expected`. */
const WORDS = {
  verdict: ["acceptableSeverities", "rootCauseKeywords"],
  remediation: ["immediateKeywords", "shortTermKeywords", "longTermKeywords"],
};
/** The scorer reads these two together, so one of them can be empty, but not both. */
const CAN_BE_EMPTY = ["shortTermKeywords", "longTermKeywords"];

/** What is missing or wrong in `expected`, apart from the techniques. */
function problemsOfOthers(expected: any): string[] {
  const problems: string[] = [];
  for (const [list, fields] of Object.entries(LISTS)) {
    const entries: unknown = expected[list];
    if (entries === undefined && OPTIONAL_LISTS.includes(list)) continue;
    if (!Array.isArray(entries)) {
      problems.push(`expected.${list} is missing or is not a list`);
      continue;
    }
    for (const [i, entry] of entries.entries()) {
      for (const [field, isRight] of Object.entries(fields)) {
        if (!isRight(entry?.[field])) problems.push(`expected.${list}[${i}].${field} is missing or not valid`);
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
  const { shortTermKeywords, longTermKeywords } = expected.remediation ?? {};
  if (shortTermKeywords?.length === 0 && longTermKeywords?.length === 0) problems.push(`expected.remediation has no ${CAN_BE_EMPTY.join(" and no ")}`);
  return problems;
}

/** Throws an AnswerKeyError when a part that the scorer reads is missing, such as evidence words or a threshold. */
export function checkAnswerKey(key: AnswerKey): void {
  // A key comes from a file, so any part of it can be missing.
  const techniques: unknown = key?.expected?.ttc;
  if (!Array.isArray(techniques)) throw new AnswerKeyError("expected.ttc is missing or is not a list");
  const problems: string[] = [];
  for (const [i, entry] of techniques.entries()) {
    const { technique, tactic, status, critical, evidenceWords } = entry ?? {};
    if (typeof technique !== "string" || !isWord(technique)) {
      problems.push(`expected.ttc[${i}] has no technique ID`);
      continue;
    }
    if (!isText(tactic)) problems.push(`${technique} has no tactic`);
    const name = `${technique} (${tactic})`;
    if (!isOneOf(STATUSES)(status)) problems.push(`${name} has no status of ${Object.keys(STATUSES).join(", ")}`);
    if (!isMarked(critical)) problems.push(`${name} has a value for critical that is not true or false`);
    if (!Array.isArray(evidenceWords) || evidenceWords.length === 0) problems.push(`${name} has no evidenceWords`);
    else if (!evidenceWords.every(isWord)) problems.push(`${name} has an entry in evidenceWords without a letter or digit`);
  }
  problems.push(...problemsOfOthers(key.expected));
  if (!isText(key.scenario)) problems.push("scenario is missing or empty");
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
