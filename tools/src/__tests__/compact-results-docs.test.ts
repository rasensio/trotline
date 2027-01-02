/**
 * What a client and a reader are told about compact and cut results
 * (20261227-compact-results/AC-15, 20261227-compact-results/AC-16). That no tool names a vendor is
 * checked in `neutral-tools.test.ts`, and that the mapping document has a row for each returned
 * field, and no other, in `ocsf-mapping.test.ts`.
 */

import { beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { DEFAULT_LIMIT } from "../paging.js";
import { leftOutId, MAX_VALUE } from "../shorten.js";
import { registerTools } from "../tools.js";
import type { Json } from "./aws-convert.js";

const read = (path: string) => readFileSync(fileURLToPath(new URL(`../../../${path}`, import.meta.url)), "utf8");
const SEARCH_TOOLS = ["evidence_search", "list_findings", "dns_search", "network_search", "data_access_search"];
/** The old field: as code, or in words. */
const RAW = /`(?:[\w.[\]]+\.)?raw(?:\.[\w.]+)?`|\braw\b/i;

let tools: Json[];
beforeAll(async () => {
  const server = new McpServer({ name: "test", version: "1.0.0" });
  registerTools(server, new LocalBundleBackend(fileURLToPath(new URL("../../../evidence/sample-incident", import.meta.url))));
  const client = new Client({ name: "test", version: "1.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  await client.connect(clientSide);
  tools = (await client.listTools()).tools;
  await client.close();
});

describe("the descriptions of the tools (20261227-compact-results/AC-15)", () => {
  it.each(SEARCH_TOOLS)("of %s explains the left-out fields, the number of matches, the cursor and the default", (name) => {
    const tool = tools.find((each) => each.name === name)!;
    const said = ["`notShown`", "`notShownMore`", "`secretsNotShown`", "get_original", "`part`", "`matched`", "`cursor`", "A result without `part` holds every match."];
    expect(said.filter((text) => !tool.description.includes(text))).toEqual([]);
    expect(tool.inputSchema.properties.limit.description).toContain(`default ${DEFAULT_LIMIT}`);
    expect(tool.inputSchema.properties.cursor.description).toContain("`part`");
  });

  it.each(SEARCH_TOOLS)("of %s explains a shortened value (20270101-very-long-values/AC-7)", (name) => {
    const { description } = tools.find((each) => each.name === name)!;
    for (const text of [
      "A very long value is shortened: `shortened` names the field and gives the full length, and only this list proves it.",
      "The shown part is not a value for an exact filter; filters compare with the whole value.",
      "A scope ID that is too long is left out whole, as `scope.id`. get_original returns the whole record.",
      "and in the part of a shortened value that is left out",
    ]) expect(description).toContain(text);
  });

  it("do not say so for a tool that shortens nothing (20270101-very-long-values/AC-7)", () => {
    const others = tools.filter(({ name }) => !SEARCH_TOOLS.includes(name));
    expect(others.length).toBeGreaterThan(0);
    expect(others.filter(({ description }) => description.includes("shortened")).map(({ name }) => name)).toEqual([]);
  });

  it("do not mention `raw`", () => {
    expect(tools.filter((tool) => RAW.test(JSON.stringify(tool))).map((tool) => tool.name)).toEqual([]);
  });
});

/** The text under a heading, up to the next heading of the same or a higher level. */
function section(path: string, heading: string): string {
  const level = heading.indexOf(" ");
  const [, rest] = `\n${read(path)}`.split(`\n${heading}\n`);
  expect(rest, `${path} has no "${heading}"`).toBeDefined();
  return rest.split(new RegExp(`\\n#{1,${level}} `))[0];
}

describe("the documents (20261227-compact-results/AC-16)", () => {
  it("list the changed answers where results would differ", () => {
    const differ = section("docs/ocsf-aws-mapping.md", "## Where results would differ from today");
    expect(differ).toContain("### Answers that changed to be compact");
    const changed = section("docs/ocsf-aws-mapping.md", "### Answers that changed to be compact");
    for (const text of ["`raw` is gone", "`notShown`", "`notShownMore`", "`secretsNotShown`", "`signInResult`", "`part`", `At most ${DEFAULT_LIMIT} events`]) {
      expect(changed).toContain(text);
    }
  });

  it("do not list `raw` as a returned field", () => {
    expect(read("docs/ocsf-aws-mapping.md").match(/^\| `(?:events|findings|records)\[\]\.raw\b/gm)).toBeNull();
  });

  it("say what is true about large results", () => {
    const large = read("adapters/claude-code/README.md").split("- **Large results.**")[1]?.split(/\n(?:- |\n|#)/)[0];
    expect(large?.replace(/\s+/g, " ")).toContain(`come in parts of ${DEFAULT_LIMIT} events`);
    const compact = section("docs/ARCHITECTURE.md", "## Compact results");
    for (const text of ["`notShown`", "`part`", "cursor", `\`limit\` is ${DEFAULT_LIMIT} unless`]) expect(compact).toContain(text);
  });
});

describe("the documents about a shortened value (20270101-very-long-values/AC-10)", () => {
  const limit = MAX_VALUE.toLocaleString("en-US");
  const folded = (...of: Parameters<typeof section>) => section(...of).replace(/\s+/g, " ");

  it("describe the limit, and when a lower `limit` helps", () => {
    const compact = folded("docs/ARCHITECTURE.md", "## Compact results");
    for (const text of [
      `shows a value of up to ${limit} characters whole`, "`shortened` names the field and the full length", "is left out whole", "filters, order and groups use the whole value",
      "When many are each a little long, the agent asks again with a lower `limit`. One value cannot make an answer too long",
    ]) expect(compact).toContain(text);
    expect(compact).not.toContain("can be longer. Then the agent asks again");
  });

  it("give the exact rule", () => {
    const rule = folded("docs/ocsf-aws-mapping.md", "## What an event leaves out");
    for (const text of [
      `whole up to ${limit} characters`, "`[shortened] `", `together at most ${limit} characters`, `\`${leftOutId(0).replace("0", "<n>")}\``, "`field` is `scope.id`",
      "Only this list proves that a value was shortened", "and in the left-out part of a shortened value",
    ]) expect(rule).toContain(text);
    expect(section("docs/ocsf-aws-mapping.md", "### Answers that changed to be compact")).toContain(`A value of more than ${limit} characters`);
  });

  it("say the same in the README of the adapter (code-review F6)", () => {
    const large = read("adapters/claude-code/README.md").replace(/\s+/g, " ");
    expect(large).toContain("A very long value is shortened, but many events that are each a little long may still not fit");
    expect(large).not.toContain("Longer events may not.");
  });

  it("say that the shown part of `recipientAccountId` is no ID (code-review F3)", () => {
    expect(folded("docs/ocsf-aws-mapping.md", "## What an event leaves out")).toContain("so its shown part is not an account ID");
  });

  it("say that `secretsNotShown` covers the left-out part", () => {
    expect(folded("docs/ARCHITECTURE.md", "## Hiding secrets")).toContain("the same for the part of a shortened value that is left out");
    expect(folded("README.md", "### Hidden secrets")).toContain("or the part of a very long value that holds it, `secretsNotShown` names its kind");
  });
});
