/**
 * Suggests entries of a mapping pack from Sigma rules (npm run catalog:suggest).
 *
 * It reads files that the user already has and writes a new file. A person reviews each suggestion
 * before a lookup uses it. It uses no network, and the server never loads it. See README.md.
 */

import { closeSync, lstatSync, openSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { eventKey, loadCatalog } from "./load.js";
import { readRules, type RuleDocument } from "./sigma-files.js";
import { selectedEvents, shown, techniqueTags, type SelectedEvent } from "./sigma-rule.js";
import type { MappingEntry, MappingPack, SigmaSource } from "./types.js";

const USAGE = "Usage: npm run catalog:suggest -- <file or folder>... --out <file> [--license <id>] [--rules-url <address>]";
const DESCRIPTION = "Suggestions from Sigma rules for AWS CloudTrail events. Each entry needs a review: see catalog/README.md.";
const SOURCE = "cloudTrail";
const NOT_STATED = "not stated";

/** The services that the AWS pack names differently than CloudTrail: `cloudwatch:DeleteLogGroup` is recorded by logs.amazonaws.com. */
const OTHER_NAMES = new Map([["logs", "cloudwatch"], ["cognito-idp", "cognito"]]);

/** The largest file that is written. README.md names it. Each link repeats the texts of its rule, so few rules can give very much. */
export const MAX_OUTPUT_MB = 20;
/** What one link adds to the file beside the texts of its rule and its event: the names of the fields, and the notes. */
const LINK_SIZE = 1000;

/** Limits for one rule. Far above what a real rule has. */
const MAX_LINKS = 1000;
const MAX_TAGS = 100;
const MAX_TEXT = 1000;

export interface SuggestOptions {
  /** Files and folders with Sigma rules. */
  paths: string[];
  /** The file to write. It must not exist. */
  out: string;
  /** The licence of the rules that state none. */
  license?: string;
  /** The address of the folder in `paths`. */
  rulesUrl?: string;
}

/** Control and direction characters. They could steer a terminal, or make a text look like another one. */
const HIDDEN = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;

/** JSON with hidden characters written as \uXXXX, so that the reviewer sees them. */
const jsonOf = (value: MappingPack | SigmaSource) =>
  JSON.stringify(value, null, 2).replace(HIDDEN, (character) =>
    // The only control character that JSON.stringify leaves is its own line break.
    character === "\n" ? character : [...Array(character.length).keys()].map((i) => `\\u${character.charCodeAt(i).toString(16).padStart(4, "0")}`).join(""),
  );

const linkKey = (event: string, technique: string) => JSON.stringify([eventKey(event), technique]);

// --- What the packs have ----------------------------------------------------

interface Known {
  /** Events as a pack writes them, by `eventKey`. */
  events: Map<string, string>;
  /** Where a link is, by `linkKey`. */
  links: Map<string, string>;
}

/** The CloudTrail events and links of the registered packs, also of the entries that wait for a review. */
function knownLinks(): Known {
  const { packs, notReviewed } = loadCatalog();
  const events: Known["events"] = new Map();
  const links: Known["links"] = new Map();
  const add = (entries: MappingEntry[], where: string) => {
    for (const { source, event, technique } of entries) {
      if (source !== SOURCE) continue;
      if (!events.has(eventKey(event))) events.set(eventKey(event), event);
      if (!links.has(linkKey(event, technique))) links.set(linkKey(event, technique), where);
    }
  };
  for (const [name, { entries }] of packs) add(entries, name);
  for (const [name, entries] of notReviewed) add(entries, `${name}, not reviewed`);
  return { events, links };
}

/** The name of an event as the packs write it, or else with the service that CloudTrail records. */
function eventName({ service, name }: SelectedEvent, events: Known["events"]): string {
  const names = [service, OTHER_NAMES.get(service) ?? service].map((prefix) => `${prefix}:${name}`);
  return names.map((candidate) => events.get(eventKey(candidate))).find((known) => known !== undefined) ?? names[0];
}

// --- One rule ---------------------------------------------------------------

/** A text of a rule, or the texts of a list. Undefined when there is none. */
function statedText(value: unknown): string | undefined {
  const texts = (Array.isArray(value) ? value : [value]).filter((item): item is string => typeof item === "string" && item.trim() !== "");
  return texts.length > 0 ? texts.map((text) => text.trim()).join(", ") : undefined;
}

function sourceOf({ rule, path }: RuleDocument, { license, rulesUrl }: SuggestOptions): SigmaSource {
  const stated = (key: string) => statedText(rule.get(key));
  const id = stated("id") ?? NOT_STATED;
  return {
    id,
    title: stated("title") ?? NOT_STATED,
    author: stated("author") ?? NOT_STATED,
    license: stated("license") ?? license ?? NOT_STATED,
    reference: rulesUrl === undefined ? id : `${rulesUrl.replace(/\/+$/, "")}/${path.split("/").map(encodeURIComponent).join("/")}`,
  };
}

/** Why an ID gives no suggestion, or undefined when it does. */
function techniqueProblem(id: string): string | undefined {
  const { active, revoked, deprecated } = loadCatalog();
  if (active.has(id)) return undefined;
  const replacedBy = revoked.get(id)?.replacedBy;
  if (replacedBy) return `${shown(id)} is revoked. ATT&CK replaced it by ${replacedBy}, which is not suggested`;
  return `${shown(id)} is ${deprecated.has(id) ? "deprecated" : "not in ATT&CK"}`;
}

// --- The command ------------------------------------------------------------

interface Result {
  rulesRead: number;
  entries: MappingEntry[];
  unread: string[];
  skippedRules: string[];
  skippedTechniques: string[];
  /** By `linkKey`: the link and where it is, and the rules that have it. */
  alreadyLinked: Map<string, { link: string; rules: string[] }>;
}

function suggestions(options: SuggestOptions): Result {
  const known = knownLinks();
  const entries = new Map<string, MappingEntry>();
  /** The rules of each entry, to leave out copies. */
  const kept = new Set<string>();
  /** At most this many bytes are written for the rules so far. */
  let size = 0;
  const result: Result = {
    rulesRead: 0,
    entries: [],
    unread: [],
    skippedRules: [],
    skippedTechniques: [],
    alreadyLinked: new Map(),
  };

  function addRule(document: RuleDocument): void {
    result.rulesRead++;
    const source = sourceOf(document, options);
    const label = `${document.file} (${shown(source.title)})`;
    const skip = (reason: string) => result.skippedRules.push(`${label}: ${reason}`);

    const tagged = techniqueTags(document.rule);
    if (tagged.length === 0) {
      skip("no tag of an ATT&CK technique");
      return;
    }
    if (tagged.length > MAX_TAGS) {
      skip(`this kind of rule is not supported: it has more than ${MAX_TAGS} techniques`);
      return;
    }
    const techniques = tagged.filter((id) => {
      const problem = techniqueProblem(id);
      if (problem) result.skippedTechniques.push(`${label}: ${problem}`);
      return !problem;
    });
    const selected = selectedEvents(document.rule);
    if ("reason" in selected) skip(selected.reason);
    else if (techniques.length === 0) skip("none of its techniques can be suggested");
    else if (selected.events.length * techniques.length > MAX_LINKS) skip(`this kind of rule is not supported: it has more than ${MAX_LINKS} links`);
    else if (selected.events.some(({ service, name }) => service.length + name.length > MAX_TEXT)) skip(`one of its event names has more than ${MAX_TEXT} characters`);
    else if (Object.values(source).some((text) => text.length > MAX_TEXT)) skip(`its ID, title, author, licence or path has more than ${MAX_TEXT} characters`);
    else {
      // Twice, because an entry has the reference of its first rule too.
      const perLink = 2 * Buffer.byteLength(jsonOf(source)) + LINK_SIZE;
      const added = techniques.length * selected.events.reduce((sum, { service, name }) => sum + service.length + name.length + perLink, 0);
      if (size + added > MAX_OUTPUT_MB * 1024 * 1024) {
        skip(`the file with the suggestions would be larger than ${MAX_OUTPUT_MB} MB`);
        return;
      }
      size += added;
      for (const event of selected.events) for (const technique of techniques) addLink(event, technique, source, label);
    }
  }

  function addLink(selected: SelectedEvent, technique: string, source: SigmaSource, label: string): void {
    const event = eventName(selected, known.events);
    const key = linkKey(event, technique);
    const where = known.links.get(key);
    if (where !== undefined) {
      const linked = result.alreadyLinked.get(key) ?? { link: `${event} to ${technique} is in ${where}`, rules: [] };
      linked.rules.push(label);
      result.alreadyLinked.set(key, linked);
      return;
    }
    const rule: SigmaSource = { ...source, ...(selected.notes.length > 0 && { notes: selected.notes }) };
    const copy = JSON.stringify([key, rule]);
    if (kept.has(copy)) return;
    kept.add(copy);
    const entry = entries.get(key);
    if (!entry) {
      entries.set(key, { source: SOURCE, event, technique, reason: "", reference: rule.reference, reviewed: false, sigmaRules: [rule] });
    } else {
      entry.sigmaRules!.push(rule);
    }
  }

  result.unread = readRules(options.paths, addRule).map(({ file, reason }) => `${file} ${reason}`);
  result.entries = [...entries.values()];
  return result;
}

const exists = (file: string) => lstatSync(file, { throwIfNoEntry: false }) !== undefined;
const existsMessage = (file: string) => `${file} exists. Name a new file, so that no reviewed work is lost. Nothing was changed.`;

function checkOptions({ paths, out, license, rulesUrl }: SuggestOptions): void {
  if (paths.length === 0) throw new Error(`Name at least one file or folder with Sigma rules.\n${USAGE}`);
  if (!out) throw new Error(`Name the file to write with --out.\n${USAGE}`);
  if (license !== undefined && license.trim() === "") throw new Error(`--license needs a value.\n${USAGE}`);
  if (rulesUrl !== undefined) {
    const url = URL.canParse(rulesUrl) ? new URL(rulesUrl) : undefined;
    if (!url || !["https:", "http:"].includes(url.protocol) || url.username || url.password || /[?#\s]/.test(rulesUrl)) {
      throw new Error("--rules-url needs an address with https: or http:, without a user name, password, query or fragment.");
    }
    if (paths.length > 1) throw new Error("--rules-url is the address of one folder. Name only one path with it.");
    // The address of a rule is made from its path below the folder.
    if (statSync(paths[0], { throwIfNoEntry: false })?.isFile()) throw new Error("--rules-url is the address of a folder. Name the folder and not a file in it.");
  }
  if (exists(out)) throw new Error(existsMessage(out));
}

/** Writes a new file completely, or not at all. */
export function writeNew(file: string, text: string): void {
  let handle: number;
  try {
    // Fails when the file exists, also when it appeared in the meantime.
    handle = openSync(file, "wx");
  } catch (error) {
    const { code, message } = error as NodeJS.ErrnoException;
    throw new Error(code === "EEXIST" ? existsMessage(file) : `${file} could not be written: ${message}.`);
  }
  try {
    writeFileSync(handle, text);
  } catch (error) {
    rmSync(file, { force: true });
    throw new Error(`${file} could not be written: ${(error as Error).message}.`);
  } finally {
    closeSync(handle);
  }
}

/** The licence of the pack: that of the rules when all have the same. */
function commonLicense(entries: MappingEntry[]): string {
  const licenses = new Set(entries.flatMap(({ sigmaRules }) => sigmaRules!.map(({ license }) => license)));
  return licenses.size === 1 ? [...licenses][0] : "See each entry";
}

/** Writes the file and prints the lists, or throws and changes nothing. */
export function suggest(options: SuggestOptions, print: (line: string) => void): void {
  checkOptions(options);
  const { rulesRead, entries, unread, skippedRules, skippedTechniques, alreadyLinked } = suggestions(options);
  if (entries.length > 0) {
    const pack: MappingPack = { description: DESCRIPTION, license: commonLicense(entries), entries };
    writeNew(options.out, `${jsonOf(pack)}\n`);
  }

  // Text of a rule or a file name could steer the terminal.
  const printClean = (line: string) => print(line.replace(HIDDEN, " "));
  const lists: [title: string, lines: string[]][] = [
    ["Files that were not read, or only in part", unread],
    ["Rules that were skipped", skippedRules],
    ["Techniques that were skipped", skippedTechniques],
    ["Links that were already there", [...alreadyLinked.values()].map(({ link, rules }) => `${link}: ${rules.join(", ")}`)],
  ];
  for (const [title, lines] of lists) {
    if (lines.length === 0) continue;
    printClean(`${title}:`);
    for (const line of lines) printClean(`  ${line}`);
    print("");
  }
  printClean(entries.length > 0 ? `Wrote ${options.out}. No lookup uses an entry before a person reviewed it: see catalog/README.md.` : "There is nothing to suggest, so no file was written.");
  print(`Rules read: ${rulesRead}`);
  print(`Entries suggested: ${entries.length}`);
  print(`Rules skipped: ${skippedRules.length}`);
  print(`Links already there: ${alreadyLinked.size}`);
}

/** The options from the arguments of the command. Throws for one that it does not know. */
export function readArguments(args: string[]): SuggestOptions {
  try {
    const { values, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: { out: { type: "string" }, license: { type: "string" }, "rules-url": { type: "string" } },
    });
    return { paths: positionals, out: values.out ?? "", license: values.license, rulesUrl: values["rules-url"] };
  } catch (error) {
    throw new Error(`${(error as Error).message}\n${USAGE}`);
  }
}

// Run only when invoked directly.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  try {
    suggest(readArguments(process.argv.slice(2)), console.log);
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
