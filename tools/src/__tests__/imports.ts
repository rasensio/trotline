/** Follows the imports of this project's files. Only tests use this. */

import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = fileURLToPath(new URL("../../..", import.meta.url));
/** A file of this project, by its path from the root. */
export const read = (path: string) => readFileSync(join(ROOT, path), "utf8");

/** Every module a file imports, directly or through others: files of this project and package names. */
export function reachedFrom(entry: string): { files: string[]; packages: string[] } {
  const files = new Set<string>();
  const packages = new Set<string>();
  const queue = [entry];
  while (queue.length) {
    const file = queue.pop()!;
    if (files.has(file)) continue;
    files.add(file);
    for (const [, name] of read(file).matchAll(/(?:\bfrom|\bimport)\s*\(?\s*["']([^"']+)["']/g)) {
      if (!name.startsWith(".")) {
        packages.add(name);
        continue;
      }
      const path = relative(ROOT, join(ROOT, dirname(file), name));
      queue.push(existsSync(join(ROOT, path)) ? path : path.replace(/\.js$/, ".ts"));
    }
  }
  return { files: [...files].sort(), packages: [...packages].sort() };
}
