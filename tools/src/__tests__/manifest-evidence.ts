/** Made-up bundles with a manifest. Only tests use this. */

import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { MANIFEST_FILE } from "../bundle-manifest.js";
import type { EvidenceScope, ScopedSource } from "../types.js";

/** The entry of a file in a manifest. */
export const listed = (path: string, source: ScopedSource, scope: EvidenceScope = "unknown") => ({ path, source, scope });

/** Writes the files, also in subfolders, and the manifest when one is given. The caller removes the folder. */
export function writeBundle(files: Record<string, string>, manifest?: unknown): string {
  const folder = mkdtempSync(join(tmpdir(), "manifest-"));
  const all = manifest === undefined ? files : { ...files, [MANIFEST_FILE]: typeof manifest === "string" ? manifest : JSON.stringify(manifest) };
  for (const [path, content] of Object.entries(all)) {
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    writeFileSync(join(folder, path), content);
  }
  return folder;
}

export const manifestOf = (...files: unknown[]) => ({ version: 1, files });
