/**
 * What the neutral wording must leave as it was. Each expected value was read at 0f959d2.
 * (The phases and loop-back rules are in workflow-safeguards.test.ts, and the answers of the
 * tools are compared with the stored results in evaluation/__tests__/reference-results.test.ts.)
 *
 * Verifies: 20261227-neutral-workflow/AC-23, 20261227-neutral-workflow/AC-25, 20261227-neutral-workflow/AC-26
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { describe, expect, it } from "vitest";
import { scoreOutput } from "../../../evaluation/score.js";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { registerTools } from "../tools.js";
import { read } from "./imports.js";

const SAMPLE = fileURLToPath(new URL("../../../evidence/sample-incident", import.meta.url));

describe("the tools (20261227-neutral-workflow/AC-23)", () => {
  it("are the same ten, with the same arguments, all read-only (20261227-attack-catalog/AC-26, 20261227-mapping-packs/AC-19, 20261227-sigma-import/AC-26, 20270101-okta-events-in-catalog-lookup/AC-13)", async () => {
    const server = new McpServer({ name: "test", version: "1.0.0" });
    registerTools(server, new LocalBundleBackend(SAMPLE));
    const client = new Client({ name: "test", version: "1.0.0" });
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    await server.connect(serverSide);
    await client.connect(clientSide);
    const { tools } = await client.listTools();
    await client.close();

    const args = Object.fromEntries(tools.map(({ name, inputSchema }) => [name, Object.keys(inputSchema.properties ?? {}).sort().join(" ")]));
    expect(args).toEqual({
      list_sources: "",
      evidence_search: "actor classes contains cursor errorsOnly limit mutatingOnly operation region service since sourceIP until",
      evidence_aggregate: "actor classes contains errorsOnly limit mode mutatingOnly operation region service since sourceIP until",
      data_access_search: "contains cursor errorsOnly limit since sourceIP until",
      dns_search: "contains cursor limit since sourceIP until",
      network_search: "action contains cursor limit since sourceIP until",
      list_findings: "contains cursor limit minSeverity region resourceType type",
      inventory_search: "region selector type",
      get_original: "id",
      catalog_lookup: "event tacticId techniqueId",
    });
    for (const { name, annotations } of tools) expect(annotations, name).toMatchObject({ readOnlyHint: true, destructiveHint: false });
  });
});

describe("the report formats (20261227-neutral-workflow/AC-25)", () => {
  /** The header rows of the tables, outside and inside the blocks that show a layout. */
  const tables = (markdown: string) => markdown.split("\n").filter((line, i, lines) => /^\|[-| ]+\|$/.test(lines[i + 1] ?? "") && line.startsWith("|"));
  const sections = (markdown: string) => markdown.match(/^##+ .*$/gm) ?? [];

  it.each<[string, string[]]>([
    ["indicator-matrix.md", ["| Indicator | Type | Benign value (baseline) | Observed value | Classification | Evidence |"]],
    ["timeline.md", ["| Time (UTC) | Principal | Source IP | Event | Region | Result | Tactic | Notes |"]],
    // code-review F5
    ["technique-coverage.md", ["| Tactic | Technique (MITRE id) | Status | Evidence |"]],
  ])("%s keeps the columns of its tables", (name, headers) => {
    expect([...new Set(tables(read(`workflow/schemas/${name}`)))]).toEqual(headers);
  });

  it("triage-report.md keeps its sections, in order", () => {
    const found = sections(read("workflow/schemas/triage-report.md")).map((heading) => heading.replace(/^## (TTC \/ MITRE coverage|Technique coverage \(MITRE ATT&CK\))$/, "## <coverage>"));
    expect(found).toEqual([
      "## Structure", "## Verdict", "## Summary", "## Affected accounts and resources", "## Evidence scope", "## Indicators of compromise", "## <coverage>",
      "## Timeline", "## Root cause", "## Visibility gaps", "## Remediation", "### Immediate (stop active access)", "### Short-term (close the gap)",
      "### Long-term (prevent recurrence)", "## Rules",
    ]);
  });

  it.each<[string, (score: ReturnType<typeof scoreOutput>) => void]>([
    ["good", (score) => expect(score).toMatchObject({ pass: true, overall: 100 })],
    ["weak", (score) => expect(score.pass).toBe(false)],
  ])("the %s sample report scores as before", (name, check) => {
    const key = JSON.parse(read("evaluation/answer-keys/sample-incident.json"));
    check(scoreOutput(key, read(`evaluation/samples/sample-incident-${name}.md`)));
  });
});

describe("the dependencies (20261227-neutral-workflow/AC-26)", () => {
  // That no connection is opened while the tools answer is in offline.test.ts.
  it("has no new package", () => {
    // yaml is for npm run catalog:suggest only (20261227-sigma-import, ADR-0001). The server does not load it.
    const { dependencies, devDependencies } = JSON.parse(readFileSync(fileURLToPath(new URL("../../../package.json", import.meta.url)), "utf8"));
    expect(Object.keys(dependencies)).toEqual(["@modelcontextprotocol/sdk"]);
    expect(Object.keys(devDependencies)).toEqual(["@types/node", "typescript", "vitest", "yaml"]);
  });
});
