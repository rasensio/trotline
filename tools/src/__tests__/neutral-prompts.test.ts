/** The prompts and the documents name the tools, filters and fields that exist, and none that is gone. */

import { beforeAll, describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { registerTools } from "../tools.js";
import type { Json } from "./aws-convert.js";
import { read } from "./imports.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-neutral-tools/AC-${n}`).join(", ");
const SAMPLE = fileURLToPath(new URL("../../../evidence/sample-incident", import.meta.url));

const PROMPTS = ["workflow/system-prompt.md", "adapters/claude-code/prompt-preamble.md", "adapters/claude-code/prompt.md"];
const DOCUMENTS = ["README.md", "docs/ARCHITECTURE.md", "workflow/README.md", "docs/product/manual.html"];

/** Never used for anything else, so they are refused anywhere. */
const GONE = [
  "query_state", "s3_access_search", "eventName", "eventSource", "sourceIPAddress", "awsRegion",
  "iam-users", "iam-access-keys", "iam-roles", "ec2-instances", "s3-buckets",
];
/** Also an ordinary English word: only as code, or as something to group by. */
const PRINCIPAL = /`principal`|\bby\s+(?:[\w ]+,\s*)*principal\b|\bmode[^.\n]{0,20}principal\b/;

const goneIn = (text: string) => [...GONE.filter((name) => text.includes(name)), ...(PRINCIPAL.test(text) ? ["principal"] : [])];

/** Every name in the text that has the form of a tool. */
const toolsIn = (text: string) => [
  ...new Set([
    ...[...text.matchAll(/mcp__sec_tools__([a-z0-9_]+)/g)].map(([, name]) => name),
    ...[...text.matchAll(/\b(?!mcp__)[a-z0-9]+(?:_[a-z0-9]+)*_(?:search|aggregate|findings|original|lookup|state)\b/g)].map(([name]) => name),
  ]),
].sort();

let tools: Json[];
beforeAll(async () => {
  const server = new McpServer({ name: "prompts", version: "1.0.0" });
  registerTools(server, new LocalBundleBackend(SAMPLE));
  const client = new Client({ name: "prompts", version: "1.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  await client.connect(clientSide);
  tools = (await client.listTools()).tools;
  await client.close();
});

// 20261227-neutral-tools/AC-20
describe.each([...PROMPTS.map((file) => [file, ac(20)]), ...DOCUMENTS.map((file) => [file, ac(22)])])("%s", (file, criterion) => {
  it(`names every tool, and no other (${criterion})`, () => {
    expect(toolsIn(read(file))).toEqual(tools.map(({ name }) => name).sort());
  });

  it(`names no tool, filter, field or kind that is gone (${criterion})`, () => {
    // The schemas in the generated prompt have a type of indicator called `principal`.
    expect(goneIn(read(file).split("\n# Reference files\n")[0])).toEqual([]);
    expect(GONE.filter((name) => read(file).includes(name))).toEqual([]);
  });
});

describe("the prompts", () => {
  it.each(PROMPTS)(`say that one search by actor covers several logs: %s (${ac(20)})`, (file) => {
    expect(read(file).replace(/\s+/g, " ")).toContain("by `actor` covers sign-ins, API calls and data access at once.");
  });

  it(`name the filters, grouping modes and types that exist (${ac(20)})`, () => {
    const prompt = read("workflow/system-prompt.md").replace(/\s+/g, " ");
    const { properties } = tools.find(({ name }) => name === "evidence_aggregate")!.inputSchema;
    const grouped = /count events grouped by ([^.]+)\./.exec(prompt)![1].split(/, (?:or )?/);
    expect(grouped.sort()).toEqual([...properties.mode.enum].sort());
    const types = /resource\/identity state by type: ([^.]+)\./.exec(prompt)![1];
    expect([...types.matchAll(/`([^`]+)`/g)].map(([, name]) => name)).toEqual(tools.find(({ name }) => name === "inventory_search")!.inputSchema.properties.type.enum);
  });
});

describe("the check", () => {
  it.each([...GONE, "`principal`", "grouped by operation, principal, or region", "events by principal, IP", "with mode principal"])(`finds %s (${ac(20)})`, (planted) => {
    expect(goneIn(`Use ${planted} here.`)).toHaveLength(1);
  });

  it("allows the word in a sentence, and finds a tool that does not exist", () => {
    expect(goneIn("Look for anomalous principals. For each access key or principal, search.")).toEqual([]);
    expect(toolsIn("Call `mcp__sec_tools__old_tool` and iam_search.")).toEqual(["iam_search", "old_tool"]);
  });
});
