import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { referenceQueries, type BundleName, type ReferenceQuery } from "../reference-queries.js";
import { RESULTS_DIR, connect, resultFile, runQueries } from "../reference-results.js";

const bundles: BundleName[] = ["sample-incident", "demo-incident"];

/** Parameters that choose what to look up. They do not narrow a result. */
const CHOICES: Record<string, string[]> = {
  evidence_aggregate: ["mode"],
  query_state: ["kind"],
  catalog_lookup: ["event", "techniqueId", "tacticId"],
};

/** Parameters the tools accept but ignore today. */
const NO_EFFECT: Record<string, string[]> = {
  evidence_aggregate: ["limit"],
  query_state: ["region"],
};

/** Answers that are empty today, and correctly so. */
const EMPTY = [
  "demo-incident/network_search/action-reject.json",
  "demo-incident/s3_access_search/errors-only.json",
  "sample-incident/query_state/ec2-instances-selector.json",
  "sample-incident/query_state/ec2-instances.json",
  "sample-incident/query_state/iam-access-keys-selector.json",
  "sample-incident/query_state/iam-access-keys.json",
  "sample-incident/query_state/iam-roles-selector.json",
  "sample-incident/query_state/iam-roles.json",
];

interface Answer {
  count?: number;
  buckets?: { count: number }[];
  techniques?: unknown[];
  technique?: unknown;
  events?: { raw: unknown }[];
  findings?: { raw: unknown }[];
  records?: { raw?: unknown; attributes?: unknown }[];
}

function stored(q: ReferenceQuery): Answer {
  return JSON.parse(readFileSync(join(RESULTS_DIR, resultFile(q)), "utf-8")) as Answer;
}

/** How many records an answer covers. */
function size(a: Answer): number {
  if (a.buckets) return a.buckets.reduce((sum, b) => sum + b.count, 0);
  if (a.techniques) return a.techniques.length;
  if (a.technique !== undefined) return a.technique === null ? 0 : 1;
  return a.count!;
}

const client = await connect("sample-incident");
const { tools } = await client.listTools();
await client.close();

interface Parameter {
  tool: string;
  name: string;
  /** Every value to cover, when the schema lists them. */
  values?: unknown[];
}

const parameters: Parameter[] = tools.flatMap((tool) =>
  Object.entries(tool.inputSchema.properties ?? {}).map(([name, schema]) => ({
    tool: tool.name,
    name,
    values: name === "mutatingOnly" ? [true, false] : (schema as { enum?: unknown[] }).enum,
  })),
);
const filters = parameters.filter(
  (p) => !CHOICES[p.tool]?.includes(p.name) && !NO_EFFECT[p.tool]?.includes(p.name),
);

/** The queries that use a parameter, with one given value or with any. */
function using(p: Parameter, value?: unknown): ReferenceQuery[] {
  return referenceQueries.filter(
    (q) =>
      q.tool === p.tool &&
      (value === undefined ? p.name in q.arguments : q.arguments[p.name] === value),
  );
}

function without(q: ReferenceQuery, parameter: string): ReferenceQuery {
  const { [parameter]: _removed, ...rest } = q.arguments;
  return { ...q, arguments: rest };
}

async function runWithout(q: ReferenceQuery, parameter: string): Promise<Answer> {
  const [text] = (await runQueries([without(q, parameter)])).values();
  return JSON.parse(text) as Answer;
}

describe("reference queries", () => {
  it("have their own file each", () => {
    const files = referenceQueries.map(resultFile);
    expect(new Set(files).size).toBe(files.length);
    for (const q of referenceQueries) expect(q.name).toMatch(/^[a-z0-9-]+$/);
  });

  it.each(bundles)("use every tool, parameter and listed value on %s", (bundle) => {
    const queries = referenceQueries.filter((q) => q.bundle === bundle);
    expect([...new Set(queries.map((q) => q.tool))].sort()).toEqual(tools.map((t) => t.name).sort());
    for (const p of parameters) {
      for (const value of p.values ?? [undefined]) {
        const used = using(p, value).some((q) => q.bundle === bundle);
        expect(used, `${p.tool} ${p.name} ${value ?? ""}`).toBe(true);
      }
    }
  });

  it.each(bundles)("group events by every mode without a filter on %s", (bundle) => {
    const modes = parameters.find((p) => p.tool === "evidence_aggregate" && p.name === "mode")!.values!;
    expect(modes).toHaveLength(5);
    for (const mode of modes) {
      const query = { bundle, tool: "evidence_aggregate", arguments: { mode } };
      expect(referenceQueries).toContainEqual(expect.objectContaining(query));
    }
  });

  it.each(bundles)("combine filters of every tool that has several on %s", (bundle) => {
    for (const { name: tool } of tools) {
      const names = filters.filter((f) => f.tool === tool && f.name !== "limit").map((f) => f.name);
      if (names.length < 2) continue;
      const combined = referenceQueries.some(
        (q) => q.bundle === bundle && q.tool === tool && names.filter((n) => n in q.arguments).length >= 2,
      );
      expect(combined, tool).toBe(true);
    }
  });
});

describe("stored results", () => {
  it.each(filters.flatMap((f) => (f.values ?? [undefined]).map((value) => ({ ...f, value }))))(
    "show $tool $name $value keeping some records and dropping others",
    async ({ value, ...filter }) => {
      let narrows = false;
      for (const q of using(filter, value)) {
        const kept = size(stored(q));
        if (kept > 0 && kept < size(await runWithout(q, filter.name))) narrows = true;
      }
      expect(narrows).toBe(true);
    },
  );

  it.each(parameters.filter((p) => NO_EFFECT[p.tool]?.includes(p.name)))(
    "show $tool $name changing nothing",
    async (parameter) => {
      for (const q of using(parameter)) expect(stored(q)).toEqual(await runWithout(q, parameter.name));
    },
  );

  it("are empty only where that is known to be right", () => {
    expect(referenceQueries.filter((q) => size(stored(q)) === 0).map(resultFile).sort()).toEqual(EMPTY);
  });

  it.each(bundles)("contain every record of %s", (bundle) => {
    const seen = new Map<string, Set<string>>();
    for (const q of referenceQueries.filter((q) => q.bundle === bundle)) {
      const a = stored(q);
      const key = q.tool === "query_state" ? `state ${q.arguments.kind}` : q.tool;
      const records = seen.get(key) ?? new Set<string>();
      for (const r of [...(a.events ?? []), ...(a.findings ?? []), ...(a.records ?? [])]) {
        records.add(JSON.stringify("raw" in r ? r.raw : (r as { attributes: unknown }).attributes));
      }
      seen.set(key, records);
    }

    const read = (file: string) => readFileSync(`evidence/${bundle}/${file}`, "utf-8");
    const lines = (file: string) => read(file).split("\n").filter(Boolean).map((l) => JSON.parse(l) as unknown);
    const evidence: Record<string, unknown[]> = {
      evidence_search: [...lines("cloudtrail-mgmt.jsonl"), ...lines("cloudtrail-data.jsonl")],
      list_findings: JSON.parse(read("findings.json")) as unknown[],
      dns_search: lines("dns-queries.jsonl"),
      network_search: lines("flow-logs.jsonl"),
      s3_access_search: lines("s3-access.jsonl"),
    };
    for (const [kind, records] of Object.entries(JSON.parse(read("account-state.json")) as Record<string, unknown[]>)) {
      evidence[`state ${kind}`] = records;
    }
    for (const [key, records] of Object.entries(evidence)) {
      expect(records.length, key).toBeGreaterThan(0);
      const missing = records.map((r) => JSON.stringify(r)).filter((r) => !seen.get(key)?.has(r));
      expect(missing, key).toEqual([]);
    }
  });
});
