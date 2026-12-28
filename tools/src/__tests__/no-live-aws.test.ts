import { afterAll, beforeAll, describe, it, expect } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { dirname, join, relative } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..", "..");

// In two parts, so that the check does not report this file.
const AWS_SDK = "@aws-" + "sdk/";

const SOURCE_FILE = /\.([cm]?[jt]s|[jt]sx)$/;
const SKIPPED_FOLDERS = new Set(["node_modules", "dist", ".git"]);
// Other checkouts of this repository, local to one machine.
const SKIPPED_PATHS = new Set([".claude/worktrees"]);

/** Every TypeScript and JavaScript source file under a folder, by relative path. */
function sourceFiles(root: string, folder = root): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) {
      const skipped = SKIPPED_FOLDERS.has(entry.name) || SKIPPED_PATHS.has(relative(root, path));
      return skipped ? [] : sourceFiles(root, path);
    }
    return entry.isFile() && SOURCE_FILE.test(entry.name) ? [relative(root, path)] : [];
  });
}

/**
 * The source files that hold a quoted AWS SDK package name. That covers static and
 * dynamic imports, require, re-exports and type imports, however the lines break.
 */
function filesImportingAwsSdk(root: string): string[] {
  const quoted = ['"', "'", "`"].map((quote) => quote + AWS_SDK);
  return sourceFiles(root).filter((file) => {
    const text = readFileSync(join(root, file), "utf8");
    return quoted.some((name) => text.includes(name));
  });
}

describe("AWS packages", () => {
  it("has no live backend (20261227-remove-live-aws/AC-1)", () => {
    expect(existsSync(join(ROOT, "tools/src/backends/aws-readonly.ts"))).toBe(false);
  });

  it.each(["package.json", "package-lock.json"])(
    "%s lists no AWS SDK package (20261227-remove-live-aws/AC-1)",
    (file) => {
      expect(readFileSync(join(ROOT, file), "utf8")).not.toContain(AWS_SDK);
    },
  );

  it("are imported by no source file (20261227-remove-live-aws/AC-2)", () => {
    // Guards against passing on an empty or partial list.
    expect(sourceFiles(ROOT)).toEqual(
      expect.arrayContaining(["tools/src/index.ts", "catalog/load.ts", "evaluation/score.ts", "demo/tour.mjs"]),
    );
    expect(filesImportingAwsSdk(ROOT)).toEqual([]);
  });

  describe("the import check", () => {
    const pkg = `${AWS_SDK}client-s3`;
    const importing: Record<string, string> = {
      "static.ts": `import { S3Client } from "${pkg}";`,
      "single-quotes.tsx": `import { S3Client } from '${pkg}';`,
      "side-effect.mts": `import "${pkg}";`,
      "type-only.cts": `import type { S3Client } from "${pkg}";`,
      "several-lines.js": `import {\n  S3Client,\n} from\n  "${pkg}";`,
      "dynamic.mjs": `const s3 = await import(\n  "${pkg}"\n);`,
      "template.jsx": "const s3 = await import(`" + pkg + "`);",
      "require.cjs": `const s3 = require("${pkg}");`,
      "nested/re-export.ts": `export * from "${pkg}";`,
    };
    let folder: string;

    beforeAll(() => {
      folder = mkdtempSync(join(tmpdir(), "aws-imports-"));
      const files = {
        ...importing,
        "clean.ts": 'import { join } from "node:path";',
        "notes.md": importing["static.ts"],
        "node_modules/x/index.js": importing["static.ts"],
        "dist/index.js": importing["static.ts"],
      };
      for (const [file, text] of Object.entries(files)) {
        mkdirSync(dirname(join(folder, file)), { recursive: true });
        writeFileSync(join(folder, file), text);
      }
    });

    afterAll(() => {
      if (folder) rmSync(folder, { recursive: true, force: true });
    });

    it("names every file, for each way to import (20261227-remove-live-aws/AC-2)", () => {
      expect(filesImportingAwsSdk(folder).sort()).toEqual(Object.keys(importing).sort());
    });
  });
});

describe("AWS settings", () => {
  it("are read by no code, script or adapter (20261227-remove-live-aws/AC-6, 20261227-remove-live-aws/AC-7)", () => {
    const files = ["tools/src", "bin", "adapters", "demo"].flatMap((folder) =>
      readdirSync(join(ROOT, folder), { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => relative(ROOT, join(entry.parentPath, entry.name)))
        .filter((file) => !file.includes("__tests__/")),
    );
    // Guards against passing on an empty or partial list.
    expect(files).toEqual(
      expect.arrayContaining([
        "tools/src/config.ts",
        "bin/sec-tools-server.sh",
        "adapters/claude-code/start.sh",
        "demo/entrypoint.sh",
      ]),
    );
    const reading = files.filter((file) => /\bAWS_[A-Z]|~\/\.aws|HOME\}?\/\.aws/.test(readFileSync(join(ROOT, file), "utf8")));
    expect(reading).toEqual([]);
  });
});
