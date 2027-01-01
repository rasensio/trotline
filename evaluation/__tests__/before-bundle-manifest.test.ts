/**
 * Compares today's answers with those from before a bundle could have a manifest.
 *
 * evaluation/before-bundle-manifest/answers.json was made once, at 013feec. No command writes it
 * again, so it still proves that a bundle without a manifest works as it did. It holds a digest of
 * each whole answer: the texts themselves can be made again at that commit.
 *
 * Verifies: 20261227-bundle-manifest/AC-23
 */

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { withServer } from "../../tools/src/__tests__/ask.js";
import { LocalBundleBackend } from "../../tools/src/backends/local-bundle.js";

interface Frozen {
  bundle: string;
  tool: string;
  arguments: Record<string, unknown>;
  digest: string;
}

const frozen = JSON.parse(readFileSync("evaluation/before-bundle-manifest/answers.json", "utf-8")) as Frozen[];
const bundles = [...new Set(frozen.map(({ bundle }) => bundle))];
const digest = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 32);

/** The sources of that time. Only their entries in a list of sources are compared, in the order of the answer. */
const SOURCES_THEN = ["cloudTrail", "findings", "dns", "flowLogs", "s3Access", "accountState"];
function withSourcesThen(tool: string, text: string): string {
  if (tool !== "list_sources") return text;
  const answer = JSON.parse(text) as { sources: { source: string }[] };
  return JSON.stringify({ ...answer, sources: answer.sources.filter(({ source }) => SOURCES_THEN.includes(source)) }, null, 2);
}

describe("answers from before the bundle manifest (20261227-bundle-manifest/AC-23)", () => {
  it("are there for every tool and every bundle, and no bundle has a manifest", () => {
    expect(bundles.sort()).toEqual(["demo-incident", "northgate-incident", "sample-incident"]);
    for (const bundle of bundles) {
      expect(new Set(frozen.filter((q) => q.bundle === bundle).map(({ tool }) => tool)).size, bundle).toBe(10);
      expect(existsSync(`evidence/${bundle}/bundle-manifest.json`), bundle).toBe(false);
    }
  });

  it.each(bundles)("are the answers of today on %s (20270101-new-source-fails-tests/AC-1, 20270101-new-source-fails-tests/AC-8)", async (bundle) => {
    await withServer(new LocalBundleBackend(`evidence/${bundle}`), async (ask) => {
      const changed: string[] = [];
      for (const { tool, arguments: args, digest: before } of frozen.filter((q) => q.bundle === bundle)) {
        const now = digest(withSourcesThen(tool, await ask(tool, args)));
        if (now !== before) changed.push(`${tool} ${JSON.stringify(args)}`);
      }
      expect(changed).toEqual([]);
    });
  });

  it("are described in the README with the sources that are compared (20261227-okta-source, code-review F14)", () => {
    const text = readFileSync("evaluation/README.md", "utf-8").replace(/\s+/g, " ");
    expect(text).toContain(`the entries of the sources of that time: ${SOURCES_THEN.slice(0, -1).map((name) => `\`${name}\``).join(", ")} and \`${SOURCES_THEN.at(-1)}\`.`);
  });
});
