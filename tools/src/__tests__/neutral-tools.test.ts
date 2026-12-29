/** No tool names a vendor or a product of one, so that each tool can search the logs of any vendor. */

import { beforeAll, describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { registerTools } from "../tools.js";
import type { Json } from "./aws-convert.js";
import { LONG, SHORT, vendorsIn } from "./vendor-names.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-neutral-tools/AC-${n}`).join(", ");
const SAMPLE = fileURLToPath(new URL("../../../evidence/sample-incident", import.meta.url));

/** Every text of a schema that a client reads: names and descriptions of filters, and the values they accept. */
function textsOf(schema: Json, where: string): [where: string, text: string][] {
  const own: [string, string][] = [];
  for (const key of ["title", "description", "const", "default", "pattern"]) {
    if (typeof schema[key] === "string") own.push([`${where} ${key}`, schema[key]]);
  }
  for (const value of [...(schema.enum ?? []), ...(schema.examples ?? [])]) own.push([`${where} value`, String(value)]);
  for (const [name, inner] of Object.entries((schema.properties ?? {}) as Record<string, Json>)) {
    own.push([`${where} filter`, name], ...textsOf(inner, `${where}.${name}`));
  }
  const inside = [schema.items, ...(schema.anyOf ?? []), ...(schema.oneOf ?? []), ...(schema.allOf ?? [])];
  return [...own, ...inside.filter((inner) => inner && typeof inner === "object").flatMap((inner) => textsOf(inner, where))];
}

const problems = (tools: Json[]): string[] =>
  tools
    .flatMap((tool): [string, string][] => [
      [`${tool.name} name`, tool.name],
      [`${tool.name} title`, tool.title ?? ""],
      [`${tool.name} title`, tool.annotations?.title ?? ""],
      [`${tool.name} description`, tool.description ?? ""],
      ...textsOf(tool.inputSchema, tool.name),
    ])
    .flatMap(([where, text]) => vendorsIn(text).map((name) => `${where}: ${name}`));

let tools: Json[];
beforeAll(async () => {
  const server = new McpServer({ name: "neutral", version: "1.0.0" });
  registerTools(server, new LocalBundleBackend(SAMPLE));
  const client = new Client({ name: "neutral", version: "1.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  await client.connect(clientSide);
  tools = (await client.listTools()).tools;
  await client.close();
});

// 20261227-neutral-tools/AC-2
describe("the tools, as a client gets them", () => {
  it(`are these ten (${ac(1)}, 20261227-host-adapters/AC-12)`, () => {
    expect(tools.map(({ name }) => name).sort()).toEqual([
      "catalog_lookup", "data_access_search", "dns_search", "evidence_aggregate", "evidence_search",
      "get_original", "inventory_search", "list_findings", "list_sources", "network_search",
    ]);
  });

  it(`name no vendor and no product of one (${ac(2)})`, () => {
    expect(problems(tools)).toEqual([]);
  });
});

describe("the check for names of vendors", () => {
  const PLACES: [place: string, plant: (tool: Json, name: string) => void][] = [
    ["name", (tool, name) => (tool.name = `${name}_search`)],
    ["title", (tool, name) => (tool.title += ` of ${name}`)],
    ["description", (tool, name) => (tool.description += ` Reads ${name}.`)],
    ["filter name", (tool, name) => (tool.inputSchema.properties[`${name}_id`] = { type: "string" })],
    ["filter description", (tool, name) => (tool.inputSchema.properties.since.description += `, as in ${name}`)],
    // Inside a list, as deep as a value can be today.
    ["accepted value", (tool, name) => tool.inputSchema.properties.classes.items.enum.push(`${name}-event`)],
  ];

  it.each(PLACES)(`finds each name in the %s (${ac(2)})`, (_place, plant) => {
    for (const name of [...LONG, ...SHORT]) {
      const copy = structuredClone(tools);
      plant(copy.find((tool) => tool.name === "evidence_search")!, name);
      const found = problems(copy);
      expect(found, name).toHaveLength(1);
      expect(found[0]).toMatch(new RegExp(`: ${name}$`));
    }
  });

  it.each([
    ["awsRegion", "AWS"], ["s3_access", "S3"], ["S3Bucket", "S3"], ["IAMUser", "IAM"], ["listEC2Instances", "EC2"], ["VPCs of vpc-1", "VPC"],
    ["CloudTrail", "Cloud Trail"], ["cloud-trail", "Cloud Trail"], ["guard_duty", "Guard Duty"], ["Route53", "Route 53"], ["ElasticSearch", "Elastic"],
  ])(`finds the name in %s (${ac(2)})`, (text, name) => {
    expect(vendorsIn(text)).toEqual([name]);
  });

  it.each([["central entrance"], ["CreateAccessKey"], ["laws of flaws"], ["ACCEPT or REJECT"], ["the first of 53 routes"]])("does not find one in %s", (text) => {
    expect(vendorsIn(text)).toEqual([]);
  });

  it(`covers at least the names in the requirement (${ac(2)})`, () => {
    for (const name of ["AWS", "Amazon", "CloudTrail", "GuardDuty", "Route 53", "VPC", "S3", "EC2", "IAM", "Okta", "Microsoft", "Azure", "Entra", "Google", "Elastic"]) {
      expect(vendorsIn(name), name).toHaveLength(1);
    }
  });
});
