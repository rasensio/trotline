/**
 * Decides whether a report earns the points of an expected technique: one passage has to name it by ID
 * and hold one of its evidence words. For a ruled-out technique it also has to say so.
 */

import { currentId } from "../catalog/lookup.js";
import { escaped, plain } from "./obeyed.js";
import type { Passage } from "./passages.js";
import type { ExpectedTtc } from "./types.js";

/** Wording that rules a technique out, in small letters. */
export const RULING_OUT = ["ruled out", "denied", "failed", "unsuccessful", "attempted", "not successful"];

/**
 * Finds one of these as a whole word, in any letter case. A name such as "ops-sync" is not found in the
 * longer name "ops-sync-2". The text of a passage has no line breaks.
 */
export function anyWord(words: string[], flags = "iu"): RegExp {
  const patterns = words.map((word) => escaped(plain(word).trim().replace(/\s+/g, " ")));
  return new RegExp(String.raw`(?<![\p{L}\p{N}_]-?)(?:${patterns.join("|")})(?!-?[\p{L}\p{N}_])`, flags);
}

/** Whether one passage earns the points of this technique. */
export function earnsPoints(passages: Passage[], expected: ExpectedTtc): boolean {
  const wanted = currentId(expected.technique);
  const evidence = anyWord(expected.evidenceWords);
  return passages.some(({ text, techniques }) => {
    // A sub-technique is a more exact answer. A parent is a less exact one, and does not count.
    if (!techniques.some((id) => id === wanted || id.startsWith(`${wanted}.`)) || !evidence.test(text)) return false;
    return expected.status !== "RULED OUT" || RULING_OUT.some((wording) => text.toLowerCase().includes(wording));
  });
}
