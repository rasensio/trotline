/**
 * Runs the reference queries and compares the answers with the stored results.
 *
 * This file only reads. The one command that writes stored results is
 * update-reference-results.ts. See "Reference results" in README.md.
 */

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { LocalBundleBackend } from "../tools/src/backends/local-bundle.js";
import { registerTools } from "../tools/src/tools.js";
import { referenceQueries, type BundleName, type ReferenceQuery } from "./reference-queries.js";

/** Relative to the repository root, like the bundle path that appears in every answer. */
export const RESULTS_DIR = "evaluation/reference-results";

const MAX_LINE = 200;

export interface Difference {
  kind: "changed" | "missing" | "unexpected";
  /** Relative to the results folder. */
  file: string;
  /** Absent for "unexpected". */
  query?: ReferenceQuery;
  /** First differing line, for "changed". */
  line?: number;
  /** That line in the stored result. Absent when the stored result ends before it. */
  stored?: string;
  /** That line now. Absent when the current answer ends before it. */
  current?: string;
}

export function resultFile(q: ReferenceQuery): string {
  return `${q.bundle}/${q.tool}/${q.name}.json`;
}

/** Connect an MCP client to a server for one bundle, in this process. */
export async function connect(bundle: BundleName): Promise<Client> {
  const bundlePath = `evidence/${bundle}`;
  // The backend treats missing files as empty, so a wrong folder must fail here.
  if (!existsSync(bundlePath)) {
    throw new Error(`${bundlePath} not found. Run this from the repository root.`);
  }
  const server = new McpServer({ name: "reference-results", version: "1.0.0" });
  registerTools(server, new LocalBundleBackend(bundlePath));
  const client = new Client({ name: "reference-results", version: "1.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  await client.connect(clientSide);
  return client;
}

/**
 * The text a client receives. An error, or any answer that is not exactly one text
 * item, is returned whole as JSON, so that it shows up as a difference.
 */
async function answer(client: Client, q: ReferenceQuery): Promise<string> {
  const result = await client.callTool({ name: q.tool, arguments: q.arguments });
  const content = result.content as { type: string; text?: string }[];
  const isPlainText =
    Object.keys(result).join() === "content" &&
    content.length === 1 &&
    Object.keys(content[0]).sort().join() === "text,type";
  return isPlainText ? content[0].text! : JSON.stringify(result, null, 2);
}

/** Run the queries against the current code. Returns result file -> answer. */
export async function runQueries(queries: ReferenceQuery[] = referenceQueries): Promise<Map<string, string>> {
  const answers = new Map<string, string>();
  for (const bundle of new Set(queries.map((q) => q.bundle))) {
    const client = await connect(bundle);
    for (const q of queries.filter((q) => q.bundle === bundle)) {
      answers.set(resultFile(q), await answer(client, q));
    }
    await client.close();
  }
  return answers;
}

/** Compare answers to the reference queries with the stored results. */
export function compare(current: Map<string, string>, resultsDir: string = RESULTS_DIR): Difference[] {
  const differences: Difference[] = [];
  const expected = new Set<string>();
  for (const query of referenceQueries) {
    const file = resultFile(query);
    expected.add(file);
    const path = join(resultsDir, file);
    if (!existsSync(path)) {
      differences.push({ kind: "missing", file, query });
      continue;
    }
    const stored = readFileSync(path, "utf-8");
    const now = `${current.get(file)}\n`;
    if (stored === now) continue;
    const storedLines = stored.split("\n");
    const currentLines = now.split("\n");
    let i = 0;
    while (storedLines[i] === currentLines[i]) i++;
    differences.push({
      kind: "changed",
      file,
      query,
      line: i + 1,
      stored: storedLines[i],
      current: currentLines[i],
    });
  }
  if (existsSync(resultsDir)) {
    for (const entry of readdirSync(resultsDir, { recursive: true, encoding: "utf-8" }).sort()) {
      if (entry.endsWith(".json") && !expected.has(entry)) {
        differences.push({ kind: "unexpected", file: entry });
      }
    }
  }
  return differences;
}

/** Explain each difference: which query it belongs to and where it starts. */
export function describeDifferences(differences: Difference[]): string {
  const show = (line: string | undefined) => (line === undefined ? "(no such line)" : line.trim().slice(0, MAX_LINE));
  const entries = differences.map((d) => {
    const path = `${RESULTS_DIR}/${d.file}`;
    if (!d.query) return `${d.kind}: ${path}\n  No reference query matches this file.`;
    const heading = `${d.kind}: ${d.query.bundle} ${d.query.tool} ${JSON.stringify(d.query.arguments)}`;
    if (d.kind === "missing") return `${heading}\n  ${path}`;
    return `${heading}\n  ${path}:${d.line}\n  stored:    ${show(d.stored)}\n  current:   ${show(d.current)}`;
  });
  return [...entries, 'See "Reference results" in evaluation/README.md.'].join("\n\n");
}
