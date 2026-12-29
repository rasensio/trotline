/**
 * Compares today's answers with those from before the tools got neutral names.
 *
 * The files in evaluation/before-neutral-names/ were made once, at 4af896f. No command writes
 * them again, so they still prove that the new names find the same records.
 */

import { spawnSync } from "node:child_process";
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { CALLS } from "../../tools/src/__tests__/classes.js";
import { compileCopy, ROOT } from "../../tools/src/__tests__/compiled-server.js";
import { runQueries } from "../reference-results.js";
import type { BundleName, ReferenceQuery } from "../reference-queries.js";

const FROZEN = "evaluation/before-neutral-names";

// The old answers have only the links of the AWS pack. Another pack may link more (code-review F5).
vi.mock("../../catalog/packs.js", () => ({ PACKS: ["aws.json"] }));

interface Group {
  key: string;
  count: number;
  gap?: string;
  outOfScope?: number;
  blocked?: number;
}

/** The parts of an answer that the new names must not change. */
interface Parts {
  /** The records in their order. A resource has no original record, so it has its own ID. */
  ids?: string[];
  count?: number;
  total?: number;
  groups?: Group[];
  found?: boolean;
  original?: string;
  techniques?: string[];
}

interface Frozen extends ReferenceQuery {
  answer: Parts;
}

interface Answer {
  events?: { original: { id: string } }[];
  findings?: { original: { id: string } }[];
  records?: { id?: string; original?: { id: string } }[];
  count?: number;
  total?: number;
  buckets?: Group[];
  found?: boolean;
  original?: string;
  techniques?: { id: string }[];
  technique?: { id: string };
}

function partsOf(a: Answer): Parts {
  const records: { id?: string; original?: { id: string } }[] | undefined = a.events ?? a.findings ?? a.records;
  const techniques = a.techniques ?? (a.technique && [a.technique]);
  return {
    ...(records && { ids: records.map((r) => (r.original?.id ?? r.id)!) }),
    ...(a.count !== undefined && { count: a.count }),
    ...(a.total !== undefined && { total: a.total }),
    ...(a.buckets && { groups: a.buckets }),
    ...(a.found !== undefined && { found: a.found, ...(a.original !== undefined && { original: a.original }) }),
    ...(techniques && { techniques: techniques.map((t) => t.id) }),
  };
}

type Call = Pick<ReferenceQuery, "tool" | "arguments">;

/** The level for each score that the old queries ask for. */
const LEVELS = new Map<unknown, string>([[8, "High"], [5, "Medium"]]);

/** Without a level, the filter would be left out and the comparison would mean nothing (code-review F4). */
function levelFor(score: unknown): string {
  const level = LEVELS.get(score);
  if (level === undefined) throw new Error(`No level for the old minSeverity ${String(score)}`);
  return level;
}

/** Old name -> new name. */
const TOOLS: Record<string, string> = { query_state: "inventory_search", s3_access_search: "data_access_search" };
const FILTERS: Record<string, string> = { principal: "actor", eventName: "operation", eventSource: "service" };
const TYPES: Record<string, string> = {
  "iam-users": "user", "iam-access-keys": "credential", "iam-roles": "role", "ec2-instances": "host", "s3-buckets": "data-store",
};

/** These tools returned at most 100 records when a call gave no `limit`. */
const SEARCHES = ["evidence_search", "list_findings", "dns_search", "network_search", "s3_access_search"];

/** An old call in the names of today. */
function translate(tool: string, args: Record<string, unknown>): Call {
  const renamed = Object.entries(args).map(([name, value]) =>
    name === "minSeverity" ? [name, levelFor(value)]
    : name === "kind" ? ["type", TYPES[String(value)]]
    : name === "mode" ? [name, FILTERS[String(value)] ?? value]
    : [FILTERS[name] ?? name, value],
  );
  // Before, these two tools read CloudTrail only.
  const classes = tool.startsWith("evidence_") ? { classes: CALLS } : {};
  const limit = SEARCHES.includes(tool) ? { limit: 100 } : {};
  return { tool: TOOLS[tool] ?? tool, arguments: { ...limit, ...Object.fromEntries(renamed), ...classes } };
}

/**
 * Left out of the comparison: 20261227-attack-catalog changed this answer on purpose. A tactic gives
 * all its techniques of ATT&CK 20.2 now, and catalog-lookup.test.ts checks them.
 */
const isComparable = ({ tool, name }: ReferenceQuery) => !(tool === "catalog_lookup" && name === "tactic-id");

const frozen = JSON.parse(readFileSync(join(FROZEN, "answers.json"), "utf-8")) as Frozen[];

describe("answers from before the neutral names", () => {
  it("are all there", () => {
    expect(frozen).toHaveLength(211);
    expect(new Set(frozen.map((q) => q.tool)).size).toBe(9);
  });

  it("are not compared when an old score has no level (code-review F4)", () => {
    expect(translate("list_findings", { minSeverity: 8 }).arguments).toEqual({ limit: 100, minSeverity: "High" });
    expect(() => translate("list_findings", { minSeverity: 7 })).toThrow("No level");
  });

  // 20261227-neutral-tools/AC-23
  it.each(["sample-incident", "demo-incident"] satisfies BundleName[])("are the same for each query on %s", async (bundle) => {
    const queries = frozen.filter((q) => q.bundle === bundle && isComparable(q));
    // The old tool is in the name, because two old queries can become the same new one.
    const answers = await runQueries(
      queries.map((q) => ({ bundle, name: `${q.tool}-${q.name}`, ...translate(q.tool, q.arguments) })),
    );
    expect(answers.size).toBe(queries.length);
    const now = [...answers.values()].map((text) => partsOf(JSON.parse(text) as Answer));
    queries.forEach((q, i) => expect(now[i], `${q.tool} ${q.name}`).toEqual(q.answer));
  });
});

describe("the tour", () => {
  let copy: string;
  beforeAll(() => {
    copy = compileCopy("trotline-tour");
    cpSync(join(ROOT, "demo"), join(copy, "demo"), { recursive: true });
    writeFileSync(join(copy, "dist/catalog/packs.js"), 'export const PACKS = ["aws.json"];\n');
  });
  afterAll(() => rmSync(copy, { recursive: true, force: true }));

  // 20261227-neutral-tools/AC-21, 20261227-compact-results/AC-17
  it("runs to its end and reports the same facts", () => {
    const tour = spawnSync(process.execPath, ["demo/tour.mjs", "--no-pause"], { cwd: copy, encoding: "utf8" });
    expect(tour.stderr).toBe("");
    expect(tour.status).toBe(0);
    // The lines that show a query have the names of today.
    const facts = (text: string) => text.split("\n").filter((line) => !line.startsWith("  > "));
    // The column with the score of the vendor now has the level too.
    const severity: Record<string, string> = { severity: "severity", "8": "High (8)", "5": "Medium (5)", "2": "Low (2)" };
    const withLevel = (line: string) =>
      line.replace(/^ {4}(severity|[852]) +(?=region|us-)/, (_, cell: string) => `    ${severity[cell].padEnd("Medium (5)".length)}  `);
    expect(facts(tour.stdout)).toEqual(facts(readFileSync(join(FROZEN, "tour.txt"), "utf-8")).map(withLevel));
  });
});
