/** Checks mapping packs. Only tests use this: a fault is found before a pack is merged, not while the server runs. */

import { eventKey, type LoadedCatalog } from "../../../catalog/load.js";
import type { MappingPack } from "../../../catalog/types.js";

const PARTS = ["source", "event", "technique", "reason", "reference"] as const;
const RULE_PARTS = ["id", "title", "author", "reference"] as const;

const isText = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";
const nameOf = (name: string, i: number, event: unknown) => `${name}, entry ${i + 1}${isText(event) ? ` (${event})` : ""}`;

/** What two entries for the same link have in common, or undefined when a part of the link is missing. */
function linkKey(entry: Record<string, unknown> | null): string | undefined {
  const { source, event, technique } = entry ?? {};
  // As the lookup compares events.
  return isText(source) && isText(event) && isText(technique) ? JSON.stringify([source, eventKey(event), technique]) : undefined;
}

/** What is wrong with the Sigma rules that an entry names. */
function ruleProblems(rules: unknown): string[] {
  if (!Array.isArray(rules) || rules.length === 0) return ["has no Sigma rule"];
  return rules.flatMap((rule: Record<string, unknown> | null, i) => {
    const missing = RULE_PARTS.filter((part) => !isText(rule?.[part])).map((part) => `Sigma rule ${i + 1} has no ${part}`);
    const license = rule?.license;
    const stated = isText(license) && license.trim().toLowerCase() !== "not stated";
    return stated ? missing : [...missing, `Sigma rule ${i + 1} states no licence`];
  });
}

/** What is wrong with a pack, one line for each problem. Empty when it is right. */
export function packProblems(
  name: string,
  pack: unknown,
  { active, revoked, deprecated, awsOnly }: Pick<LoadedCatalog, "active" | "revoked" | "deprecated" | "awsOnly">,
): string[] {
  const entries = (pack as { entries?: unknown } | null)?.entries;
  if (!Array.isArray(entries)) return [`${name}: has no list "entries"`];

  const problems: string[] = [];
  /** The number of the entry that has a link first. */
  const seen = new Map<string, number>();
  entries.forEach((entry: Record<string, unknown> | null, i) => {
    const { event, technique, source, formerTechnique } = entry ?? {};
    const report = (problem: string) => problems.push(`${nameOf(name, i, event)}: ${problem}`);
    const fromSigma = entry !== null && "sigmaRules" in entry;

    for (const part of PARTS) {
      // The person who reviews a link from a Sigma rule writes its reason.
      const mayLack = part === "reason" && fromSigma && entry.reviewed !== true;
      if (!isText(entry?.[part]) && !mayLack) report(`has no ${part}`);
    }
    // Lookups do not use such an entry, and nobody would notice why.
    if (entry !== null && "reviewed" in entry && typeof entry.reviewed !== "boolean") report("reviewed is neither true nor false");
    // Only a link from a Sigma rule needs a review. Without its rules it has lost its attribution.
    if (entry?.reviewed === true && !fromSigma) report("is marked as reviewed and names no Sigma rule. Put sigmaRules back, or remove reviewed when it is not from a Sigma rule");
    if (fromSigma) ruleProblems(entry.sigmaRules).forEach(report);

    if (isText(technique) && !active.has(technique) && !awsOnly.has(technique)) {
      const replacedBy = revoked.get(technique)?.replacedBy;
      if (replacedBy) report(`${technique} is revoked. Use ${replacedBy}`);
      else report(`${technique} is ${deprecated.has(technique) ? "deprecated" : "unknown"}`);
    }
    if (formerTechnique !== undefined && revoked.get(formerTechnique as string)?.replacedBy !== technique) {
      report(`${formerTechnique} was not replaced by ${technique}`);
    }
    const link = linkKey(entry);
    if (link === undefined) return;
    const first = seen.get(link);
    if (first === undefined) seen.set(link, i + 1);
    else report(`repeats entry ${first}`);
  });
  return problems;
}

/** Links that two packs have, one line for each. */
export function repeatedLinks(packs: [name: string, pack: MappingPack][]): string[] {
  const problems: string[] = [];
  /** The pack that has a link first, and the number of its entry. */
  const seen = new Map<string, { name: string; number: number }>();
  for (const [name, { entries }] of packs) {
    entries.forEach((entry, i) => {
      const link = linkKey({ ...entry });
      if (link === undefined) return;
      const first = seen.get(link);
      if (first === undefined) seen.set(link, { name, number: i + 1 });
      // packProblems() reports a link that one pack repeats.
      else if (first.name !== name) problems.push(`${nameOf(name, i, entry.event)}: repeats entry ${first.number} of ${first.name}`);
    });
  }
  return problems;
}

const DRL_HEADING = "Detection Rule License 1.1";
const DRL_ADDRESS = "https://github.com/SigmaHQ/Detection-Rule-License";

/** The text below a heading of NOTICE, up to the next one. A line of dashes marks a heading. */
function sectionOf(notice: string, heading: string): string | undefined {
  const lines = notice.split(/\r?\n/);
  const isHeading = (i: number) => lines[i].trim() !== "" && /^-{3,}\s*$/.test(lines[i + 1] ?? "");
  const start = lines.findIndex((line, i) => line.trim() === heading && isHeading(i));
  if (start === -1) return undefined;
  const next = lines.findIndex((_, i) => i > start + 1 && isHeading(i));
  return lines.slice(start + 2, next === -1 ? undefined : next).join("\n");
}

/**
 * What NOTICE lacks for a pack with entries from Sigma rules, reviewed or not.
 * `name` is the path of the pack in catalog/, such as "packs/aws-sigma.json".
 */
export function noticeProblems(name: string, pack: MappingPack, notice: string): string[] {
  if (!pack.entries.some((entry) => entry !== null && "sigmaRules" in entry)) return [];
  const section = sectionOf(notice, DRL_HEADING);
  if (section === undefined) return [`${name}: NOTICE has no section "${DRL_HEADING}"`];
  // Whole words, so that a pack with a longer name does not count.
  const words = section.split(/[\s,;()]+/).map((word) => word.replace(/[.:]+$/, ""));
  return [`catalog/${name}`, DRL_ADDRESS]
    .filter((wanted) => !words.includes(wanted))
    .map((wanted) => `${name}: the section "${DRL_HEADING}" of NOTICE does not name ${wanted}`);
}
