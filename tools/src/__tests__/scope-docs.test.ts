/** The guides say how to declare scopes, and which sources of each bundle the analyst has to accept. */

import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { readScopePolicy } from "../scope-policy.js";
import { SCOPED_SOURCES, SCOPE_TYPES } from "../types.js";
import { read } from "./imports.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-typed-scopes/AC-${n}`).join(", ");
const plain = (path: string) => read(path).replace(/\n> /g, " ").replace(/\s+/g, " ");

/** The words for a source in an opening message. */
const SPOKEN: Record<string, string> = { dns: "the DNS logs", s3Access: "the S3 access logs", accountState: "the account state snapshot" };

const backendOf = (bundle: string) => new LocalBundleBackend(fileURLToPath(new URL(`../../../evidence/${bundle}`, import.meta.url)));
async function unknownSources(bundle: string): Promise<string[]> {
  const sources = [];
  for (const source of SCOPED_SOURCES) {
    if ((await backendOf(bundle).scopes(source)).some(({ scope }) => scope === "unknown")) sources.push(source);
  }
  return sources;
}

describe.each([
  { bundle: "sample-incident", account: "111122223333", messages: ["README.md", "adapters/claude-code/README.md"] },
  // The manual is code-review F27.
  { bundle: "demo-incident", account: "444455556666", messages: ["demo/entrypoint.sh", "docs/product/manual.html"] },
  { bundle: "northgate-incident", account: "777788889999", messages: [] },
])("$bundle", ({ bundle, account, messages }) => {
  it(`has the sources to accept that the README lists (${ac(18)})`, async () => {
    const row = read("README.md").split("\n").find((line) => line.startsWith(`| \`evidence/${bundle}\` |`))!;
    const [, scope, ...accepted] = [...row.matchAll(/`([^`]+)`/g)].map((match) => match[1]);
    expect(scope).toBe(`account:${account}`);
    expect(accepted.sort()).toEqual((await unknownSources(bundle)).sort());

    // With these settings, nothing in the bundle stops the agent.
    const policy = readScopePolicy(scope, accepted.join(","));
    for (const source of SCOPED_SOURCES) {
      for (const { scope: found } of await backendOf(bundle).scopes(source)) {
        expect(["inScope", "accepted"], source).toContain(policy.statusOf(source, found));
      }
    }
  });

  it.each(messages)(`has an opening message in %s that declares the account and accepts them (${ac(18, 20)})`, async (path) => {
    const message = /[^."]*I accept [^.]*\./.exec(plain(path))![0];
    const unknown = await unknownSources(bundle);
    // A source that names its account needs no accepting.
    for (const [source, words] of Object.entries(SPOKEN)) expect(message.includes(words), source).toBe(unknown.includes(source));
    expect(plain(path)).toMatch(new RegExp(`Account (in scope: )?${account}`));
  });
});

describe("the guides", () => {
  it.each(["README.md", "docs/ARCHITECTURE.md"])(`explain every type and status in %s (${ac(18)})`, (path) => {
    for (const word of [...SCOPE_TYPES, "inScope", "outOfScope", "notCompared", "blocked", "accepted"]) expect(read(path), word).toContain(`\`${word}\``);
    for (const setting of ["SEC_SCOPES", "SEC_ACCEPT_UNKNOWN_SCOPE"]) expect(read(path)).toContain(setting);
  });

  it(`name every source that can be accepted (${ac(18)})`, () => {
    for (const source of SCOPED_SOURCES) expect(read("README.md")).toContain(`\`${source}\``);
  });

  it.each(["README.md", "adapters/claude-code/README.md"])(`show how to declare several scopes in %s (${ac(11, 18)})`, (path) => {
    expect(plain(path)).toContain("--scope tenant:example-org --scope account:111122223333");
    expect(plain(path)).toContain("--accept-unknown-scope s3Access --accept-unknown-scope accountState");
  });

  it(`show both settings for an MCP host, and they are valid (${ac(11)})`, () => {
    const entry = /```json\n([\s\S]*?)```/.exec(read("README.md"))![1];
    const { env } = JSON.parse(entry).mcpServers["sec-tools"];
    expect(readScopePolicy(env.SEC_SCOPES, env.SEC_ACCEPT_UNKNOWN_SCOPE).declared).toBe("account:111122223333");
  });

  it.each(["README.md", "docs/ARCHITECTURE.md", "adapters/claude-code/README.md"])(
    `say in %s that S3 access logs and account-state.json name no account (${ac(18)})`,
    (path) => {
      expect(plain(path)).toMatch(/S3 (server )?access logs (have no field for it, and neither has `account-state\.json`|and `account-state\.json` (name no account|never do))/);
    },
  );
});
