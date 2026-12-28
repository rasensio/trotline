import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { storedSchema } from "./ocsf/validate.js";

const ROOT = fileURLToPath(new URL("../../..", import.meta.url));
const read = (path: string) => readFileSync(join(ROOT, path), "utf8");

/** Every module a file imports, directly or through others: files of this project and package names. */
function reachedFrom(entry: string): { files: string[]; packages: string[] } {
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

describe("the running server (20261227-ocsf-types-and-validation/AC-18)", () => {
  it("loads neither the validator nor the schema copy", () => {
    const { files } = reachedFrom("tools/src/index.ts");
    // Guards against passing because no import was followed.
    expect(files).toEqual(expect.arrayContaining(["tools/src/tools.ts", "tools/src/backends/local-bundle.ts", "catalog/load.ts"]));
    expect(files.filter((file) => /__tests__|third_party/.test(file))).toEqual([]);
    expect(files.filter((file) => /third_party|ocsf\/schema/.test(read(file)))).toEqual([]);
  });

  it("needs no new package", () => {
    expect(Object.keys(JSON.parse(read("package.json")).dependencies)).toEqual(["@modelcontextprotocol/sdk"]);
  });
});

describe("the validator (20261227-ocsf-types-and-validation/AC-8)", () => {
  it("has no way to reach the network", () => {
    const { files, packages } = reachedFrom("tools/src/__tests__/ocsf/validate.ts");
    expect(files).toContain("tools/src/__tests__/ocsf/build-schema.ts");
    expect(packages).toEqual(["node:fs", "node:path", "node:url"]);
    for (const file of files) expect(read(file), file).not.toMatch(/\bfetch\s*\(|WebSocket|EventSource/);
  });
});

describe("the OCSF licence (20261227-ocsf-types-and-validation/AC-16)", () => {
  it("is attributed in NOTICE", () => {
    const notice = read("NOTICE");
    const { source } = storedSchema();
    for (const text of [
      source.repository,
      source.commit,
      "Copyright © OCSF a Series of LF Projects, LLC",
      "This project includes the ICD Schema developed by Symantec, a division of Broadcom.",
      "Apache License, Version 2.0",
      "third_party/ocsf/LICENSE",
      "third_party/ocsf/schema.json",
      "tools/src/ocsf/types.ts",
      "They were changed from the original",
    ]) {
      expect(notice).toContain(text);
    }
  });

  it("is in the repository and in the Docker image", () => {
    const licence = read("third_party/ocsf/LICENSE");
    expect(licence).toContain("Apache License");
    expect(licence).toContain("END OF TERMS AND CONDITIONS");
    expect(read("Dockerfile")).toContain("COPY third_party/ocsf/LICENSE ");
    expect(read(".dockerignore").split("\n")).toContain("!third_party/ocsf/LICENSE");
  });
});
