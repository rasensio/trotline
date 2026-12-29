/** Checks mapping packs. Only tests use this: a fault is found before a pack is merged, not while the server runs. */

import type { LoadedCatalog } from "../../../catalog/load.js";

const PARTS = ["source", "event", "technique", "reason", "reference"] as const;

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
    const isText = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";
    const report = (problem: string) => problems.push(`${name}, entry ${i + 1}${isText(event) ? ` (${event})` : ""}: ${problem}`);

    for (const part of PARTS) if (!isText(entry?.[part])) report(`has no ${part}`);

    if (isText(technique) && !active.has(technique) && !awsOnly.has(technique)) {
      const replacedBy = revoked.get(technique)?.replacedBy;
      if (replacedBy) report(`${technique} is revoked. Use ${replacedBy}`);
      else report(`${technique} is ${deprecated.has(technique) ? "deprecated" : "unknown"}`);
    }
    if (formerTechnique !== undefined && revoked.get(formerTechnique as string)?.replacedBy !== technique) {
      report(`${formerTechnique} was not replaced by ${technique}`);
    }
    if (isText(source) && isText(event) && isText(technique)) {
      // As the lookup compares events.
      const link = JSON.stringify([source, event.trim().toLowerCase(), technique]);
      const first = seen.get(link);
      if (first === undefined) seen.set(link, i + 1);
      else report(`repeats entry ${first}`);
    }
  });
  return problems;
}
