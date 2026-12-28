/** The `limit` values in the prompt keep an answer short enough for Claude Code to show it. */

import { describe, expect, it } from "vitest";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { registerTools } from "../tools.js";
import { read } from "./imports.js";

const SAMPLE = fileURLToPath(new URL("../../../evidence/sample-incident", import.meta.url));
const SHOWN = 50_000;

function limitInPrompt(tool: string): number {
  const row = read("adapters/claude-code/prompt.md").match(new RegExp(`\\| \`mcp__sec_tools__${tool}\` \\| (\\d+) \\|`));
  if (!row) throw new Error(`The prompt gives no limit for ${tool}`);
  return Number(row[1]);
}

async function answerSize(bundle: string, name: string, args: Record<string, unknown>): Promise<number> {
  const server = new McpServer({ name: "answer-size", version: "1.0.0" });
  registerTools(server, new LocalBundleBackend(bundle));
  const client = new Client({ name: "answer-size", version: "1.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  await client.connect(clientSide);
  try {
    const result = await client.callTool({ name, arguments: args });
    expect(result.isError).toBeFalsy();
    return (result.content as { text: string }[])[0].text.length;
  } finally {
    await client.close();
  }
}

describe("the limit of dns_search in the prompt", () => {
  // "s3" gives some of the longest answers in the sample, because S3 names resolve to many addresses.
  it("keeps an answer with gaps and `coverage` short enough (code-review F4, 20261227-evidence-honesty)", async () => {
    const bundle = mkdtempSync(join(tmpdir(), "answer-size-"));
    try {
      cpSync(SAMPLE, bundle, { recursive: true });
      const file = join(bundle, "dns-queries.jsonl");
      const withGaps = readFileSync(file, "utf8")
        .trim()
        .split("\n")
        .map((line) => JSON.stringify({ ...JSON.parse(line), srcaddr: null, rcode: null }));
      writeFileSync(file, [...withGaps, "{broken"].join("\n"));
      expect(await answerSize(bundle, "dns_search", { contains: "s3", limit: limitInPrompt("dns_search") })).toBeLessThan(SHOWN);
    } finally {
      rmSync(bundle, { recursive: true, force: true });
    }
  });
});
