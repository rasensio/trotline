import { afterAll, beforeAll, describe, it, expect } from "vitest";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir, userInfo } from "node:os";
import { fileURLToPath } from "node:url";
import { basename, dirname, join } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..", "..");
const COPIED = [
  "tools/src",
  "catalog",
  "bin",
  "adapters",
  "evidence/sample-incident",
  "evidence/demo-incident",
  "package.json",
  "tsconfig.json",
];
const RUN_LIMIT_MS = 20_000;

/** A copy of the repository, compiled here so that an old dist/ is never tested. */
let copy: string;
/** A folder whose only command is the Node.js that runs this test. */
let nodeOnly: string;

beforeAll(() => {
  copy = realpathSync(mkdtempSync(join(tmpdir(), "start-server-")));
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

  nodeOnly = join(copy, "node-only");
  mkdirSync(nodeOnly);
  symlinkSync(process.execPath, join(nodeOnly, "node"));
}, 60_000);

afterAll(() => {
  if (copy) rmSync(copy, { recursive: true, force: true });
});

/** Run a command with exactly this environment. Standard input is closed at once. */
function run(command: string, args: string[], env: Record<string, string>) {
  const result = spawnSync(command, args, {
    cwd: copy,
    env,
    input: "",
    encoding: "utf8",
    timeout: RUN_LIMIT_MS,
  });
  expect(result.error).toBeUndefined();
  return result;
}

describe("the server", () => {
  const start = (env: Record<string, string>) =>
    run(process.execPath, [join(copy, "dist/tools/src/index.js")], env);

  it.each(["aws", "AWS", "Aws"])(
    "refuses SEC_BACKEND=%s before it accepts a connection (20261227-remove-live-aws/AC-3)",
    (value) => {
      const bundle = join(copy, "evidence/sample-incident");
      for (const env of [{ SEC_BACKEND: value }, { SEC_BACKEND: value, SEC_BUNDLE: bundle }]) {
        const { status, stdout, stderr } = start(env);
        expect(status).toBe(1);
        expect(stdout).toBe("");
        expect(stderr).toMatch(/Live AWS access was removed.*still work.*SEC_BACKEND=local.*SEC_BUNDLE/);
        expect(stderr).not.toContain("ready");
      }
    },
  );

  it("explains the offline settings when nothing is selected (20261227-remove-live-aws/AC-4)", () => {
    const { status, stdout, stderr } = start({});
    expect(status).toBe(1);
    expect(stdout).toBe("");
    expect(stderr).toMatch(/SEC_BACKEND=local.*SEC_BUNDLE/);
    expect(stderr).not.toMatch(/aws/i);
  });
});

describe("bin/sec-tools-server.sh", () => {
  const READY = /\[tool-server\] ready \(backend=local/;
  const offline = () => ({
    SEC_BACKEND: "local",
    SEC_BUNDLE: join(copy, "evidence/sample-incident"),
  });
  const launch = (env: Record<string, string>, script = "bin/sec-tools-server.sh") =>
    run("/bin/bash", [join(copy, script)], { ...offline(), ...env });

  it("does not mention AWS (20261227-remove-live-aws/AC-6)", () => {
    expect(readFileSync(join(ROOT, "bin/sec-tools-server.sh"), "utf8")).not.toMatch(/aws/i);
  });

  it("restores HOME and starts when HOME is missing (20261227-remove-live-aws/AC-15)", () => {
    const { status, stderr } = launch({
      PATH: `${nodeOnly}:/usr/bin:/bin`,
      USER: userInfo().username,
    });
    expect(stderr).toContain("HOME was unset; resolved to /");
    expect(stderr).toMatch(READY);
    expect(status).toBe(0);
  });

  it("starts when HOME is missing and cannot be worked out (20261227-remove-live-aws/AC-15)", () => {
    const { status, stderr } = launch({ PATH: `${nodeOnly}:/usr/bin:/bin` });
    expect(stderr).toContain("HOME is unset and could not be resolved");
    expect(stderr).toMatch(READY);
    expect(status).toBe(0);
  });

  it("finds a Node.js that only nvm provides (20261227-remove-live-aws/AC-15)", () => {
    // Hide every other Node.js: only these commands on PATH, and no system locations.
    const commands = join(copy, "commands-only");
    mkdirSync(commands);
    for (const name of ["dirname", "ls", "sort"]) {
      const found = ["/usr/bin", "/bin"].map((folder) => join(folder, name)).find((path) => existsSync(path));
      symlinkSync(found!, join(commands, name));
    }
    const launcher = readFileSync(join(copy, "bin/sec-tools-server.sh"), "utf8");
    const withoutSystemNode = launcher.replace(/^ +\/(opt|usr)\/.*\/node\n/gm, "");
    expect(withoutSystemNode).not.toBe(launcher);
    writeFileSync(join(copy, "bin/no-system-node.sh"), withoutSystemNode);

    const home = join(copy, "home");
    const nvm = join(home, ".nvm/versions/node/v24.0.0/bin");
    mkdirSync(nvm, { recursive: true });
    writeFileSync(join(nvm, "node"), `#!/bin/sh\necho from-nvm >&2\nexec "${process.execPath}" "$@"\n`);
    chmodSync(join(nvm, "node"), 0o755);

    const { status, stderr } = launch({ PATH: commands, HOME: home }, "bin/no-system-node.sh");
    expect(stderr).toContain("from-nvm");
    expect(stderr).toMatch(READY);
    expect(status).toBe(0);
  });
});
