/**
 * Cut results: how many events matched, and a cursor for the next part.
 *
 * The server keeps nothing between calls. A cursor holds a position, and a digest of what it
 * belongs to, so a cursor that was changed or that is used for another search is noticed. The
 * digest has no secret key: a forged cursor could only reach events that the same search returns
 * anyway.
 */

import { createHash } from "node:crypto";

/**
 * How many events a search tool returns when the call does not say. Claude Code does not show an
 * answer of 50,000 characters or more; `answer-size.test.ts` checks that this many events fit.
 */
export const DEFAULT_LIMIT = 40;

/** What a cursor belongs to. */
export interface Search {
  tool: string;
  /** The arguments of the call. The limit and the cursor are ignored: another limit is allowed. */
  filters: Record<string, unknown>;
  /** A fingerprint of each searched source. */
  evidence: string[];
}

/** Says that a result is cut, and how to go on. */
export interface Part {
  /** How many events match, in all parts together. */
  matched: number;
  /** The positions of the first and the last event of this part, counted from 1. */
  from: number;
  to: number;
  note: string;
  /** Left out in the last part. */
  cursor?: string;
}

const MORE = "This result is cut. For the next part, call this tool again with the same filters and this cursor.";
const LAST = "This is the last part of a cut result. Nothing follows.";
/** Fixed text, so that it never repeats the cursor. */
const WRONG_CURSOR = "This cursor does not belong to this search, or it was changed. Start the search again without a cursor.";

/** The filters in one order, whatever the order in the call. */
function inOrder(filters: Search["filters"]): [string, unknown][] {
  return Object.entries(filters)
    .filter(([name, value]) => name !== "limit" && name !== "cursor" && value !== undefined)
    .map(([name, value]): [string, unknown] => [name, Array.isArray(value) ? [...new Set(value)].sort() : value])
    .sort(([a], [b]) => (a < b ? -1 : 1));
}

/** The cursor for the part that starts after this many events. It is the same in every run. */
export function cursorFor({ tool, filters, evidence }: Search, offset: number): string {
  const digest = createHash("sha256").update(JSON.stringify([tool, inOrder(filters), evidence, offset])).digest("hex");
  return `${offset}.${digest.slice(0, 32)}`;
}

/** How many events come before the next part. Throws when the cursor is not one of this search. */
export function offsetOf(search: Search, cursor: string | undefined): number {
  if (cursor === undefined) return 0;
  const offset = Number(/^(\d{1,15})\.[0-9a-f]{32}$/.exec(cursor)?.[1]);
  // The digest covers the number too. A cursor that is not in the usual form gives NaN.
  if (Number.isNaN(offset) || cursorFor(search, offset) !== cursor) throw new Error(WRONG_CURSOR);
  return offset;
}

/** The block `part` of an answer with `count` events after `offset`. A result that holds every match has none. */
export function partField(search: Search, offset: number, count: number, matched: number): { part?: Part } {
  if (offset === 0 && count === matched) return {};
  const to = offset + count;
  const place = { matched, from: offset + 1, to };
  return { part: to < matched ? { ...place, note: MORE, cursor: cursorFor(search, to) } : { ...place, note: LAST } };
}
