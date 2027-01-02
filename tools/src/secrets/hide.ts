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
/** The length of the longest marker. */
export const LONGEST_MARKER = Math.max(...SECRET_KINDS.map((kind) => markerOf(kind).length));
/** Matches the marker of any kind, as the source of a pattern. */
export const MARKER = `\\[hidden: (?:${SECRET_KINDS.map((kind) => kind.name).join("|")})\\]`;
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

/** Fields that name the value beside them, as in `{"name": "DB_PASSWORD", "value": "…"}`. */
const PAIR_NAMES = new Set(["name", "key", "parametername", "parameterkey", "optionname"]);
const PAIR_VALUES = new Set(["value", "parametervalue"]);

/** An ARN is one word here, so that a name inside it is not taken for a setting. */
const WORD = /\barn:aws[\w-]*:[\w.:/*+@-]+|[\w.-]+/g;
/**
 * From a name to its `=` or `:`. Markdown can write the name in bold or in backticks, and the group
 * holds the signs that close here.
 */
const TO_SIGN = /(?:\\{0,63}["'])?((?:\*{2,3}|__|`{1,3}){0,3})[ \t]{0,20}(?:=>?|:=?)/y;
/** From there, or from the signs that close behind it, to the value. */
const TO_VALUE = /\s{0,20}(?=\\{0,63}["'])|[ \t]{0,20}/y;
const AFTER_OPTION = /[ \t]{1,20}(?!--[a-z])/iy;
/** The end of a line, and runs of the signs of bold and backticks. */
const MARKS = /\n|\*+|`+|_{2,}/g;
/** A run that can open bold or code. Other asterisks can be a masked value. */
const OPENING = /^(?:\*{2,3}|__|`{1,3})$/;
/** Before a run, these say that it closes something. */
const BEFORE_CLOSING = /[\p{L}\p{N}_.!?)\]}%]/u;
/** A value in backticks. */
const CODE = /`{1,3}([^`\n]+)`{1,3}/y;
/** More of a word behind the closing backtick, also behind other signs. Then the value goes on. */
const JOINED = /[^\sA-Za-z0-9`,;&"']{0,20}[A-Za-z0-9`]/y;
/** A longer value after a name in bold or in backticks is not searched for names, so that the time has a limit. */
const MOST_READ_AGAIN = 200;
/** What follows a comma that ends a value. */
const NEXT_SETTING = /\s|$|["']?[\w.-]+["']?[ \t]{0,20}[=:]/y;
/** A quote with the backslashes before it. Six levels of text inside text write at most 63. */
const QUOTE = /(\\{0,63})(["'])/y;
/** The start of a list or an object in JSON, where the name has quotes. */
const STRUCTURE = /[[{](?:[\s[\]{}]{0,20}(?=\\{0,63}["']|\s|$)|[\s[\]{}]{0,19}[\]}](?=,))/y;
/** The same after a name without quotes. Other values that begin with a bracket are passwords. */
const STRUCTURE_WITH_TEXT = /[[{][\s[{]{0,20}(?=\\{0,63}["'])/y;
/**
 * Values that are no text, with what JSON writes after them, also when its quotes are escaped.
 * Numbers are such values only in JSON: `password=123456` holds a password.
 */
const NO_TEXT = /^(?:null|none|true|false)[[\]{},\\]*$/i;
const NUMBERS = /^\[*-?\d[\d.eE+,[\]{}\\-]*$/;
/** Between the two fields of a pair, from the end of the first value to the second name. */
const BETWEEN_FIELDS = /^\\{0,63}["']\s{0,20},\s{0,20}\\{0,63}["']$/;
const LEADING_MARKERS = new RegExp(`(?:${MARKER})?`, "y");

/** Where `pattern` ends when it matches exactly here. */
function endOf(pattern: RegExp, text: string, from: number): number | undefined {
  pattern.lastIndex = from;
  return pattern.test(text) ? pattern.lastIndex : undefined;
}

/** A string that starts here, without its quotes, and where the text goes on after it. */
interface Quoted extends Span {
  next: number;
}

/**
 * The string that starts here. "later" when its quote is escaped, and is read once the text is
 * decoded. Decoding knows no `\'`, which PHP, Python and JavaScript write, so that is read here.
 */
function quotedAt(text: string, from: number, canDecode: boolean): Quoted | "later" | undefined {
  QUOTE.lastIndex = from;
  const opening = QUOTE.exec(text);
  if (!opening) return undefined;
  const [{ length }, { length: escapes }, quote] = opening;
  if (canDecode && escapes > 0 && !(escapes === 1 && quote === "'")) return "later";
  const start = from + length;
  let end = start;
  if (escapes === 0) {
    while (end < text.length && text[end] !== quote) end += text[end] === "\\" ? 2 : 1;
    end = Math.min(end, text.length);
    return { start, end, next: end + 1 };
  }
  // A quote with more backslashes than the first one belongs to the value.
  for (let backslashes = 0; end < text.length; end++) {
    if (text[end] === "\\") backslashes++;
    else if (text[end] === quote && backslashes <= escapes) return { start, end: end - backslashes, next: end + 1 };
    else backslashes = 0;
  }
  return { start, end, next: end };
}

/**
 * The value in backticks that starts here, without them. When a word goes on behind the closing
 * backtick, the value is all of it, with the backticks, so that no part of it stays.
 */
function codeAt(text: string, from: number): (Span & { isJoined: boolean }) | undefined {
  CODE.lastIndex = from;
  const code = CODE.exec(text);
  if (!code) return undefined;
  const after = CODE.lastIndex;
  if (endOf(JOINED, text, after) !== undefined) return { start: from, end: wordAt(text, after - 1).end, isJoined: true };
  const start = from + code[0].indexOf(code[1]);
  return { start, end: start + code[1].length, isJoined: false };
}

/**
 * Returns where the text goes on behind the signs that close at `from`, which is behind `=` or `:`.
 * Only a sign that was opened before the name on the same line closes there: in `password=** next`
 * the asterisks are a masked value. `closed` holds the signs that closed before `=` or `:`. Names
 * must be asked in order, because the text before them is read once.
 */
function closingMarks(text: string): (nameStart: number, closed: string, from: number) => number {
  const marks = new RegExp(MARKS);
  /** The length of each sign that is open, by its character. */
  const open = new Map<string, number>();
  let mark = marks.exec(text);
  const isOpening = (run: string, index: number, nameStart: number): boolean => {
    const end = index + run.length;
    if (!OPENING.test(run) || end === text.length || /\s/.test(text[end])) return false;
    // The pattern for words takes `__` before a name as a part of it.
    const isAtName = end === nameStart || index === nameStart;
    return isAtName || index === 0 || !BEFORE_CLOSING.test(text[index - 1]);
  };
  return (nameStart, closed, from) => {
    for (; mark && mark.index <= nameStart; mark = marks.exec(text)) {
      const [run] = mark;
      if (run === "\n") open.clear();
      else if (isOpening(run, mark.index, nameStart)) open.set(run[0], run.length);
      else open.delete(run[0]);
    }
    for (const sign of closed) open.delete(sign);
    let next = from;
    for (let length = open.get(text[next]); length !== undefined; length = open.get(text[next])) {
      const sign = text[next];
      if (!text.startsWith(sign.repeat(length), next)) break;
      open.delete(sign);
      next += length;
    }
    // Signs that closed here open nothing for the next name.
    while (mark && mark.index < next) mark = marks.exec(text);
    return next;
  };
}

/** The value of a setting that starts here and has no quotes. */
function wordAt(text: string, from: number): Span {
  // A marker holds spaces, and is read as one piece.
  let end = endOf(LEADING_MARKERS, text, from) ?? from;
  for (; end < text.length; end++) {
    const c = text[end];
    if (/[\s"'&]/.test(c)) break;
    if ((c === "," || c === ";") && endOf(NEXT_SETTING, text, end + 1) !== undefined) break;
  }
  return { start: from, end };
}

/**
 * The strings of the list that starts here, also of lists in it. An object ends the search: its
 * fields have names of their own, as in `walk`.
 */
function stringsOfList(text: string, from: number, canDecode: boolean): { strings: Span[]; next: number } {
  const strings: Span[] = [];
  let depth = 0;
  let next = from;
  while (next < text.length) {
    const quoted = quotedAt(text, next, canDecode);
    if (quoted === "later") break;
    if (quoted) {
      strings.push(quoted);
      next = quoted.next;
      continue;
    }
    if (!/[\s,[\]\w.+-]/.test(text[next])) break;
    if (text[next] === "[") depth++;
    if (text[next] === "]") depth--;
    next++;
    if (depth === 0) break;
  }
  return { strings, next };
}

/**
 * The values of settings in plain text, such as `password=…`, whose name says that they are secret.
 * This also reads JSON that is cut off, which `walk` cannot.
 */
function* secretSettings(text: string, canDecode: boolean): Iterable<Place> {
  if (!/[=:]|--/.test(text)) return;
  const words = new RegExp(WORD);
  const behindClosing = closingMarks(text);
  /** The last field that can be one half of a pair. */
  let half: { isName: boolean; value: Span } | undefined;
  for (let word = words.exec(text); word; word = words.exec(text)) {
    const [name] = word;
    const afterName = words.lastIndex;
    TO_SIGN.lastIndex = afterName;
    const sign = TO_SIGN.exec(text);
    const afterSign = sign ? TO_SIGN.lastIndex : name.startsWith("--") ? endOf(AFTER_OPTION, text, afterName) : undefined;
    if (afterSign === undefined) continue;
    const kind = kindOfName(name);
    let from = afterSign;
    /** The name is in bold or in backticks. */
    let isMarked = false;
    if (sign) {
      // `__` behind a name is a part of the word.
      const closed = (name.endsWith("__") ? "__" : "") + sign[1];
      if (kind) from = behindClosing(word.index, closed, afterSign);
      isMarked = closed !== "" || from > afterSign;
      from = endOf(TO_VALUE, text, from)!;
    }
    const quoted = quotedAt(text, from, canDecode);
    if (quoted === "later") continue;
    if (!kind) {
      const isName = PAIR_NAMES.has(plainName(name));
      if (!quoted || !(isName || PAIR_VALUES.has(plainName(name)))) continue;
      const other = half;
      half = { isName, value: quoted };
      const isPair = other && other.isName !== isName && word.index - other.value.end < 200 && BETWEEN_FIELDS.test(text.slice(other.value.end, word.index));
      if (!isPair) continue;
      const [named, value] = isName ? [quoted, other.value] : [other.value, quoted];
      const kindOfPair = kindOfName(text.slice(named.start, named.end));
      if (kindOfPair && !NOT_A_SECRET.test(text.slice(value.start, value.end))) yield { start: value.start, end: value.end, kind: kindOfPair };
      continue;
    }
    const isJson = /[\\"']/.test(text[afterName]);
    if (!quoted && endOf(isJson ? STRUCTURE : STRUCTURE_WITH_TEXT, text, from) !== undefined) {
      const { strings, next } = stringsOfList(text, from, canDecode);
      for (const { start, end } of strings) if (!NOT_A_SECRET.test(text.slice(start, end))) yield { start, end, kind };
      words.lastIndex = Math.max(next, afterName);
      continue;
    }
    const code = isMarked && !quoted ? codeAt(text, from) : undefined;
    const { start, end } = quoted ?? code ?? wordAt(text, from);
    const value = text.slice(start, end);
    const isNoText = !quoted && (NO_TEXT.test(value) || (isJson && NUMBERS.test(value)));
    const isHidden = !isNoText && !NOT_A_SECRET.test(value);
    if (isHidden) yield { start, end, kind };
    // In `**Login password:** password: …`, the first value is the name of the second. A value in
    // quotes or backticks is read again only when it stays: an ARN can have a setting behind it.
    const isWhole = quoted !== undefined || (code !== undefined && !code.isJoined);
    const isReadAgain = isMarked && !(isWhole && isHidden) && end - start <= MOST_READ_AGAIN;
    words.lastIndex = isReadAgain ? start : Math.max(end, afterName);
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
  if (!escapes.test(view.text)) return undefined;
  escapes.lastIndex = 0;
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
  keepUntil(view.text.length);
  positions[length] = view.text.length;
  return { text: parts.join(""), at: (index) => view.at(positions[index]) };
}

// --- Search and replace ------------------------------------------------------

/** Adds the places that this text shows as it is written. `canDecode`: it is searched again, decoded. */
function searchAsWritten(view: View, name: string | undefined, canDecode: boolean, places: Place[]): void {
  const { text } = view;
  const found = [...secretSettings(text, canDecode)];
  for (const kind of SECRET_KINDS) {
    if (kind.find) for (const { start, end } of kind.find(text, name)) found.push({ start, end, kind });
  }
  for (const { start, end, kind } of outsideMarkers(text, found)) places.push({ start: view.at(start), end: view.at(end), kind });
}

/** Adds the places in this text, and in what it holds in another form. */
function search(view: View, name: string | undefined, levels: number, places: Place[]): void {
  if (levels > 0 && isObjectOrList(view.text)) return walk(view, levels - 1, places);
  searchAsWritten(view, name, levels > 0, places);
  if (levels === 0 || !/[\\%]/.test(view.text)) return;
  const decoded = decode(view, ESCAPED_OR_ENCODED);
  if (decoded) search(decoded, name, levels - 1, places);
}

// --- JSON --------------------------------------------------------------------

/** An object has one or two of them. The limit is for hostile records. */
const MOST_PAIR_NAMES = 4;

/** An object or a list that the walk is in. */
interface Open {
  isList: boolean;
  /** The field that the next value belongs to. A list passes on its own. */
  field: string | undefined;
  /** The next string is the name of a field. */
  nameIsNext: boolean;
  /** The names and values of a pair in this object. */
  pair: { names: string[]; values: View[] };
}

function isObjectOrList(text: string): boolean {
  if (!/^\s*[[{]/.test(text)) return false;
  try {
    JSON.parse(text);
    return true;
  } catch {
    // The message quotes the text, so it is not passed on.
    return false;
  }
}

/** The position of the quote that ends the string whose text starts at `from`. */
function endOfString(json: string, from: number): number {
  let end = from;
  while (json[end] !== '"') end += json[end] === "\\" ? 2 : 1;
  return end;
}

/** Adds the whole value when the name of its field says that it is secret. */
function hideByName(value: View, name: string | undefined, places: Place[]): void {
  const kind = name === undefined ? undefined : kindOfName(name);
  if (kind && !NOT_A_SECRET.test(value.text)) places.push({ start: value.at(0), end: value.at(value.text.length), kind });
}

/** What is known about a field name of this JSON text. Answers repeat names and values a lot. */
interface Field {
  namesPair: boolean;
  isPairValue: boolean;
  /** Values under this name that were searched, and hold no secret. */
  clean: Set<string>;
}

function describeField(name: string | undefined): Field {
  const plain = name === undefined ? "" : plainName(name);
  return { namesPair: PAIR_NAMES.has(plain), isPairValue: PAIR_VALUES.has(plain), clean: new Set() };
}

/**
 * Adds the places in JSON text, which must be valid. It keeps its own list of what is open, so
 * that deeply nested evidence cannot exhaust the call stack.
 */
function walk(json: View, levels: number, places: Place[]): void {
  const { text } = json;
  const open: Open[] = [];
  const fields = new Map<string | undefined, Field>();
  /** Text that belongs to this field, or that is the name of one. */
  const searchIn = (value: View, name: string | undefined): Field => {
    let field = fields.get(name);
    if (!field) fields.set(name, (field = describeField(name)));
    if (field.clean.has(value.text)) return field;
    const before = places.length;
    hideByName(value, name, places);
    search(value, name, levels, places);
    if (places.length === before) field.clean.add(value.text);
    return field;
  };
  for (let i = 0; i < text.length; i++) {
    const inside = open.at(-1);
    switch (text[i]) {
      case "{":
        open.push({ isList: false, field: undefined, nameIsNext: true, pair: { names: [], values: [] } });
        break;
      case "[":
        open.push({ isList: true, field: inside?.field, nameIsNext: false, pair: inside?.pair ?? { names: [], values: [] } });
        break;
      case "]":
        open.pop();
        break;
      case "}":
        for (const name of inside!.pair.names) {
          for (const value of inside!.pair.values) {
            hideByName(value, name, places);
            searchAsWritten(value, name, true, places);
          }
        }
        open.pop();
        break;
      case ",":
        inside!.nameIsNext = !inside!.isList;
        break;
      case '"': {
        const start = i + 1;
        i = endOfString(text, start);
        const written: View = { text: text.slice(start, i), at: (index) => json.at(start + index) };
        const value = decode(written, ESCAPED) ?? written;
        if (inside?.nameIsNext) {
          inside.nameIsNext = false;
          inside.field = value.text;
          searchIn(value, undefined);
          break;
        }
        const field = searchIn(value, inside?.field);
        if (field.namesPair && inside!.pair.names.length < MOST_PAIR_NAMES) inside!.pair.names.push(value.text);
        if (field.isPairValue) inside!.pair.values.push(value);
      }
    }
  }
}

/** The places in order. Those that overlap become one, named after the first kind of the list. */
function joinOverlaps(places: Place[]): Place[] {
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
  return joined;
}

/** Puts a marker in each place. */
function replace(text: string, places: Place[]): Hidden {
  const joined = joinOverlaps(places);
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

function placesInJson(json: string): Place[] {
  const places: Place[] = [];
  walk(asWritten(json), LEVELS, places);
  return places;
}

/**
 * Hides the secrets in JSON text, which must be valid. The result is valid too, and differs only
 * in the hidden places.
 */
export function hideInJson(json: string): Hidden {
  return replace(json, placesInJson(json));
}

/** A place that `hideInJson` hides, in the JSON text. */
export interface HiddenPlace extends Span {
  /** The name of the kind. */
  kind: string;
  marker: string;
}

/** All of them, in order and without overlap. The text must be valid JSON. */
export function secretsInJson(json: string): HiddenPlace[] {
  return joinOverlaps(placesInJson(json)).map(({ start, end, kind }) => ({ start, end, kind: kind.name, marker: markerOf(kind) }));
}
