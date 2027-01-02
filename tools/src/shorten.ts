/**
 * Shortens the very long values of an event, so that one odd record cannot make an answer too long
 * to read. It goes through the fields that the event has, so a new field cannot be forgotten.
 *
 * The values are untrusted. Secrets are found in the whole value before it is cut, because a part
 * of a secret is not recognized. Only the event changes: filters, order and groups used the whole value.
 */

import { LONGEST_MARKER, secretsInJson, type HiddenCounts, type HiddenPlace } from "./secrets/hide.js";
import { SECRET_KINDS } from "./secrets/kinds.js";

/** The length up to which a value is whole, as the answer writes it: one character can take six, and a marker replaces a secret. */
export const MAX_VALUE = 1024;
/** No value of this length can be too long in the answer, also when each character is a secret of its own. It is not looked at. */
const ALWAYS_WHOLE = Math.floor(MAX_VALUE / LONGEST_MARKER);
/** At the front, because at the end it could become a part of what looks like a secret, as in `password=`. */
const MARK = "[shortened] ";

/** A value that is not whole in the event. `length` is that of the whole value. */
export interface Shortened {
  field: string;
  length: number;
}

/** The words in place of an ID that is left out. */
export const leftOutId = (length: number): string => `[not listed: an ID of ${length} characters]`;

/** Text that is never split: a character, an escape, or the marker of a secret of this kind. */
interface Piece {
  text: string;
  kind?: string;
}
const CHARACTER = /\\u[0-9a-f]{4}|\\.|[\ud800-\udbff][\udc00-\udfff]|[^]/y;

/** JSON text up to a value, with the quote that opens it. */
const before = (field: string, start = ""): string => JSON.stringify({ [field]: start }).slice(0, -2);

/** The pieces of this JSON text, with markers in the places, as long as they fit. */
function firstPieces(written: string, places: HiddenPlace[], most: number): Piece[] {
  const pieces: Piece[] = [];
  let left = most;
  let next = 0;
  for (let at = 0; at < written.length; ) {
    let piece: Piece;
    if (next < places.length && at >= places[next].start) {
      const { marker, kind, end } = places[next++];
      piece = { text: marker, kind };
      at = end;
    } else {
      CHARACTER.lastIndex = at;
      piece = { text: CHARACTER.exec(written)![0] };
      at = CHARACTER.lastIndex;
    }
    left -= piece.text.length;
    if (left < 0) break;
    pieces.push(piece);
  }
  return pieces;
}

/** Cut text can look like a secret that the whole text does not hold. Then it ends before that. */
function withoutNewSecrets(field: string, pieces: Piece[]): Piece[] {
  const start = before(field, MARK);
  for (let kept = pieces; ; ) {
    const [found] = secretsInJson(`${start}${kept.map(({ text }) => text).join("")}"}`);
    if (!found || kept.length === 0) return kept;
    let end = start.length;
    const firstGone = kept.findIndex(({ text }) => (end += text.length) > found.start);
    kept = kept.slice(0, firstGone);
  }
}

/** What an event shows of a value that is too long, and the secrets in it. Nothing when it is short enough. */
function shortenValue(field: string, value: string): { shown: string; kindsShown: string[]; kindsLeftOut: string[] } | undefined {
  if (value.length <= ALWAYS_WHOLE) return undefined;
  const offset = before(field).length;
  const json = JSON.stringify({ [field]: value });
  const places = secretsInJson(json).map((place) => ({ ...place, start: place.start - offset, end: place.end - offset }));
  const written = json.slice(offset, -2);
  const length = places.reduce((sum, { start, end, marker }) => sum - (end - start) + marker.length, written.length);
  if (length <= MAX_VALUE) return undefined;
  const pieces = withoutNewSecrets(field, firstPieces(written, places, MAX_VALUE - MARK.length));
  const kindsShown = pieces.flatMap(({ kind }) => kind ?? []);
  return {
    shown: MARK + (JSON.parse(`"${pieces.map(({ text }) => text).join("")}"`) as string),
    kindsShown,
    // The markers stand in the order of the places.
    kindsLeftOut: places.slice(kindsShown.length).map(({ kind }) => kind),
  };
}

/**
 * Shortens each long text of an event, and lists it in `shortened`. The ID of a scope is left out
 * whole, because a part of it could look like another ID.
 *
 * `hidden` counts the secrets that are markers already: `hideInJson` does not count those again.
 */
export function shortenEvent(event: Record<string, unknown>): { event: Record<string, unknown>; hidden: HiddenCounts } {
  const shortened: Shortened[] = [];
  const hidden: HiddenCounts = {};
  const leftOut = new Set<string>();
  const result = { ...event };
  for (const [field, value] of Object.entries(event)) {
    if (typeof value !== "string") continue;
    const short = shortenValue(field, value);
    if (!short) continue;
    result[field] = short.shown;
    shortened.push({ field, length: value.length });
    for (const kind of short.kindsShown) hidden[kind] = (hidden[kind] ?? 0) + 1;
    for (const kind of short.kindsLeftOut) leftOut.add(kind);
  }
  const { scope } = event as { scope?: { id?: unknown } };
  if (typeof scope?.id === "string") {
    const short = shortenValue("id", scope.id);
    if (short) {
      result.scope = { ...scope, id: leftOutId(scope.id.length) };
      shortened.push({ field: "scope.id", length: scope.id.length });
      for (const kind of [...short.kindsShown, ...short.kindsLeftOut]) leftOut.add(kind);
    }
  }
  if (leftOut.size > 0) {
    for (const kind of (event.secretsNotShown as string[] | undefined) ?? []) leftOut.add(kind);
    result.secretsNotShown = SECRET_KINDS.map(({ name }) => name).filter((name) => leftOut.has(name));
  }
  return { event: shortened.length > 0 ? { ...result, shortened } : event, hidden };
}
