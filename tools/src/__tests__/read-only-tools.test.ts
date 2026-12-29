/**
 * Every tool that the server registers is marked as read-only, as a client sees it.
 *
 * Verifies: 20261227-read-only-and-injection-tests/AC-1, 20261227-read-only-and-injection-tests/AC-2
 * 20261227-read-only-and-injection-tests/AC-23
 */

import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { describe, expect, it } from "vitest";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { registerTools } from "../tools.js";

const SAMPLE = fileURLToPath(new URL("../../../evidence/sample-incident", import.meta.url));

/** The tools that a client is not told are read-only, by name. */
function notReadOnly(tools: Tool[]): string[] {
  return tools.filter(({ annotations }) => annotations?.readOnlyHint !== true || annotations.destructiveHint !== false).map(({ name }) => name);
}

/** The list that a client gets from the server, with the tools that `plant` adds. */
async function listed(plant?: (server: McpServer) => void): Promise<Tool[]> {
  const server = new McpServer({ name: "read-only-tools", version: "1.0.0" });
  registerTools(server, new LocalBundleBackend(SAMPLE));
  plant?.(server);
  const client = new Client({ name: "read-only-tools", version: "1.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  await client.connect(clientSide);
  try {
    return (await client.listTools()).tools;
  } finally {
    await client.close();
  }
}

describe("the marks of the tools", () => {
  it("say that every tool only reads (20261227-read-only-and-injection-tests/AC-1)", async () => {
    const tools = await listed();
    // Guards against passing on an empty list.
    expect(tools).toHaveLength(10);
    expect(notReadOnly(tools)).toEqual([]);
  });

  it("are missed for each planted tool without them (20261227-read-only-and-injection-tests/AC-2)", async () => {
    const answer = async () => ({ content: [] });
    const tools = await listed((server) => {
      server.registerTool("no_marks", {}, answer);
      server.registerTool("not_read_only", { annotations: { readOnlyHint: false, destructiveHint: false } }, answer);
      server.registerTool("destructive", { annotations: { readOnlyHint: true, destructiveHint: true } }, answer);
    });
    expect(tools).toHaveLength(13);
    expect(notReadOnly(tools)).toEqual(["no_marks", "not_read_only", "destructive"]);
  });
});

/** The tools of the server before this change, each with its arguments. */
const TOOLS: Record<string, string[]> = {
  list_sources: [],
  evidence_search: ["actor", "classes", "contains", "cursor", "errorsOnly", "limit", "mutatingOnly", "operation", "region", "service", "since", "sourceIP", "until"],
  evidence_aggregate: ["actor", "classes", "contains", "errorsOnly", "limit", "mode", "mutatingOnly", "operation", "region", "service", "since", "sourceIP", "until"],
  list_findings: ["contains", "cursor", "limit", "minSeverity", "region", "resourceType", "type"],
  get_original: ["id"],
  inventory_search: ["region", "selector", "type"],
  catalog_lookup: ["event", "tacticId", "techniqueId"],
  dns_search: ["contains", "cursor", "limit", "since", "sourceIP", "until"],
  network_search: ["action", "contains", "cursor", "limit", "since", "sourceIP", "until"],
  data_access_search: ["contains", "cursor", "errorsOnly", "limit", "since", "sourceIP", "until"],
};

describe("the tools of the server", () => {
  it("are the same ten, with the same arguments (20261227-read-only-and-injection-tests/AC-23)", async () => {
    const offered = (await listed()).map(({ name, inputSchema }) => [name, Object.keys(inputSchema.properties ?? {}).sort()]);
    expect(Object.fromEntries(offered)).toEqual(TOOLS);
  });
});
