/** A copy of the repository with a freshly compiled server, for tests that start it. */

import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, realpathSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect } from "vitest";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const COPIED = [
  "tools/src",
  "catalog",
  "bin",
  "adapters",
  "workflow",
  "evidence/sample-incident",
  "evidence/demo-incident",
  "package.json",
  "tsconfig.json",
];

/** Compiled here, so that an old dist/ is never tested. The caller removes the folder. */
export function compileCopy(name: string): string {
  const copy = realpathSync(mkdtempSync(join(tmpdir(), `${name}-`)));
  for (const path of COPIED) {
    cpSync(join(ROOT, path), join(copy, path), {
      recursive: true,
      filter: (source) => basename(source) !== "__tests__",
    });
  }
  symlinkSync(join(ROOT, "node_modules"), join(copy, "node_modules"));
  const build = spawnSync(process.execPath, ["node_modules/typescript/bin/tsc", "-p", "."], {
    cwd: copy,
    encoding: "utf8",
  });
  expect(build.status, build.stdout).toBe(0);
  return copy;
}
