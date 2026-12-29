import { describe, it, expect } from "vitest";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..", "..");

function read(path: string): string {
  return readFileSync(join(ROOT, path), "utf8");
}

const workflow = read(".github/workflows/ci.yml");

/**
 * A top-level key and everything indented under it, without blank and comment lines.
 * A comment in the first column does not end a YAML block (code-review F7).
 */
function topLevelBlock(key: string): string[] {
  const lines = workflow.split("\n").filter((line) => !/^\s*(#|$)/.test(line));
  const start = lines.findIndex((line) => line.startsWith(`${key}:`));
  if (start === -1) return [];
  const length = lines.slice(start + 1).findIndex((line) => /^\S/.test(line));
  return length === -1 ? lines.slice(start) : lines.slice(start, start + 1 + length);
}

/** The value of every `key: value` line, at any depth. */
function valuesOf(key: string): string[] {
  const pattern = new RegExp(`^\\s*(?:- )?${key}:[ \\t]*(.*)$`, "gm");
  return [...workflow.matchAll(pattern)].map((match) => match[1]);
}

// These tests read the workflow as text, so a harmless reformat can fail them.
// Update them in the same change when that happens.
describe("CI workflow", () => {
  it("runs on every pull request and on pushes to main only (20261227-automated-checks/AC-1, 20261227-automated-checks/AC-2)", () => {
    expect(topLevelBlock("on")).toEqual([
      "on:",
      "  pull_request:",
      "  push:",
      "    branches: [main]",
    ]);
  });

  it("installs, builds and tests, in that order (20261227-automated-checks/AC-1, 20261227-automated-checks/AC-4)", () => {
    expect(valuesOf("run")).toEqual(["npm ci", "npm run build", "npm test"]);
  });

  it("runs once, on Linux with Node 22 (20261227-automated-checks/AC-3)", () => {
    expect(valuesOf("runs-on")).toEqual([expect.stringMatching(/^ubuntu-/)]);
    expect(valuesOf("node-version")).toEqual([expect.stringMatching(/^"22"(\s+#.*)?$/)]);
    expect(workflow).not.toMatch(/\bmatrix\b/);
  });

  it("never skips a step or ignores its failure (20261227-automated-checks/AC-4)", () => {
    expect(workflow).not.toContain("continue-on-error");
    expect(workflow).not.toMatch(/\bif:/);
    // A custom shell such as "true {0}" passes a step without running its command.
    expect(workflow).not.toMatch(/\bshell:/);
  });

  it("fails when no test files are found (20261227-automated-checks/AC-5)", () => {
    const run = spawnSync("npm", ["test", "--", "no-test-file-has-this-name"], {
      cwd: ROOT,
      encoding: "utf8",
    });
    expect(run.stdout + run.stderr).toContain("No test files found");
    expect(run.status).toBe(1);
    expect(JSON.parse(read("package.json")).scripts.test).not.toContain("passWithNoTests");
    expect(read("tools/run-tests.mjs")).not.toContain("passWithNoTests");
    expect(read("vitest.config.ts")).not.toContain("passWithNoTests");
  });

  it("can only read repository contents (20261227-automated-checks/AC-6)", () => {
    expect(workflow.match(/permissions:/g)).toHaveLength(1);
    expect(topLevelBlock("permissions")).toEqual(["permissions:", "  contents: read"]);
  });

  it("uses no secrets and never runs as pull_request_target (20261227-automated-checks/AC-7)", () => {
    expect(workflow).not.toContain("secrets");
    expect(workflow).not.toContain("pull_request_target");
  });

  it("pins every action to a full commit (20261227-automated-checks/AC-8)", () => {
    const actions = valuesOf("uses");
    expect(actions.length).toBeGreaterThan(0);
    for (const action of actions) {
      expect(action).toMatch(/^\S+@[0-9a-f]{40}(\s+#.*)?$/);
    }
  });

  // code-review F2: the checks above look for known keys. This one rejects any other
  // key too, such as a `ref:` that would test main's code instead of the pull request's.
  it("has no setting beyond the expected ones (20261227-automated-checks/AC-1, 20261227-automated-checks/AC-8)", () => {
    const topLevelKeys = workflow.split("\n").filter((line) => /^[^\s#]/.test(line));
    expect(topLevelKeys).toEqual(["name: CI", "on:", "permissions:", "jobs:"]);

    // Only comments, action commits and the Ubuntu version may change freely.
    const jobs = topLevelBlock("jobs").map((line) =>
      line
        .replace(/\s+#.*$/, "")
        .replace(/@[0-9a-f]{40}$/, "@<commit>")
        .replace(/ubuntu-\d+\.\d+$/, "ubuntu-<version>"),
    );
    expect(jobs).toEqual([
      "jobs:",
      "  build-and-test:",
      "    name: Build and test",
      "    runs-on: ubuntu-<version>",
      "    timeout-minutes: 10",
      "    steps:",
      "      - name: Check out the code",
      "        uses: actions/checkout@<commit>",
      "        with:",
      "          persist-credentials: false",
      "      - name: Set up Node.js",
      "        uses: actions/setup-node@<commit>",
      "        with:",
      '          node-version: "22"',
      "          package-manager-cache: false",
      "      - name: Install dependencies",
      "        run: npm ci",
      "      - name: Build",
      "        run: npm run build",
      "      - name: Test",
      "        run: npm test",
    ]);
  });
});
