/**
 * Reads the specs and the spec deltas in .aidlc/ by the rules of `aidlc`, which CI does not install.
 * The rules are those of aidlc 2.118.0. Only tests use this.
 */

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** One entry of a spec delta: a requirement that a change adds, modifies or removes. */
export interface Entry {
  operation: "ADDED" | "MODIFIED" | "REMOVED";
  spec: string;
  requirement: string;
  /** The value of every `Base:` line, as written. */
  bases: string[];
  /** The rest of the entry. */
  text: string;
}

const REQUIREMENT = /^ {0,3}###[ \t]+Requirement:[ \t]*(.*?)[ \t]*$/;
const REQUIREMENT_END = /^ {0,3}#{1,3}(?:[ \t]|$)/;
const LAST_CHANGED = /^_Last changed by \S+, \d{4}-\d{2}-\d{2}\._$/;
const SECTION = /^ {0,3}##[ \t]+spec delta[ \t]*$/i;
const SECTION_END = /^ {0,3}#{1,2}(?:[ \t]|$)/;
const ENTRY = /^ {0,3}###[ \t]+(ADDED|MODIFIED|REMOVED)[ \t]+([^:\s]+):[ \t]*(.*?)[ \t]*$/;
const ENTRY_END = /^ {0,3}###(?:[ \t]|$)/;
const BASE = /^\s*(?:Base:|\*\*Base\*\*:|\*\*Base:\*\*)\s*(.*?)\s*$/;
const REVISION = /^[0-9a-f]{8}$/;
const SPEC_NAME = /^(?=.{1,64}$)[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** A name as it is compared: letter case and repeated spaces do not count. */
const compared = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();

/** For each line, whether it is outside code blocks. A block ends only with the same character, at least as often. */
function outsideCode(lines: string[]): boolean[] {
  let block = "";
  return lines.map((line) => {
    const marker = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (!marker) return !block;
    if (!block) block = marker;
    else if (marker[0] === block[0] && marker.length >= block.length) block = "";
    return false;
  });
}

/** The revision of a requirement's text. Spaces at the end of lines and extra blank lines do not count. */
export function revisionOf(text: string): string {
  const lines = text.split("\n").map((line) => line.trimEnd());
  const normal = lines.filter((line, i) => line || lines[i - 1]).join("\n").replace(/^\n+|\n+$/g, "");
  return createHash("sha256").update(normal).digest("hex").slice(0, 8);
}

/** The requirements of a spec: the name as it is compared, and the revision of the text. */
export function requirementsOf(spec: string): Map<string, string> {
  const lines = spec.split("\n");
  const outside = outsideCode(lines);
  const requirements = new Map<string, string>();
  lines.forEach((line, start) => {
    const name = compared((outside[start] && REQUIREMENT.exec(line)?.[1]) || "");
    if (!name || requirements.has(name)) return;
    const next = lines.findIndex((other, i) => i > start && outside[i] && REQUIREMENT_END.test(other));
    const end = next < 0 ? lines.length : next;
    let lastChanged = end - 1;
    while (lastChanged > start && !(outside[lastChanged] && LAST_CHANGED.test(lines[lastChanged].trim()))) lastChanged--;
    requirements.set(name, revisionOf(lines.slice(start + 1, end).filter((_, i) => start + 1 + i !== lastChanged).join("\n")));
  });
  return requirements;
}

/** The entries in the section `## Spec delta` of a requirements.md. */
export function entriesOf(requirements: string): Entry[] {
  const lines = requirements.split("\n");
  const outside = outsideCode(lines);
  const start = lines.findIndex((line, i) => outside[i] && SECTION.test(line));
  if (start < 0) return [];
  const entries: Entry[] = [];
  let entry: Entry | undefined;
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i];
    if (outside[i] && SECTION_END.test(line)) break;
    if (outside[i] && ENTRY_END.test(line)) {
      const [, operation, spec, requirement] = ENTRY.exec(line) ?? [];
      entry = operation ? { operation: operation as Entry["operation"], spec, requirement, bases: [], text: "" } : undefined;
      if (entry) entries.push(entry);
      continue;
    }
    const base = outside[i] ? BASE.exec(line)?.[1] : undefined;
    if (base !== undefined) entry?.bases.push(base);
    else if (entry) entry.text += `${line}\n`;
  }
  return entries;
}

/**
 * One message for each entry that modifies or removes a requirement and was not written against its
 * current text. Changes that are finished are left out: closing them changed the requirement.
 */
export function outdatedEntries(root: string): string[] {
  const state = join(root, ".aidlc/state");
  const specs = join(root, ".aidlc/specs");
  const archive = join(specs, "archive");
  const archived = new Set(existsSync(archive) ? readdirSync(archive).map((file) => /^\d{4}-\d{2}-\d{2}-(.+)\.md$/.exec(file)?.[1]) : []);
  const textOf = (path: string) => (existsSync(path) ? readFileSync(path, "utf8") : "");

  const instances = readdirSync(state, { withFileTypes: true })
    .filter((item) => item.isDirectory() && !archived.has(item.name))
    .map((item) => item.name)
    .filter((name) => !/^status: complete\s*$/m.test(textOf(join(state, name, "instance.yaml"))))
    .sort();

  return instances.flatMap((instance) =>
    entriesOf(textOf(join(state, instance, "requirements.md"))).flatMap(({ operation, spec, requirement, bases }) => {
      if (operation === "ADDED") return [];
      const entry = `${instance}: ${operation} ${spec}: ${requirement}`;
      // The name becomes part of a path only when it has the form that aidlc allows.
      const current = SPEC_NAME.test(spec) ? requirementsOf(textOf(join(specs, `${spec}.md`))).get(compared(requirement)) : undefined;
      if (!current) return [`${entry}: the requirement is no longer in the spec.`];
      const [base] = bases;
      if (bases.length !== 1 || !REVISION.test(base)) return [`${entry}: the entry has no readable base. The current revision is ${current}.`];
      if (base === current) return [];
      return [
        `${entry}: written against ${base}, but the text is now ${current}. Write the entry again against the current text. ` +
          `If \`aidlc spec show ${spec}\` prints ${base}, \`aidlc\` calculates revisions in a new way: change spec-deltas.ts.`,
      ];
    }),
  );
}
