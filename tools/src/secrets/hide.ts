/**
 * Hides secrets in text before it leaves the tool server. kinds.ts says what a secret is.
 *
 * Evidence is untrusted, and can be made to slow this down: every step takes time in proportion
 * to the length of the text. Nothing here logs, and only the names of kinds and counts leave it.
 */

import { SECRET_KINDS, plainName, type SecretKind, type Span } from "./kinds.js";

/** How many places were hidden, by the name of the kind. */
export type HiddenCounts = Record<string, number>;

export interface Hidden {
  text: string;
  hidden: HiddenCounts;
}

/** Text that was found inside other text, and where each of its characters stands in the outermost. */
interface View {
  text: string;
  at(index: number): number;
}

/** A place in the outermost text. */
interface Place extends Span {
  kind: SecretKind;
}

/** How often text inside text is opened, so that hostile text cannot multiply the work. */
const LEVELS = 6;

// --- What is never hidden ----------------------------------------------------

const markerOf = (kind: SecretKind): string => `[hidden: ${kind.name}]`;
const MARKER = `\\[hidden: (?:${SECRET_KINDS.map((kind) => kind.name).join("|")})\\]`;
const NOT_A_SECRET = new RegExp(
  // CloudTrail and other services write the first two in place of a secret. An ARN only names one.
  `^(?:HIDDEN_DUE_TO_SECURITY_REASONS|\\*+|${MARKER}|arn:aws[a-z-]*:[a-z0-9-]*:[a-z0-9-]*:\\d*:\\S+)?$`,
);

/** The places that are not part of a marker which the evidence itself holds. */
function outsideMarkers(text: string, places: Place[]): Place[] {
  if (places.length === 0 || !text.includes("[hidden: ")) return places;
  const markers = [...text.matchAll(new RegExp(MARKER, "g"))].map(({ 0: marker, index }) => ({ start: index, end: index + marker.length }));
  const sorted = places.sort((a, b) => a.start - b.start);
  let next = 0;
  return sorted.filter(({ start, end }) => {
    while (next < markers.length && markers[next].end <= start) next++;
    return !(next < markers.length && markers[next].start <= start && end <= markers[next].end);
  });
}

// --- Names -------------------------------------------------------------------

function kindOfName(name: string): SecretKind | undefined {
  const plain = plainName(name);
  return SECRET_KINDS.find((kind) => kind.fields?.some((field) => plain.endsWith(field)));
}

/** An ARN is one word here, so that a name inside it is not taken for a setting. */
const WORD = /\barn:aws[\w-]*:[\w.:/*+@-]+|[\w.-]+/g;
const BEFORE_VALUE = /["']?[ \t]{0,20}(?:=>?|:=?)(?:\s{0,20}(?=["'])|[ \t]{0,20})/y;
const AFTER_OPTION = /[ \t]{1,20}(?!--[a-z])/iy;
/** What follows a comma that ends a value. */
const NEXT_SETTING = /\s|$|["']?[\w.-]+["']?[ \t]{0,20}[=:]/y;
const LEADING_MARKERS = new RegExp(`(?:${MARKER})?`, "y");

/** Where `pattern` ends when it matches exactly here. */
function endOf(pattern: RegExp, text: string, from: number): number | undefined {
  pattern.lastIndex = from;
  return pattern.test(text) ? pattern.lastIndex : undefined;
}

/** The value of a setting that starts here, without its quotes. */
function valueAt(text: string, from: number): Span {
  const quote = text[from];
  if (quote === '"' || quote === "'") {
    let end = from + 1;
    while (end < text.length && text[end] !== quote) end += text[end] === "\\" ? 2 : 1;
    return { start: from + 1, end: Math.min(end, text.length) };
  }
  // A marker holds spaces, and is read as one piece.
  let end = endOf(LEADING_MARKERS, text, from) ?? from;
  for (; end < text.length; end++) {
    const c = text[end];
    if (/[\s"'&]/.test(c)) break;
    if ((c === "," || c === ";") && endOf(NEXT_SETTING, text, end + 1) !== undefined) break;
  }
  return { start: from, end };
}

/** The values of settings in plain text, such as `password=…`, whose name says that they are secret. */
function* secretSettings(text: string): Iterable<Place> {
  const words = new RegExp(WORD);
  for (let word = words.exec(text); word; word = words.exec(text)) {
    const [name] = word;
    const from = endOf(BEFORE_VALUE, text, words.lastIndex) ?? (name.startsWith("--") ? endOf(AFTER_OPTION, text, words.lastIndex) : undefined);
    if (from === undefined) continue;
    const kind = kindOfName(name);
    // An escaped quote is read once the text is decoded.
    if (!kind || /^\\["']/.test(text.slice(from, from + 2))) continue;
    const value = valueAt(text, from);
    if (!NOT_A_SECRET.test(text.slice(value.start, value.end))) yield { ...value, kind };
    words.lastIndex = Math.max(value.end, words.lastIndex);
  }
}

// --- Text inside text --------------------------------------------------------

const ESCAPES: Record<string, string> = { '"': '"', "\\": "\\", "/": "/", b: "\b", f: "\f", n: "\n", r: "\r", t: "\t" };
const JSON_ESCAPE = String.raw`\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4})`;
const ESCAPED = new RegExp(JSON_ESCAPE, "g");
/** Other percent-encoded bytes are parts of a character. They stay, because they end no value. */
const ESCAPED_OR_ENCODED = new RegExp(`${JSON_ESCAPE}|%[0-7][0-9a-fA-F]`, "g");

function decodeOne(written: string): string {
  if (written[0] === "%") return String.fromCharCode(parseInt(written.slice(1), 16));
  return written[1] === "u" ? String.fromCharCode(parseInt(written.slice(2), 16)) : ESCAPES[written[1]];
}

/** The view with these escapes decoded once, or undefined when it has none. */
function decode(view: View, escapes: RegExp): View | undefined {
  const parts: string[] = [];
  /** For each character, and for the end, its position in `view`. */
  const positions = new Uint32Array(view.text.length + 1);
  let length = 0;
  let from = 0;
  const keepUntil = (end: number) => {
    parts.push(view.text.slice(from, end));
    for (let i = from; i < end; i++) positions[length++] = i;
  };
  for (const { 0: written, index } of view.text.matchAll(escapes)) {
    keepUntil(index);
    parts.push(decodeOne(written));
    positions[length++] = index;
    from = index + written.length;
  }
  if (from === 0) return undefined;
  keepUntil(view.text.length);
  positions[length] = view.text.length;
  return { text: parts.join(""), at: (index) => view.at(positions[index]) };
}

// --- Search and replace ------------------------------------------------------

/** Adds the places that this text shows as it is written. */
function searchAsWritten(view: View, name: string | undefined, places: Place[]): void {
  const { text } = view;
  const found = [...secretSettings(text)];
  for (const kind of SECRET_KINDS) {
    if (kind.find) for (const { start, end } of kind.find(text, name)) found.push({ start, end, kind });
  }
  for (const { start, end, kind } of outsideMarkers(text, found)) places.push({ start: view.at(start), end: view.at(end), kind });
}

/** Adds the places in this text, and in what it holds in another form. */
function search(view: View, name: string | undefined, levels: number, places: Place[]): void {
  searchAsWritten(view, name, places);
  if (levels === 0 || !/[\\%]/.test(view.text)) return;
  const decoded = decode(view, ESCAPED_OR_ENCODED);
  if (decoded) search(decoded, name, levels - 1, places);
}

/** Puts a marker in each place. Places that overlap become one, named after the first kind of the list. */
function replace(text: string, places: Place[]): Hidden {
  const joined: Place[] = [];
  for (const place of places.sort((a, b) => a.start - b.start)) {
    const last = joined.at(-1);
    if (!last || place.start >= last.end) {
      joined.push({ ...place });
      continue;
    }
    last.end = Math.max(last.end, place.end);
    if (SECRET_KINDS.indexOf(place.kind) < SECRET_KINDS.indexOf(last.kind)) last.kind = place.kind;
  }
  const parts: string[] = [];
  let from = 0;
  for (const { start, end, kind } of joined) {
    parts.push(text.slice(from, start), markerOf(kind));
    from = end;
  }
  parts.push(text.slice(from));
  const counts = SECRET_KINDS.map((kind) => [kind.name, joined.filter((place) => place.kind === kind).length] as const);
  return { text: parts.join(""), hidden: Object.fromEntries(counts.filter(([, count]) => count > 0)) };
}

const asWritten = (text: string): View => ({ text, at: (index) => index });

/** Hides the secrets in plain text, such as the message of an error. */
export function hideInText(text: string): Hidden {
  const places: Place[] = [];
  search(asWritten(text), undefined, LEVELS, places);
  return replace(text, places);
}
