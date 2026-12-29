/** Runs a tool server in this process, and asks it as a client does. */

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Guide } from "../guidance.js";
import type { ScopePolicy } from "../scope-policy.js";
import { registerTools } from "../tools.js";
import type { EvidenceBackend } from "../types.js";

/** Gives the text of an answer. An error is thrown with its message. */
export type Ask = (tool: string, args?: Record<string, unknown>) => Promise<string>;

export async function withServer<T>(backend: EvidenceBackend, use: (ask: Ask) => Promise<T>, policy?: ScopePolicy, guides?: readonly Guide[]): Promise<T> {
  const server = new McpServer({ name: "test", version: "1.0.0" });
  registerTools(server, backend, policy, guides);
  const client = new Client({ name: "test", version: "1.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  await client.connect(clientSide);
  try {
    return await use(async (tool, args = {}) => {
      const { content, isError } = await client.callTool({ name: tool, arguments: args });
      const [{ text }] = content as { text: string }[];
      if (isError) throw new Error(text);
      return text;
    });
  } finally {
    await client.close();
  }
}
