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
    ...[...text.matchAll(/\b(?!mcp__)[a-z0-9]+(?:_[a-z0-9]+)*_(?:search|aggregate|findings|original|lookup|state|sources)\b/g)].map(([name]) => name),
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

// 20261227-neutral-tools/AC-28
describe.each([...PROMPTS.map((file) => [file, ac(28)]), ...DOCUMENTS.map((file) => [file, ac(22)])])("%s", (file, criterion) => {
  it(`names every tool, and no other (${criterion})`, () => {
    expect(toolsIn(read(file))).toEqual(tools.map(({ name }) => name).sort());
  });

  it(`names no tool, filter, field or kind that is gone (${criterion})`, () => {
    // The schemas in the generated prompt have a type of indicator called `principal`.
    expect(goneIn(read(file).split("\n# Reference files\n")[0])).toEqual([]);
    expect(GONE.filter((name) => read(file).includes(name))).toEqual([]);
  });
});

describe("the full tool names in the preamble (20261227-host-adapters/AC-3)", () => {
  const FILE = "adapters/claude-code/prompt-preamble.md";
  /** The agent calls a tool by this name, so a name without the prefix does not count. */
  const fullNamesIn = (text: string) => [...new Set(text.match(/\bmcp__sec_tools__[a-z0-9_]+/g))].sort();
  const expected = () => tools.map(({ name }) => `mcp__sec_tools__${name}`).sort();

  it("are those of the server", () => {
    expect(fullNamesIn(read(FILE))).toEqual(expected());
  });

  it.each([
    ["has no prefix", "`dns_search`", (names: string[]) => names.filter((name) => name !== "mcp__sec_tools__dns_search")],
    ["is no tool", "`mcp__sec_tools__dns_search`, `mcp__sec_tools__new_tool`", (names: string[]) => [...names, "mcp__sec_tools__new_tool"].sort()],
  ])("differ when one %s", (_name, planted, found) => {
    const text = read(FILE).replaceAll("`mcp__sec_tools__dns_search`", planted);
    expect(text).not.toBe(read(FILE));
    expect(fullNamesIn(text)).toEqual(found(expected()));
    expect(fullNamesIn(text)).not.toEqual(expected());
  });
});

describe("the prompts", () => {
  it.each(PROMPTS)(`say that one search by actor covers several logs: %s (${ac(28)})`, (file) => {
    expect(read(file).replace(/\s+/g, " ")).toContain("by `actor` covers sign-ins, API calls and data access at once.");
  });

  it(`name the filters, grouping modes and types that exist (${ac(28)})`, () => {
    const prompt = read("workflow/system-prompt.md").replace(/\s+/g, " ");
    const { properties } = tools.find(({ name }) => name === "evidence_aggregate")!.inputSchema;
    const grouped = /count events grouped by ([^.]+)\./.exec(prompt)![1].split(/, (?:or )?/);
    expect(grouped.sort()).toEqual([...properties.mode.enum].sort());
    const types = /resource\/identity state by type: ([^.]+)\./.exec(prompt)![1];
    expect([...types.matchAll(/`([^`]+)`/g)].map(([, name]) => name)).toEqual(tools.find(({ name }) => name === "inventory_search")!.inputSchema.properties.type.enum);
  });
});

const plain = (text: string) => text.replace(/\s+/g, " ");

/** The text under a heading, up to the next one of the same or a higher level. */
function section(markdown: string, heading: string): string {
  const [, rest = ""] = markdown.split(`\n${heading}\n`);
  return plain(rest.split(new RegExp(`^#{1,${heading.indexOf(" ")}} `, "m"))[0]);
}

const [SYSTEM, PREAMBLE, GENERATED] = PROMPTS;
type Point = [point: string, file: string, heading: string, phrase: string];
/** What the agent has to know about the two event tools. The tests read the wording; they do not show that a model follows it. */
const POINTS: Point[] = [
  ["a search covers every class", SYSTEM, "## Tools", "`evidence_search` — search every class of event at once:"],
  ["classes is a filter", SYSTEM, "## Tools", "Filter by time window, `classes`, operation,"],
  ["a count covers the same", SYSTEM, "## Tools", "It covers the same classes as `evidence_search` and has the same filters."],
  ["classes limits both", SYSTEM, "## Tools", "`evidence_search` and `evidence_aggregate` search several logs at once: - `classes` limits them to some classes of event."],
  ["a count is over all classes", SYSTEM, "## Tools", "Without it they cover every class, so a count is not a count of API calls alone."],
  ["searched", SYSTEM, "## Tools", "`searched` names each source that the answer covers."],
  ["notSearched", SYSTEM, "## Tools", "`notSearched` names each class that you asked for and that was left out, because it lacks a filter you used or the field to group by."],
  ["a class left out is not covered", SYSTEM, "## Tools", "The answer says nothing about that class."],
  ["one action in two logs", SYSTEM, "## Tools", "Two logs can record the same action. Then a search returns both records, and a group counts both."],
  ["sources splits a group", SYSTEM, "## Tools", "`sources` in a group splits its count by source."],
  ["two records are not two actions", SYSTEM, "## Tools", "Do not report them as two actions."],
  ["coverage is a list", SYSTEM, "## Tools", "In `evidence_search` and `evidence_aggregate`, `coverage` is a list with an entry for each searched source that has such records."],
  ["no entry in coverage", SYSTEM, "## Tools", "In `evidence_search` and `evidence_aggregate`, the same holds for each source in `searched` that has no entry in `coverage`."],
  ["scopes of the searched sources only", SYSTEM, "## Evidence scope", "`evidence_search` and `evidence_aggregate` list only the scopes of the sources in `searched`, because `classes` or another filter can leave a source out."],
  ["the scopes of all evidence", SYSTEM, "### Phase 1 — Case Intake", "Call `evidence_search` with this `limit` and no filter, so that it leaves no source out."],
  ["sizing a search", PREAMBLE, "# Operational context (Claude Code)", "Use `mcp__sec_tools__evidence_aggregate` to size `mcp__sec_tools__evidence_search` queries first, with the same filters; `notSearched` names the classes that its count leaves out."],
];

// code-review F6 of 20261227-neutral-tools
describe(`what the prompts say about the two event tools (${ac(28)})`, () => {
  // The preamble starts with its heading.
  const holds = (text: string, [, , heading, phrase]: Point) => section(`\n${text}`, heading).includes(phrase);

  it.each(POINTS)("%s", (...point) => {
    const [, file, heading, phrase] = point;
    expect(holds(read(file), point)).toBe(true);
    // The generated prompt is what the agent reads.
    expect(holds(read(GENERATED), point)).toBe(true);

    const words = phrase.split(" ").map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const lost = read(file).replace(new RegExp(words.join("\\s+")), "");
    expect(section(`\n${lost}`, heading)).not.toBe("");
    expect(holds(lost, point)).toBe(false);
  });

  it("names the classes that the filter accepts", () => {
    const named = /search every class of event at once: ([^.]+)\./.exec(plain(read(SYSTEM)))![1];
    for (const name of ["evidence_search", "evidence_aggregate"]) {
      const { classes } = tools.find((tool) => tool.name === name)!.inputSchema.properties;
      expect([...named.matchAll(/`([^`]+)`/g)].map(([, value]) => value)).toEqual(classes.items.enum);
    }
  });
});

const EVENT_TOOL = /\bevidence_(?:search|aggregate)\b|__evidence_(?:search|aggregate)\b/;
const CLOUDTRAIL = /cloud[\s-]*trail/i;

/** Sentences that name an event tool and CloudTrail together, and list entries of an event tool that name CloudTrail. */
function cloudTrailSearchesIn(markdown: string): string[] {
  const blocks = markdown.split(/\n\s*\n|\n(?=\s*(?:[-*]|\d+\.)\s|\s*\||#)/).map((block) => plain(block).trim());
  return blocks.flatMap((block) => {
    if (/^[-*] `(?:mcp__sec_tools__)?evidence_(?:search|aggregate)`/.test(block)) return CLOUDTRAIL.test(block) ? [block] : [];
    const sentences = block.split(/(?<=[.!?])(?<!e\.g\.|i\.e\.)\s+/);
    return sentences.filter((sentence) => EVENT_TOOL.test(sentence) && CLOUDTRAIL.test(sentence));
  });
}

// code-review F6 of 20261227-neutral-tools
describe(`no prompt calls an event tool a CloudTrail search (${ac(28)})`, () => {
  it.each(PROMPTS)("%s", (file) => {
    expect(cloudTrailSearchesIn(read(file))).toEqual([]);
  });

  /** Each puts a wrong sentence where a right one stands today. */
  const OLD: [string, RegExp, string][] = [
    ["the old entry", /search every class of event at once:[^.]+\./, "search CloudTrail events (management and data events)."],
    ["a second sentence in an entry", /It covers the same classes as `evidence_search` and has the same\s+filters\./, "It counts CloudTrail\n  events only."],
    ["a sentence elsewhere", /Call\s+`evidence_search` with this `limit` and no filter,/, "Search CloudTrail (e.g. with\n  `evidence_search`) with no filter,"],
  ];
  const SIZE: [string, RegExp, string] = ["the old sentence", /to size `mcp__sec_tools__evidence_search` queries\s+first/, "to size CloudTrail queries first"];
  it.each([
    ...[SYSTEM, GENERATED].flatMap((file) => OLD.map((old) => [file, ...old] as const)),
    ...[PREAMBLE, GENERATED].map((file) => [file, ...SIZE] as const),
  ])("finds one that is put back in %s: %s", (file, _name, right, wrong) => {
    const planted = read(file).replace(right, wrong);
    expect(planted).not.toBe(read(file));
    expect(cloudTrailSearchesIn(planted)).toHaveLength(1);
  });

  it("allows sentences about CloudTrail as a log", () => {
    expect(cloudTrailSearchesIn("Call `evidence_search`. CloudTrail search is the primary evidence source.")).toEqual([]);
  });
});

describe("the check", () => {
  it.each([...GONE, "`principal`", "grouped by operation, principal, or region", "events by principal, IP", "with mode principal"])(`finds %s (${ac(28)})`, (planted) => {
    expect(goneIn(`Use ${planted} here.`)).toHaveLength(1);
  });

  it("allows the word in a sentence, and finds a tool that does not exist", () => {
    expect(goneIn("Look for anomalous principals. For each access key or principal, search.")).toEqual([]);
    expect(toolsIn("Call `mcp__sec_tools__old_tool` and iam_search.")).toEqual(["iam_search", "old_tool"]);
  });
});
