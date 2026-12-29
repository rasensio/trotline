/**
 * The guidance in the answer of `list_sources`: advice of this project for the sources that are there.
 *
 * It is the only text in an answer that the agent follows, and everything else is data. So it comes
 * only from a fixed file of this repository: no evidence, argument or setting chooses it.
 */

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { ScopedSource } from "./types.js";

export interface Guide {
  vendor: string;
  /** Absolute. Never made from the evidence folder or from a value in the evidence. */
  path: string;
  sources: readonly ScopedSource[];
}

/** `sources` names those that are there. */
export type Guidance = { vendor: string; sources: ScopedSource[] } & ({ text: string } | { notRead: string });

const HERE = dirname(fileURLToPath(import.meta.url));
/** Two folders up from the source, and three from the compiled file. Never the working folder: anyone could put a file there. */
const ROOT = [join(HERE, "..", ".."), join(HERE, "..", "..", "..")].find((folder) => existsSync(join(folder, "package.json"))) ?? HERE;

/** Each source by name, so that one that is added later is not taken for a source of this vendor. */
export const GUIDES: readonly Guide[] = [
  { vendor: "AWS", path: join(ROOT, "workflow", "guidance", "aws.md"), sources: ["cloudTrail", "findings", "dns", "flowLogs", "s3Access", "accountState"] },
];

const NOT_READ = "The guidance for these sources could not be read. The list of sources is complete without it.";

/** The reason is not given, because it can hold a path. */
function textOf(path: string): { text: string } | { notRead: string } {
  try {
    const text = readFileSync(path, "utf-8");
    return text.trim() === "" ? { notRead: NOT_READ } : { text };
  } catch {
    return { notRead: NOT_READ };
  }
}

/** A source that failed to load counts: other tools can still return a part of its records. */
export function guidanceFor(entries: { source: ScopedSource; state: string }[], guides: readonly Guide[]): Guidance[] {
  const there = new Set(entries.filter(({ state }) => state === "available" || state === "failed").map(({ source }) => source));
  return guides
    .map((guide) => ({ ...guide, sources: guide.sources.filter((source) => there.has(source)) }))
    .filter(({ sources }) => sources.length > 0)
    .map(({ vendor, path, sources }) => ({ vendor, sources, ...textOf(path) }));
}
