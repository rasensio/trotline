/**
 * Decides whether a report says that two names are one person, as an answer key can require.
 * See "A key that requires a link" in README.md.
 *
 * The names and the words that state a link come from the key. The words here only tell that a
 * statement is denied or doubted, or is about another person. A report is untrusted, so each text is
 * read a fixed number of times.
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
  "presumably", "apparently", "supposedly", "allegedly", "it seems", "seems that", "wrong (?:that|to)", "(?:we|i) (?:suspect(?:ed)?|assumed?|guess(?:ed)?)",
  "(?:suspected|assumed|presumed|believed|thought) to be", "looks? like",
  // Alone, these can be about something else, such as a rejected push or a suspected attacker.
  "(?:rul(?:e|es|ed|ing) out|reject(?:s|ed)?|dismiss(?:es|ed)?|suspect(?:s|ed)?|assum(?:e|es|ed|ing)) (?:that|the (?:idea|claim|theory|hypothesis|assumption))",
  "unlikely", "seem to", "seems to", "appear to", "appears to", "unclear", "unknown", "unproven", "unconfirmed", "unverified", "uncertain", "doubt", "doubtful",
];
/** Whole words, and not a part of a name such as "may.jones" or "no-reply". */
const DENIED = new RegExp(String.raw`(?<![\p{L}\p{N}_][.@-]?)(?:${DENIALS.join("|")}|\p{L}{1,7}n['’]t)(?![.@-]?[\p{L}\p{N}_])`, "iu");
/** These hold a word of the list, and deny nothing. */
const NO_DENIAL = /\b(?:(?:no|without(?: a| any)?|beyond(?: a| any)?(?: reasonable)?) doubt|not only)\b/gi;

/** What denies or doubts a link right after the words that state it, also in the next table cell. */
const PROVEN = "(?:proven|proved|confirmed|shown|established|verified|demonstrated|supported|certain|clear|known|true|possible|the case)";
/** "It is not known how the password leaked" says nothing about the link. */
const NO_QUESTION = String.raw`(?!\s(?:how|why|who|whose|what|when|where|which)\b)`;
const DENIED_AFTER = new RegExp(
  String.raw`^["')\]]{0,3}\s?(?:[|,:;(–—-]\s?){0,3}(?:(?:but|however|although|though|yet|this|that|it|which|the link|is|are|was|were|has|have|had|been|remains?|still|only),?\s){0,5}` +
    String.raw`(?:(?:not|cannot|could not|can not|\p{L}{1,7}n['’]t)\s(?:(?:yet|be|been|fully)\s){0,3}${PROVEN}\b${NO_QUESTION}` +
    String.raw`|(?:unclear|unknown|unproven|unconfirmed|unverified|uncertain|unlikely|doubtful|questionable|false|incorrect|possible|possibly|an? (?:guess|assumption|hypothesis))\b${NO_QUESTION}` +
    String.raw`|disproved\b|disproven\b|refuted\b|(?:ruled out|rejected|wrong|likely|probable|probably|suspected|assumed|presumed|tentative|to be confirmed)(?=\s?(?:[|.,;:!)]|$))` +
    String.raw`|or (?:not|different|separate|two)\b|no\s?(?:[|.,;:!)]|$))`,
  "iu",
);
/** Longer than anything that DENIED_AFTER can find. */
const MOST_AFTER = 160;

/** Somebody who is named only by their relation to another person. */
const RELATION = "(?:(?:colleague|co-?worker|team ?mate|manager|supervisor|assistant|successor|predecessor)s?|boss(?:es)?|deput(?:y|ies))";
/** Not "an account", because "the same person used an account other than mira.voss" can state the link. */
const SOMEBODY_ELSE = "(?:(?:someone|somebody|anyone|anybody)(?: else)?|(?:an?|another|different) (?:person|user|employee|identity)) (?:other than|than|besides)";
/** Before a name, as in "the user mira.voss" and "the Quillbase user mira.voss". */
const ROLE = String.raw`(?:the )?(?:[\p{L}\p{N}_-]{1,30} )?(?:(?:user|admin|administrator|person|employee|identity|account|principal|session) )?`;

/** With one of these after them, the words are a part of another phrase: "same user agent", "X is Y's colleague". */
const OTHER_PHRASE = new RegExp(
  String.raw`^(?: (?:agents?|names?|ids?|numbers?|providers?|types?|groups?|roles?|pools?|cent(?:er|re)s?)\b|['’]s (?:[\p{L}-]{1,20} )?${RELATION}\b)`,
  "iu",
);
/** "More than one person" is not one person. */
const MORE_THAN = /\bmore than $/i;

/** The end of a sentence, a semicolon or a table cell. */
const SENTENCE_END = /(?<=[.!?]["')\]]{0,3})(?<!\b(?:e\.g|i\.e|vs|cf)\.) |[;|]/gi;
/**
 * A word that only interrupts a clause, as in "may, however, be", "cannot, though, confirm" and "unable, however, to show".
 * After "not known, however, ..." a new clause begins: there the word stays, and CLAUSE_END finds it.
 */
const ASIDE =
  /(?<=(?:(?<![\p{L}\p{N}_][.@-]?)(?:not|never|cannot|nor|neither|may|might|could|maybe|perhaps|possibly|potentially|probably|likely|unlikely|presumably|apparently|supposedly|allegedly)|n['’]t)),? (?:however|although|though)\b,?|, (?:however|although|though),(?= (?:that|to)\b)/giu;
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

/** Finds somebody who is named only by their relation to one of these names, as in "a colleague of mira.voss". */
function otherPerson(names: string[]): RegExp {
  const name = anyWord(names).source;
  return new RegExp(
    String.raw`(?<![\p{L}\p{N}_]-?)(?:${RELATION} of|${SOMEBODY_ELSE}) ${ROLE}${name}|${name}['’]s (?:[\p{L}-]{1,20} )?${RELATION}(?![\p{L}\p{N}_])`,
    "giu",
  );
}

/** Of the same length, so that each place stays right. */
const blank = (words: string) => " ".repeat(words.length);

/** Whether a passage has words that state a link, in a clause that does not deny or doubt it and is not about another person. */
function isStated(passage: string, linkWords: RegExp, names: RegExp[], other: RegExp): boolean {
  return partsOf(passage, SENTENCE_END)
    .filter(({ part }) => !QUESTION.test(part))
    .flatMap(({ part, start }) => partsOf(part, CLAUSE_END, start))
    .some(({ part, start }) => {
      const whole = part.replace(NO_DENIAL, blank);
      const clause = whole.replace(other, blank);
      if (names.some((name) => name.test(whole) && !name.test(clause))) return false;
      // In the whole clause, because "a different person than" also denies.
      const denied = whole.search(DENIED);
      return [...clause.matchAll(linkWords)].some(({ 0: words, index }) => {
        const place = start + index;
        const after = passage.slice(place + words.length, place + words.length + MOST_AFTER);
        if (OTHER_PHRASE.test(after) || MORE_THAN.test(passage.slice(Math.max(0, place - 12), place))) return false;
        return (denied < 0 || index <= denied) && !DENIED_AFTER.test(after);
      });
    });
}

/** The required links that no passage of the report states. */
export function missingLinks(report: string, required: RequiredLink[] = []): MissingLink[] {
  if (required.length === 0) return [];
  const passages = passageTextsOf(report).map((passage) => passage.replace(ASIDE, ""));
  return required
    .filter(({ names, linkWords }) => {
      const each = names.map((name) => anyWord([name]));
      const other = otherPerson(names);
      const words = anyWord(linkWords, "giu");
      return !passages.some((passage) => each.every((name) => name.test(passage)) && isStated(passage, words, each, other));
    })
    .map(({ id, names }) => ({ id, names }));
}
