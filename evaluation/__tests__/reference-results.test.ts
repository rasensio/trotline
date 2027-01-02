import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, sep } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { referenceQueries, type BundleName, type ReferenceQuery } from "../reference-queries.js";
import {
  RESULTS_DIR,
  compare,
  connect,
  describeDifferences,
  resultFile,
  runQueries,
} from "../reference-results.js";
import { updateReferenceResults } from "../update-reference-results.js";
import { KIND_OF, LocalBundleBackend } from "../../tools/src/backends/local-bundle.js";
import { withoutStrayFiles } from "../../tools/src/__tests__/stray-files.js";
import type { ResourceType } from "../../tools/src/types.js";

const bundles: BundleName[] = ["sample-incident", "demo-incident"];

/** Parameters that choose what to look up. They do not narrow a result. */
const CHOICES: Record<string, string[]> = {
  evidence_aggregate: ["mode"],
  get_original: ["id"],
  inventory_search: ["type"],
  catalog_lookup: ["event", "techniqueId", "tacticId"],
};

/** Parameters the tools accept but ignore today. */
const NO_EFFECT: Record<string, string[]> = {
  evidence_aggregate: ["limit"],
  inventory_search: ["region"],
};

/** The fields each tool's `contains` looks in. */
const CONTAINS_FIELDS: Record<string, string[]> = {
  evidence_search: ["operation", "actor", "userAgent", "sourceIP"],
  list_findings: ["type", "title", "description"],
  dns_search: ["queryName"],
  network_search: ["srcAddr", "dstAddr", "dstPort"],
  data_access_search: ["bucket", "key", "operation"],
};

/** Filters that ignore upper and lower case. */
const ANY_CASE: [tool: string, name: string][] = [
  ["evidence_search", "actor"],
  ["evidence_search", "contains"],
  ["evidence_aggregate", "actor"],
  ["evidence_aggregate", "contains"],
  ["list_findings", "type"],
  ["list_findings", "resourceType"],
  ["list_findings", "contains"],
  ["dns_search", "contains"],
  ["data_access_search", "contains"],
];

/** Answers that are empty today, and correctly so. */
const EMPTY = [
  "demo-incident/data_access_search/errors-only.json",
  "demo-incident/evidence_search/every-class-gap.json",
  "demo-incident/evidence_search/without-the-filter.json",
  "demo-incident/get_original/unknown-id.json",
  "demo-incident/network_search/action-reject.json",
  "sample-incident/evidence_search/without-the-filter.json",
  "sample-incident/get_original/unknown-id.json",
  "sample-incident/inventory_search/credential-selector.json",
  "sample-incident/inventory_search/credential.json",
  "sample-incident/inventory_search/host-selector.json",
  "sample-incident/inventory_search/host.json",
  "sample-incident/inventory_search/role-selector.json",
  "sample-incident/inventory_search/role.json",
];

interface Returned {
  original: { id: string };
}

interface Answer {
  count?: number;
  buckets?: { count: number }[];
  techniques?: unknown[];
  technique?: unknown;
  found?: boolean;
  events?: Returned[];
  findings?: Returned[];
  records?: (Returned | { attributes: unknown })[];
  sources?: { events?: number; records?: number }[];
}

function stored(q: ReferenceQuery): Answer {
  return JSON.parse(readFileSync(join(RESULTS_DIR, resultFile(q)), "utf-8")) as Answer;
}

/** How many records an answer covers. */
function size(a: Answer): number {
  if (a.buckets) return a.buckets.reduce((sum, b) => sum + b.count, 0);
  if (a.techniques) return a.techniques.length;
  if (a.technique !== undefined) return a.technique === null ? 0 : 1;
  if (a.found !== undefined) return a.found ? 1 : 0;
  if (a.sources) return a.sources.reduce((sum, s) => sum + (s.events ?? s.records ?? 0), 0);
  return a.count!;
}

const client = await connect("sample-incident");
const { tools } = await client.listTools();
await client.close();

/** Levels are an order, and the bundles do not hold findings of each one. aws-answers.test.ts tests them all. */
const ANY_LEVEL = ["minSeverity"];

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
    values: name === "mutatingOnly" ? [true, false] : ANY_LEVEL.includes(name) ? undefined : (schema as { enum?: unknown[] }).enum,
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
  // 20261227-aws-reference-results/AC-1
  it("have their own file each", () => {
    const files = referenceQueries.map(resultFile);
    expect(new Set(files).size).toBe(files.length);
    for (const q of referenceQueries) expect(q.name).toMatch(/^[a-z0-9-]+$/);
  });

  // 20261227-aws-reference-results/AC-1, 20261227-aws-reference-results/AC-2, 20261227-aws-reference-results/AC-3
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

  // 20261227-aws-reference-results/AC-2
  it.each(bundles)("group events by every mode without a filter on %s", (bundle) => {
    const modes = parameters.find((p) => p.tool === "evidence_aggregate" && p.name === "mode")!.values!;
    expect(modes).toHaveLength(5);
    for (const mode of modes) {
      const query = { bundle, tool: "evidence_aggregate", arguments: { mode } };
      expect(referenceQueries).toContainEqual(expect.objectContaining(query));
    }
  });

  // 20261227-aws-reference-results/AC-3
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

describe("stored results (20261227-attack-catalog/AC-26, 20261227-mapping-packs/AC-19)", () => {
  // 20261227-aws-reference-results/AC-4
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

  // 20261227-aws-reference-results/AC-4
  it.each(parameters.filter((p) => NO_EFFECT[p.tool]?.includes(p.name)))(
    "show $tool $name changing nothing",
    async (parameter) => {
      for (const q of using(parameter)) expect(stored(q)).toEqual(await runWithout(q, parameter.name));
    },
  );

  // 20261227-aws-reference-results/AC-4, code-review F2
  it.each(Object.entries(CONTAINS_FIELDS).flatMap(([tool, fields]) => fields.map((field) => ({ tool, field, fields }))))(
    "show $tool contains matching on $field alone",
    ({ tool, field, fields }) => {
      const matched = referenceQueries.some((q) => {
        if (q.tool !== tool || typeof q.arguments.contains !== "string") return false;
        const needle = q.arguments.contains.toLowerCase();
        const a = stored(q);
        const records = (a.events ?? a.findings ?? a.records ?? []) as unknown as Record<string, unknown>[];
        return records.some((r) => fields.every((f) => String(r[f]).toLowerCase().includes(needle) === (f === field)));
      });
      expect(matched).toBe(true);
    },
  );

  // 20261227-aws-reference-results/AC-4, code-review F2, code-review F9
  it.each(ANY_CASE)("show %s %s ignoring upper and lower case", (tool, name) => {
    const queries = referenceQueries.filter((q) => q.tool === tool && typeof q.arguments[name] === "string");
    const sameButForCase = (a: ReferenceQuery, b: ReferenceQuery) =>
      a.bundle === b.bundle &&
      a.arguments[name] !== b.arguments[name] &&
      JSON.stringify(a.arguments).toLowerCase() === JSON.stringify(b.arguments).toLowerCase();
    const pairs = queries.flatMap((a) => queries.filter((b) => sameButForCase(a, b)).map((b) => [a, b]));
    expect(new Set(pairs.map(([a]) => a.bundle))).toEqual(new Set(bundles));
    for (const [a, b] of pairs) {
      expect(size(stored(a))).toBeGreaterThan(0);
      expect(stored(a)).toEqual(stored(b));
    }
  });

  // 20261227-aws-reference-results/AC-4
  it("are empty only where that is known to be right", () => {
    expect(referenceQueries.filter((q) => size(stored(q)) === 0).map(resultFile).sort()).toEqual(EMPTY);
  });

  // 20261227-aws-reference-results/AC-5
  it.each(bundles)("contain every record of %s", async (bundle) => {
    const backend = new LocalBundleBackend(`evidence/${bundle}`);
    const seen = new Map<string, Set<string>>();
    for (const q of referenceQueries.filter((q) => q.bundle === bundle)) {
      const a = stored(q);
      const key = q.tool === "inventory_search" ? `state ${KIND_OF[q.arguments.type as ResourceType]}` : q.tool;
      const records = seen.get(key) ?? new Set<string>();
      for (const r of [...(a.events ?? []), ...(a.findings ?? []), ...(a.records ?? [])]) {
        records.add(JSON.stringify("original" in r ? JSON.parse((await backend.getOriginal(r.original.id))!.original) : r.attributes));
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
      data_access_search: lines("s3-access.jsonl"),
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

/** Every file in a folder with its content. */
function filesIn(folder: string): Record<string, string> {
  return Object.fromEntries(
    withoutStrayFiles(readdirSync(folder, { recursive: true, encoding: "utf-8" }))
      .filter((f) => statSync(join(folder, f)).isFile())
      .sort()
      .map((f) => [f, readFileSync(join(folder, f), "utf-8")]),
  );
}

describe("comparison", () => {
  // 20261227-aws-reference-results/AC-6, 20261227-aws-reference-results/AC-7
  it("finds no difference between today's answers and the stored results (20261227-normalizer-interface/AC-15, 20261227-typed-scopes/AC-21, 20261227-sigma-import/AC-26, 20270101-okta-events-in-catalog-lookup/AC-11)", async () => {
    const differences = compare(await runQueries());
    if (differences.length) expect.fail(describeDifferences(differences));
  });

  describe("with a copy of the results", () => {
    let copy: string;
    beforeEach(() => {
      copy = mkdtempSync(join(tmpdir(), "trotline-reference-"));
      cpSync(RESULTS_DIR, copy, { recursive: true });
    });
    afterEach(() => rmSync(copy, { recursive: true, force: true }));

    // 20261227-aws-reference-results/AC-7, 20261227-aws-reference-results/AC-8, 20261227-aws-reference-results/AC-9
    it("names each changed, missing and unexpected result, and writes nothing", async () => {
      const changed = "sample-incident/evidence_search/region.json";
      const missing = "demo-incident/dns_search/combined.json";
      const unexpected = "demo-incident/dns_search/no-such-query.json";
      const text = readFileSync(join(copy, changed), "utf-8");
      writeFileSync(join(copy, changed), text.replace('"count": 5,', '"count": 6,'));
      rmSync(join(copy, missing));
      writeFileSync(join(copy, unexpected), "{}\n");
      const before = filesIn(copy);

      const differences = compare(await runQueries(), copy);

      expect(differences.map((d) => [d.kind, d.file])).toEqual([
        ["changed", changed],
        ["missing", missing],
        ["unexpected", unexpected],
      ]);
      const message = describeDifferences(differences);
      expect(message).toContain('changed: sample-incident evidence_search {"region":"us-west-2","limit":1000,"classes":["sign-in","api-activity","user-change","role-change"]}');
      const line = text.split("\n").findIndex((l) => l.includes('"count": 5,')) + 1;
      expect(message).toContain(`${RESULTS_DIR}/${changed}:${line}\n  stored:    "count": 6,\n  current:   "count": 5,`);
      expect(message).toContain(
        'missing: demo-incident dns_search {"contains":"coinmine","sourceIP":"10.40.9.23","since":"2026-11-17T23:00:00Z"}',
      );
      expect(message).toContain(`unexpected: ${RESULTS_DIR}/${unexpected}`);
      expect(filesIn(copy)).toEqual(before);
    });

    // 20261227-aws-reference-results/AC-6, 20261227-aws-reference-results/AC-7
    it("reports a changed record order", async () => {
      const file = "sample-incident/evidence_search/region.json";
      const result = JSON.parse(readFileSync(join(copy, file), "utf-8")) as { events: unknown[] };
      result.events.reverse();
      writeFileSync(join(copy, file), `${JSON.stringify(result, null, 2)}\n`);
      expect(compare(await runQueries(), copy)).toMatchObject([{ kind: "changed", file }]);
    });

    // 20261227-aws-reference-results/AC-7
    it("reports a result that only lost its end", async () => {
      const file = "sample-incident/evidence_search/region.json";
      writeFileSync(join(copy, file), readFileSync(join(copy, file), "utf-8").trimEnd());
      const differences = compare(await runQueries(), copy);
      expect(differences).toMatchObject([{ kind: "changed", file }]);
      expect(describeDifferences(differences)).toContain("stored:    (no such line)");
    });
  });

  // 20261227-aws-reference-results/AC-7
  it("reports an error answer without stopping", async () => {
    const [query] = referenceQueries;
    const answers = await runQueries();
    const [error] = (await runQueries([{ ...query, tool: "no_such_tool" }])).values();
    answers.set(resultFile(query), error);
    const differences = compare(answers);
    expect(differences).toMatchObject([{ kind: "changed", file: resultFile(query) }]);
  });

  // 20261227-aws-reference-results/AC-9, 20261227-aws-reference-results/AC-10
  it("only imports functions that read, and no live backend", () => {
    const source = readFileSync("evaluation/reference-results.ts", "utf-8");
    const imports = [...source.matchAll(/^import (.+) from "(.+)";$/gm)].map(([, names, from]) => `${from} ${names}`);
    expect(imports).toHaveLength(source.match(/\bimport\b/g)!.length);
    expect(imports.filter((i) => i.startsWith("node:"))).toEqual([
      "node:fs { existsSync, readFileSync, readdirSync }",
      "node:path { join }",
    ]);
    expect(imports.join("\n")).not.toMatch(/aws-readonly|config\.js|update-reference-results/);
  });
});

describe("answers", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  // 20261227-aws-reference-results/AC-10
  it("do not depend on the time zone or the date", async () => {
    const zone = new Date(0).getTimezoneOffset();
    vi.stubEnv("TZ", zone === -345 ? "UTC" : "Asia/Kathmandu");
    expect(new Date(0).getTimezoneOffset()).not.toBe(zone);
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2031-02-03T04:05:06Z") });
    expect(compare(await runQueries())).toEqual([]);
  });

  // 20261227-aws-reference-results/AC-10
  it("contain no path from the machine that stored them", () => {
    for (const [file, text] of Object.entries(filesIn(RESULTS_DIR))) {
      expect(text.includes(process.cwd() + sep), file).toBe(false);
      expect(text.includes(homedir() + sep), file).toBe(false);
    }
  });

  // 20261227-aws-reference-results/AC-10
  it("are refused when the evidence folder is not there", async () => {
    await expect(connect("no-such-incident" as BundleName)).rejects.toThrow("Run this from the repository root");
  });
});

describe("update command", () => {
  // 20261227-aws-reference-results/AC-11, code-review F2 of 20261229-stray-files-in-tests
  it("writes the same files again and removes leftover ones (20261229-stray-files-in-tests/AC-3)", async () => {
    const folder = mkdtempSync(join(tmpdir(), "trotline-reference-"));
    try {
      await updateReferenceResults(folder);
      writeFileSync(join(folder, "demo-incident/dns_search/leftover.json"), "{}\n");
      // The Mac file browser can leave this file. The comparison below must skip it.
      for (const stray of [".DS_Store", "demo-incident/.DS_Store"]) writeFileSync(join(folder, stray), "");
      await updateReferenceResults(folder);
      expect(filesIn(folder)).toEqual(filesIn(RESULTS_DIR));
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });

  // 20261227-aws-reference-results/AC-11, code-review F3
  it("removes every file the comparison calls unexpected", async () => {
    const folder = mkdtempSync(join(tmpdir(), "trotline-reference-"));
    try {
      const leftovers = ["leftover.json", "removed-incident/dns_search/all.json"];
      mkdirSync(join(folder, "removed-incident/dns_search"), { recursive: true });
      for (const file of leftovers) writeFileSync(join(folder, file), "{}\n");
      await updateReferenceResults(folder);
      expect(compare(await runQueries(), folder)).toEqual([]);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });

  // 20261227-aws-reference-results/AC-11: a broken tool must not replace good results with its error.
  it("writes nothing when a tool returns an error", async () => {
    const folder = mkdtempSync(join(tmpdir(), "trotline-reference-"));
    const broken = vi.spyOn(LocalBundleBackend.prototype, "searchDnsQueries").mockRejectedValue(new Error("broken on purpose"));
    try {
      await expect(updateReferenceResults(folder)).rejects.toThrow("Nothing was written");
      expect(filesIn(folder)).toEqual({});
    } finally {
      broken.mockRestore();
      rmSync(folder, { recursive: true, force: true });
    }
  });
});
