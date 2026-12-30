/**
 * Reads the manifest of a bundle: which files belong to it, and the source and the scope of each.
 *
 * The manifest is input from outside. It is checked against fixed lists before anything uses it, and
 * a mistake in it is an error, never a reason to load other files. A message is for the person who
 * wrote the manifest: it names the entry, and never holds the folder. docs/bundle-manifest.md
 * describes the format.
 */

import { lstatSync, readFileSync, readlinkSync, realpathSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { EvidenceError, FileError, codeOf, reasonOf } from "./backends/load-errors.js";
import { itemTexts, repeatedIn } from "./json-text.js";
import { isFields, type Fields } from "./fields.js";
import { SCOPED_SOURCES, SCOPE_TYPES, type EvidenceScope, type ScopedSource } from "./types.js";

export const MANIFEST_FILE = "bundle-manifest.json";

const VERSION = 1;
const MAX_BYTES = 1024 * 1024;
const MAX_FILES = 500;
const MAX_PATH = 255;
const MAX_ID = 256;
/** A longer name of a field is not repeated in a message. */
const MAX_NAME = 64;
/** As many as an operating system follows. */
const MAX_LINKS = 40;

export interface ManifestFile {
  /** Relative to the bundle folder, as the manifest writes it. */
  path: string;
  source: ScopedSource;
  scope: EvidenceScope;
}

/** Control characters, line separators, and characters that only change how others are shown. */
const NOT_SHOWN = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u;

type Fail = (why: string) => never;

/** Whether there is anything at this path, also a link to nothing. */
export function isThere(path: string): boolean {
  try {
    lstatSync(path);
    return true;
  } catch (error) {
    return codeOf(error) !== "ENOENT";
  }
}

// --- Where a file is ------------------------------------------------------------

/**
 * Follows every link in a path, also when what it leads to is not there. `realpathSync` alone fails
 * then, and a link that leads outside must be refused whether its target exists or not.
 */
function follow(folder: string, path: string): string {
  let place = folder;
  let links = 0;
  const left = path.split("/");
  for (let part = left.shift(); part !== undefined; part = left.shift()) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      place = dirname(place);
      continue;
    }
    const next = join(place, part);
    if (!isLink(next)) {
      place = next;
      continue;
    }
    if (++links > MAX_LINKS) throw Object.assign(new Error("too many links"), { code: "ELOOP" });
    const target = readlinkSync(next);
    left.unshift(...target.split("/"));
    if (target.startsWith("/")) place = "/";
  }
  return place;
}

function isLink(path: string): boolean {
  try {
    return lstatSync(path).isSymbolicLink();
  } catch (error) {
    if (codeOf(error) === "ENOENT") return false;
    throw error;
  }
}

/** A path in a sentence. It is quoted, so that a name does not read as words of the server. */
export const shownPath = (path: string): string => JSON.stringify(path);

/** Where a listed file really is, or would be. Throws an EvidenceError when that is outside the folder. */
export function placeInside(bundleRoot: string, path: string, shown = shownPath(path)): string {
  const root = realpathSync(bundleRoot);
  const place = follow(root, path);
  if (!place.startsWith(root === "/" ? root : `${root}/`)) throw new EvidenceError(`${shown}: the path leads outside the bundle folder.`);
  return place;
}

/** The same text for two paths of one file, and undefined when it cannot be found. */
export function identityOf(path: string): string | undefined {
  try {
    const { dev, ino } = statSync(path, { bigint: true });
    return `${dev}:${ino}`;
  } catch {
    return undefined;
  }
}

// --- What the manifest says -------------------------------------------------------

/** The text of the manifest, or undefined when there is none. */
function textOf(bundleRoot: string): string | undefined {
  if (!isThere(join(bundleRoot, MANIFEST_FILE))) return undefined;
  try {
    const place = placeInside(bundleRoot, MANIFEST_FILE, MANIFEST_FILE);
    const found = statSync(place);
    if (!found.isFile()) throw new EvidenceError(`${MANIFEST_FILE} is not a file.`);
    if (found.size > MAX_BYTES) throw new EvidenceError(`${MANIFEST_FILE} is larger than 1 MiB.`);
    // This also removes a byte order mark, which JSON does not allow.
    return readFileSync(place, "utf-8").trim();
  } catch (error) {
    throw new EvidenceError(reasonOf(new FileError(MANIFEST_FILE, error)));
  }
}

const quoted = (names: readonly string[]): string => names.map((name) => `"${name}"`).join(", ");

/** Every field has to be there, and no other one. A misspelled field would be lost otherwise. */
function checkFields(value: Fields, names: readonly string[], fail: Fail): void {
  const other = Object.keys(value).find((name) => !names.includes(name));
  if (other !== undefined) fail(`${other.length <= MAX_NAME ? `the field ${JSON.stringify(other)}` : "a field"} is not known. The fields are ${quoted(names)}.`);
  const missing = names.find((name) => !Object.hasOwn(value, name));
  if (missing) fail(`the field "${missing}" is missing.`);
}

function readPath(value: unknown, fail: Fail): string {
  if (typeof value !== "string" || value === "" || value.length > MAX_PATH) return fail(`the path must be text of 1 to ${MAX_PATH} characters.`);
  if (value.includes("\\") || NOT_SHOWN.test(value)) return fail("the path holds a backslash, or a character that is not shown. Write / between folders.");
  if (value.startsWith("/")) return fail("the path must not be absolute. Write it from the bundle folder.");
  if (value.includes("..")) return fail('the path must not contain "..".');
  if (value.split("/").some((part) => part === "" || part === ".")) return fail('the path must not have an empty part or the part ".".');
  return value;
}

function readScope(value: unknown, fail: Fail): EvidenceScope {
  if (value === "unknown") return value;
  if (!isFields(value)) return fail('the scope must be "unknown", or an object with a type and an ID.');
  checkFields(value, ["type", "id"], (why) => fail(`in the scope, ${why}`));
  const type = SCOPE_TYPES.find((known) => known === value.type);
  if (!type) return fail(`the type of the scope must be one of ${SCOPE_TYPES.join(", ")}.`);
  const { id } = value;
  if (typeof id !== "string" || id === "" || id.length > MAX_ID || id.trim() !== id) {
    return fail(`the ID of the scope must be text of 1 to ${MAX_ID} characters, without blanks at its ends.`);
  }
  if (NOT_SHOWN.test(id)) return fail("the ID of the scope holds a character that is not shown, such as a line break.");
  return { type, id };
}

/** A message names the entry, with its path once that was checked. */
function readEntry(value: unknown, i: number): ManifestFile {
  let name = `files[${i}]`;
  const fail: Fail = (why) => {
    throw new EvidenceError(`${MANIFEST_FILE}, ${name}: ${why}`);
  };
  if (!isFields(value)) return fail("the entry must be an object.");
  if (Object.hasOwn(value, "path")) {
    const path = readPath(value.path, fail);
    name = nameOf(path, i);
  }
  checkFields(value, ["path", "source", "scope"], fail);
  const source = SCOPED_SOURCES.find((known) => known === value.source);
  if (!source) return fail(`the source must be one of ${SCOPED_SOURCES.join(", ")}.`);
  return { path: value.path as string, source, scope: readScope(value.scope, fail) };
}

const nameOf = (path: string, i: number): string => `files[${i}] (${shownPath(path)})`;

/** Parsing keeps only the last value of a name that is written twice in one object. */
function checkRepeated(json: string, fail: Fail): void {
  const [field] = repeatedIn(json);
  if (field === undefined) return;
  // The text of the list is what follows the name.
  const list = itemTexts(json).find((item) => /^"files"\s*:\s*\[/.test(item));
  const entry = list ? itemTexts(list.slice(list.indexOf("["))).findIndex((item) => repeatedIn(item).size > 0) : -1;
  if (entry >= 0) throw new EvidenceError(`${MANIFEST_FILE}, files[${entry}]: a field is written twice.`);
  fail("a field is written twice.");
}

/** Undefined when the folder has no manifest. Throws an EvidenceError when it is wrong. */
export function readManifest(bundleRoot: string): ManifestFile[] | undefined {
  const json = textOf(bundleRoot);
  if (json === undefined) return undefined;
  const fail: Fail = (why) => {
    throw new EvidenceError(`${MANIFEST_FILE}: ${why}`);
  };
  let manifest: unknown;
  try {
    manifest = JSON.parse(json);
  } catch {
    fail("this is not valid JSON.");
  }
  if (!isFields(manifest)) return fail("this is not a JSON object.");
  checkRepeated(json, fail);
  // Before the other fields, so that a later format gets this message.
  if (manifest.version !== VERSION) return fail(`"version" must be ${VERSION}. This tool server knows no other version of the format.`);
  checkFields(manifest, ["version", "files"], fail);
  const { files } = manifest;
  if (!Array.isArray(files) || files.length === 0 || files.length > MAX_FILES) return fail(`"files" must be a list of 1 to ${MAX_FILES} files.`);
  const entries = files.map(readEntry);
  checkPlaces(bundleRoot, entries);
  return entries;
}

/** Every file is inside the folder, and none is listed twice. */
function checkPlaces(bundleRoot: string, entries: ManifestFile[]): void {
  const seen = new Map<string, number>();
  for (const [i, { path }] of entries.entries()) {
    const keys = [`path ${path}`];
    try {
      const place = placeInside(bundleRoot, path);
      // The identity also finds a second link to a file, and another letter case where the disk ignores it.
      keys.push(`place ${place}`, `file ${identityOf(place) ?? place}`);
    } catch (error) {
      if (error instanceof EvidenceError) throw new EvidenceError(`${MANIFEST_FILE}, ${nameOf(path, i)}: the path leads outside the bundle folder.`);
      // Nothing can be read from there, such as a folder without permission. Loading reports it.
    }
    for (const key of keys) {
      const first = seen.get(key);
      if (first !== undefined) {
        throw new EvidenceError(`${MANIFEST_FILE}, ${nameOf(path, i)}: this is the same file as ${nameOf(entries[first].path, first)}.`);
      }
    }
    for (const key of keys) seen.set(key, i);
  }
}
