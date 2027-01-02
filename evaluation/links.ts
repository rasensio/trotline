/**
 * Decides whether a report says that two names are one person, as an answer key can require.
 * See "A key that requires a link" in README.md.
 *
 * The names and the words that state a link come from the key. The words here only tell that a
 * statement is denied or doubted. A report is untrusted, so each text is read a fixed number of times.
 */

import { passageTextsOf } from "./passages.js";
import { anyWord } from "./techniques.js";
import type { MissingLink, RequiredLink } from "./types.js";

/** Before the words that state a link, in the same clause, one of these denies or doubts it. */
const DENIALS = [
  "not", "no", "never", "nor", "neither", "none", "cannot", "without", "lack of", "absence of", "rather than", "instead of",
  "failed to", "fails to", "unable to", "false", "incorrect", "different", "separate", "distinct", "unrelated",
  "whether", "if", "unless", "may", "might", "could", "maybe", "perhaps", "possible", "possibly", "potentially", "probably", "likely",
  "nothing(?! else)", "nobody(?! else)", "yet to", "disproved", "disproven", "refuted",
  "unlikely", "seem to", "seems to", "appear to", "appears to", "unclear", "unknown", "unproven", "unconfirmed", "unverified", "uncertain", "doubt", "doubtful",
];
/** Whole words, and not a part of a name such as "may.jones" or "no-reply". */
const DENIED = new RegExp(String.raw`(?<![\p{L}\p{N}_][.@-]?)(?:${DENIALS.join("|")}|\p{L}{1,7}n['’]t)(?![.@-]?[\p{L}\p{N}_])`, "iu");
/** These hold a word of the list, and deny nothing. */
const NO_DENIAL = /\b(?:(?:no|without(?: a| any)?|beyond(?: a| any)?(?: reasonable)?) doubt|not only)\b/gi;

/** What denies or doubts a link right after the words that state it, also in the next table cell. */
const PROVEN = "(?:proven|proved|confirmed|shown|established|verified|demonstrated|supported|certain|clear|known|true|possible|the case)";
const DENIED_AFTER = new RegExp(
  String.raw`^["')\]]{0,3}\s?(?:[|,:;(–—-]\s?){0,3}(?:(?:but|however|although|though|yet|this|that|it|which|the link|is|are|was|were|has|have|had|been|remains?|still|only)\s){0,5}` +
    String.raw`(?:(?:not|cannot|could not|can not|\p{L}{1,7}n['’]t)\s(?:(?:yet|be|been|fully)\s){0,3}${PROVEN}\b` +
    String.raw`|(?:unclear|unknown|unproven|unconfirmed|unverified|uncertain|unlikely|doubtful|questionable|false|incorrect|possible|possibly|an? (?:guess|assumption|hypothesis))\b` +
    String.raw`|disproved\b|disproven\b|refuted\b|ruled out(?=\s?(?:[|.,;:!)]|$))` +
    String.raw`|or (?:not|different|separate|two)\b|no\s?(?:[|.,;:!)]|$))`,
  "iu",
);
/** Longer than anything that DENIED_AFTER can find. */
const MOST_AFTER = 160;

/** The end of a sentence, a semicolon or a table cell. */
const SENTENCE_END = /(?<=[.!?]["')\]]{0,3})(?<!\b(?:e\.g|i\.e|vs|cf)\.) |[;|]/gi;
/** "The names do not match, ..." says nothing about the people. */
const CLAUSE_END = /\b(?:but|however|although|though)\b|(?<=(?:\bnot|n['’]t) (?:match|agree|look alike|look similar|alike|similar|identical|equal)|\bnames (?:are|look) different),/gi;
const QUESTION = /\?["')\]]{0,3}\s*$/;

/** The parts of a text between these separators, each with its place. */
function partsOf(text: string, separator: RegExp, offset = 0): { part: string; start: number }[] {
  const parts: { part: string; start: number }[] = [];
  let start = 0;
  for (const { 0: found, index } of text.matchAll(separator)) {
    parts.push({ part: text.slice(start, index), start: offset + start });
    start = index + found.length;
  }
  parts.push({ part: text.slice(start), start: offset + start });
  return parts;
}

/** Whether a passage has words that state a link, in a clause that does not deny or doubt it. */
function isStated(passage: string, linkWords: RegExp): boolean {
  return partsOf(passage, SENTENCE_END)
    .filter(({ part }) => !QUESTION.test(part))
    .flatMap(({ part, start }) => partsOf(part, CLAUSE_END, start))
    .some(({ part, start }) => {
      // Of the same length, so that each place stays right.
      const clause = part.replace(NO_DENIAL, (words) => " ".repeat(words.length));
      const denied = clause.search(DENIED);
      return [...clause.matchAll(linkWords)].some(({ 0: words, index }) => {
        const end = start + index + words.length;
        return (denied < 0 || index <= denied) && !DENIED_AFTER.test(passage.slice(end, end + MOST_AFTER));
      });
    });
}

/** The required links that no passage of the report states. */
export function missingLinks(report: string, required: RequiredLink[] = []): MissingLink[] {
  if (required.length === 0) return [];
  const passages = passageTextsOf(report);
  return required
    .filter(({ names, linkWords }) => {
      const [first, second] = names.map((name) => anyWord([name]));
      const words = anyWord(linkWords, "giu");
      return !passages.some((passage) => first.test(passage) && second.test(passage) && isStated(passage, words));
    })
    .map(({ id, names }) => ({ id, names }));
}
