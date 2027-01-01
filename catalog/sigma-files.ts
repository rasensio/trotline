/**
 * Finds, reads and parses files with Sigma rules.
 *
 * The files come from outside, so they are only data: every value stays a text, a map is a `Map` whose
 * keys change no object, and what is too large or expands without limit is refused. This is the only
 * file that imports the YAML parser, and the server loads neither.
 */

import { readdirSync, readFileSync, realpathSync, statSync, type Stats } from "node:fs";
import { basename, join } from "node:path";
import { isScalar, parseAllDocuments, visit, type Document } from "yaml";
import { shown } from "./sigma-rule.js";

/** The largest file that is read. README.md names it. A published rule has a few KB. */
export const MAX_FILE_KB = 256;
/** How often the aliases of a document may repeat its content. */
const MAX_ALIASES = 100;

/** One Sigma rule. A file can hold several. */
export interface RuleDocument {
  /** The file, as the user can find it. */
  file: string;
  /** Its path below the folder that the user named, with "/", or the name of a file that the user named. */
  path: string;
  rule: Map<unknown, unknown>;
}
export interface UnreadFile {
  file: string;
  reason: string;
}

interface FoundFile {
  file: string;
  path: string;
}

const ERRORS: Record<string, string> = {
  ENOENT: "it does not exist",
  EACCES: "there is no permission to read it",
  EPERM: "there is no permission to read it",
};
function readProblem(error: unknown): string {
  const { code } = error as NodeJS.ErrnoException;
  return `cannot be read: ${ERRORS[code ?? ""] ?? code ?? "unknown error"}`;
}

/** The first line of a message of the parser. The others show a part of the file. */
const firstLine = (error: unknown) => shown((error as Error).message.split("\n")[0].replace(/:$/, ""));

/** Whether a map of the document has the same key twice. The parser's own check takes too long for many keys. */
function repeatsKey(document: Document): boolean {
  let repeats = false;
  visit(document, {
    Map(_, { items }) {
      const keys = items.flatMap(({ key }) => (isScalar(key) ? [String(key.value)] : []));
      if (new Set(keys).size === keys.length) return undefined;
      repeats = true;
      return visit.BREAK;
    },
  });
  return repeats;
}

/** The documents of a YAML text that are not empty. Throws when any of them has an error. */
function parse(text: string): unknown[] {
  // An error in one document refuses all: it is not sure where the next one starts.
  const documents = parseAllDocuments(text, { schema: "failsafe", resolveKnownTags: false, uniqueKeys: false, logLevel: "error" });
  const values: unknown[] = [];
  for (const document of documents) {
    if (document.errors.length > 0) throw document.errors[0];
    if (repeatsKey(document)) throw new Error("a map has the same key twice");
    values.push(document.toJS({ mapAsMap: true, maxAliasCount: MAX_ALIASES }));
  }
  return values.filter((value) => value !== "" && value !== null);
}

function isRule(value: unknown): value is Map<unknown, unknown> {
  if (!(value instanceof Map) || typeof value.get("title") !== "string" || value.get("title").trim() === "") return false;
  return (value.has("logsource") && value.has("detection")) || value.has("correlation") || value.has("filter");
}

/** The rules in one file, and what is wrong with the file, if anything. */
function rulesIn(file: string): { rules: Map<unknown, unknown>[]; problem?: string } {
  const refused = (problem: string) => ({ rules: [], problem });
  const tooLarge = (size: number) => size > MAX_FILE_KB * 1024;
  let bytes: Buffer;
  try {
    const stats = statSync(file);
    // Reading a pipe could wait without end.
    if (!stats.isFile()) return refused("cannot be read: it is not a regular file");
    if (tooLarge(stats.size)) return refused(`is larger than ${MAX_FILE_KB} KB`);
    bytes = readFileSync(file);
  } catch (error) {
    return refused(readProblem(error));
  }
  if (tooLarge(bytes.length)) return refused(`is larger than ${MAX_FILE_KB} KB`);

  let documents: unknown[];
  try {
    documents = parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch (error) {
    return refused(`is not valid YAML: ${firstLine(error)}`);
  }
  if (documents.length === 0) return refused("is not a Sigma rule: it is empty");
  if (documents.some((document) => document instanceof Map && document.has("action"))) {
    return refused('is not supported: it is an old collection of rules, with "action"');
  }
  const rules = documents.filter(isRule);
  const others = documents.length - rules.length;
  if (others === 0) return { rules };
  return { rules, problem: documents.length === 1 ? "is not a Sigma rule" : `has ${documents.length} documents, of which ${others} are not a Sigma rule` };
}

/** The files with rules in a folder and its subfolders, in the same order on every machine. */
function filesIn(folder: string, path: string, unread: UnreadFile[]): FoundFile[] {
  let entries;
  try {
    entries = readdirSync(folder, { withFileTypes: true });
  } catch (error) {
    unread.push({ file: folder, reason: readProblem(error) });
    return [];
  }
  return entries
    .sort((a, b) => (a.name < b.name ? -1 : 1))
    .flatMap((entry): FoundFile[] => {
      const found = { file: join(folder, entry.name), path: path + entry.name };
      if (entry.isDirectory()) return filesIn(found.file, `${found.path}/`, unread);
      if (entry.isSymbolicLink()) {
        // It could lead out of the folder, or back into it without end.
        unread.push({ file: found.file, reason: "is a symbolic link, which is not followed" });
        return [];
      }
      return /\.ya?ml$/i.test(entry.name) ? [found] : [];
    });
}

/**
 * Reads the rules in these files and folders, and returns what was not read. A file that is reached twice is read once.
 * `use` gets each rule before the next file is read, so that only one file is in memory.
 */
export function readRules(paths: string[], use: (document: RuleDocument) => void): UnreadFile[] {
  const unread: UnreadFile[] = [];
  const read = new Set<string>();
  for (const named of paths) {
    let stats: Stats;
    try {
      stats = statSync(named);
    } catch (error) {
      unread.push({ file: named, reason: readProblem(error) });
      continue;
    }
    for (const { file, path } of stats.isDirectory() ? filesIn(named, "", unread) : [{ file: named, path: basename(named) }]) {
      let real: string;
      try {
        real = realpathSync(file);
      } catch (error) {
        // A folder can be listed without permission to open what is in it.
        unread.push({ file, reason: readProblem(error) });
        continue;
      }
      if (read.has(real)) continue;
      read.add(real);
      const { rules, problem } = rulesIn(file);
      for (const rule of rules) use({ file, path, rule });
      if (problem) unread.push({ file, reason: problem });
    }
  }
  return unread;
}
