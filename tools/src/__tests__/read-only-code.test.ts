/**
 * The code that the server loads can only read.
 *
 * Verifies: 20261227-read-only-and-injection-tests/AC-3, 20261227-read-only-and-injection-tests/AC-4
 */

import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { read } from "./imports.js";
import { filesFrom, problemsIn } from "./read-only-code.js";

const BACKENDS = "tools/src/backends";
/** A backend that nobody uses yet is checked too. */
const backends = readdirSync(fileURLToPath(new URL("../backends", import.meta.url)), { recursive: true, encoding: "utf8" })
  .filter((name) => name.endsWith(".ts"))
  .map((name) => `${BACKENDS}/${name}`);
const files = filesFrom(["tools/src/index.ts", ...backends], read);

describe("the code that the server loads (20261227-read-only-and-injection-tests/AC-3)", () => {
  it("is all checked", () => {
    // Guards against passing on an empty or partial list.
    expect(backends).toContain(`${BACKENDS}/local-bundle.ts`);
    expect(files).toEqual(expect.arrayContaining([
      ...backends, "tools/src/index.ts", "tools/src/config.ts", "tools/src/tools.ts", "tools/src/aws/cloudtrail.ts", "tools/src/secrets/hide.ts", "catalog/load.ts",
    ]));
  });

  it("imports and uses only approved read operations", () => {
    expect(files.flatMap((file) => problemsIn(file, read(file)))).toEqual([]);
  });
});

describe("the check of the code (20261227-read-only-and-injection-tests/AC-4)", () => {
  const FILE = "tools/src/backends/planted.ts";

  it("passes a file that only reads, whatever its comments and texts say", () => {
    const text = [
      'import { closeSync, existsSync, openSync, readFileSync, readSync } from "node:fs";',
      'import { join } from "node:path";',
      'import type { EvidenceBackend } from "../types.js";',
      'export { hideInText } from "../secrets/hide.js";',
      '// import { writeFileSync } from "node:fs"; openSync(path, "w"); eval("x")',
      "export const note = 'writeFileSync(path, \"x\"), require(\"node:fs\") and process.kill';",
      "export function load(path: string) {",
      '  if (!existsSync(path)) return process.env.HOME;',
      '  const file = openSync(join(path, "a"), "r");',
      "  readSync(file, Buffer.alloc(1));",
      "  closeSync(file);",
      '  return { module: readFileSync(path, "utf-8") };',
      "}",
    ].join("\n");
    expect(problemsIn(FILE, text)).toEqual([]);
  });

  it("reads every file that another one imports, however the import is written (code-review F2)", () => {
    const planted: Record<string, string> = {
      [FILE]: 'import { a } from /* a comment */ "../a.js";\nexport * from // a comment\n  "./b.js";\nimport"../c.js";\n// from "../never.js"',
      "tools/src/a.ts": 'import type { D } from "./d.js";',
      "tools/src/backends/b.ts": 'import { writeFileSync } from "node:fs";',
      "tools/src/c.ts": 'import "./a.js";',
      "tools/src/d.ts": "export type D = string;",
    };
    const reached = filesFrom([FILE], (path) => planted[path]);
    expect(reached).toEqual(["tools/src/a.ts", "tools/src/backends/b.ts", FILE, "tools/src/c.ts", "tools/src/d.ts"]);
    expect(reached.flatMap((path) => problemsIn(path, planted[path]))).toEqual(["tools/src/backends/b.ts: imports writeFileSync from node:fs"]);
  });

  it.each<[string, string, string]>([
    // Imports
    ["a write operation", 'import { writeFileSync } from "node:fs";', "imports writeFileSync from node:fs"],
    ["one next to a read operation, over several lines", 'import {\n  readFileSync,\n  rmSync,\n} from\n  "node:fs";', "imports rmSync from node:fs"],
    ["the type of one", 'import type { WriteStream } from "node:fs";', "imports WriteStream from node:fs"],
    ["a module that is not on the list", 'import { spawn } from "node:child_process";', "imports from node:child_process"],
    ["the promises of a module on the list", 'import { readFile } from "node:fs/promises";', "imports from node:fs/promises"],
    ["a module without `node:`", 'import { readFileSync } from "fs";', "imports from fs"],
    ["a package that is not on the list", 'import { S3Client } from "some-sdk";', "imports from some-sdk"],
    ["a name that every object has", 'import { x } from "constructor";', "imports from constructor"],
    ["a whole module", 'import * as fs from "node:fs";', "imports the whole module node:fs"],
    ["a whole module as its default", 'import fs from "node:fs";', "imports the whole module node:fs"],
    ["a default next to names", 'import fs, { readFileSync } from "node:fs";', "imports the whole module node:fs"],
    ["a module only for its effect", 'import "node:fs";', "imports the whole module node:fs"],
    ["a renamed write operation", 'import { writeFileSync as readFileSync } from "node:fs";', "imports writeFileSync from node:fs as readFileSync"],
    ["a renamed read operation", 'import { openSync as open } from "node:fs";', "imports openSync from node:fs as open"],
    ["the default by its name", 'import { default as fs } from "node:fs";', "imports default from node:fs as fs"],
    // Exports
    ["a re-export", 'export { writeFileSync } from "node:fs";', "exports from node:fs"],
    ["a re-export of everything", 'export * from "node:fs";', "exports from node:fs"],
    ["a re-export under one name", 'export * as fs from "node:fs";', "exports from node:fs"],
    // Loading while it runs
    ["import()", 'const fs = await import("node:fs");', 'uses import("node:fs")'],
    ["import() of a computed name", "const fs = await import(name);", "uses import(name)"],
    ["import = require()", 'import fs = require("node:fs");', 'uses import fs = require("node:fs");'],
    ["require", 'const fs = require("node:fs");', "uses require"],
    ["require under another name", "const load = require;", "uses require"],
    ["module.require", 'module.require("node:fs");', "uses module"],
    ["getBuiltinModule", 'process.getBuiltinModule("node:fs");', "uses process other than"],
    ["process by a computed name", 'process["getBuiltinModule"]("node:fs");', "uses process other than"],
    ["process under another name", "const { getBuiltinModule } = process;", "uses process other than"],
    ["globalThis", "globalThis.process.kill(1);", "uses globalThis"],
    ["global", "global.process.kill(1);", "uses global"],
    ["eval", 'eval("x");', "uses eval"],
    ["Function", 'new Function("x")();', "uses Function"],
    ["Function through a member (code-review F4)", '(() => {}).constructor("x")();', "uses constructor"],
    ["Function through a computed member (code-review F4)", '(() => {})["constructor"]("x")();', "uses constructor"],
    ["Function by taking a member apart (code-review F4)", "const { constructor: run } = () => {};", "uses constructor"],
    ["fetch (code-review F4)", 'fetch("https://example.com", { method: "POST" });', "uses fetch"],
    // Reading operations that can write
    ["openSync for writing", 'openSync(path, "w");', 'uses openSync other than with "r"'],
    ["openSync for reading and writing", 'openSync(path, "r+");', 'uses openSync other than with "r"'],
    ["openSync with a computed mode", "openSync(path, mode);", 'uses openSync other than with "r"'],
    ["openSync without a mode", "openSync(path);", 'uses openSync other than with "r"'],
    ["openSync with another argument", 'openSync(path, "r", 0o600);', 'uses openSync other than with "r"'],
    ["openSync under another name", "const open = openSync;", 'uses openSync other than with "r"'],
    ["openSync in an object", "export const all = { openSync };", 'uses openSync other than with "r"'],
    ["openSync by call()", 'openSync.call(null, path, "w");', 'uses openSync other than with "r"'],
    ["readFileSync with a flag that empties the file", 'readFileSync(path, { flag: "w+" });', 'uses readFileSync other than with "utf-8"'],
    ["readFileSync under another name", "const load = readFileSync;", 'uses readFileSync other than with "utf-8"'],
  ])("refuses %s", (_name, text, message) => {
    const found = problemsIn(FILE, text);
    expect(found.join("\n")).toContain(`${FILE}: ${message}`);
  });
});
