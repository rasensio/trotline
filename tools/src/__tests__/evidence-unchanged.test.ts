/**
 * Calling every tool leaves the evidence folder as it was.
 *
 * Verifies: 20261227-read-only-and-injection-tests/AC-5
 */

import { createHash } from "node:crypto";
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { referenceQueries } from "../../../evaluation/reference-queries.js";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { registerTools } from "../tools.js";

const SAMPLE = fileURLToPath(new URL("../../../evidence/sample-incident", import.meta.url));

let folder: string;
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "evidence-unchanged-"));
  cpSync(SAMPLE, folder, { recursive: true });
});
afterEach(() => rmSync(folder, { recursive: true, force: true }));

/** Each path in the folder: the SHA-256 of a file, or the kind of anything else. */
function picture(): Record<string, string> {
  return Object.fromEntries(
    readdirSync(folder, { recursive: true, withFileTypes: true }).map((entry) => {
      const path = join(entry.parentPath, entry.name);
      const content = entry.isFile() ? createHash("sha256").update(readFileSync(path)).digest("hex") : entry.isDirectory() ? "folder" : "other";
      return [relative(folder, path), content];
    }),
  );
}

describe("the evidence folder (20261227-read-only-and-injection-tests/AC-5)", () => {
  it("is the same after every tool was called with every filter", async () => {
    const before = picture();
    expect(Object.keys(before)).toContain("cloudtrail-mgmt.jsonl");

    const server = new McpServer({ name: "evidence-unchanged", version: "1.0.0" });
    registerTools(server, new LocalBundleBackend(folder));
    const client = new Client({ name: "evidence-unchanged", version: "1.0.0" });
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    await server.connect(serverSide);
    await client.connect(clientSide);
    const called = new Set<string>();
    for (const { tool, name, arguments: args } of referenceQueries.filter(({ bundle }) => bundle === "sample-incident")) {
      expect((await client.callTool({ name: tool, arguments: args })).isError, `${tool} ${name}`).toBeFalsy();
      called.add(tool);
    }
    const { tools } = await client.listTools();
    await client.close();

    expect([...called].sort()).toEqual(tools.map(({ name }) => name).sort());
    expect(picture()).toEqual(before);
  });

  it.each<[string, () => void]>([
    ["an added file", () => writeFileSync(join(folder, "new.txt"), "")],
    ["an added folder", () => mkdirSync(join(folder, "new"))],
    ["a changed file", () => appendFileSync(join(folder, "findings.json"), " ")],
    ["a removed file", () => rmSync(join(folder, "findings.json"))],
  ])("is seen to differ after %s", (_name, change) => {
    const before = picture();
    change();
    expect(picture()).not.toEqual(before);
  });
});
