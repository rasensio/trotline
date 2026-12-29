/** The script behind `npm test`: a run that hangs ends by itself, and leaves no process behind. */

import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, describe, expect, it, vi } from "vitest";
import { ROOT } from "./compiled-server.js";

const AC_2 = "20261229-tests-on-a-busy-machine/AC-2";
const AC_5 = "20261229-tests-on-a-busy-machine/AC-5";
// Loaded by path: the Docker build compiles this file without the Vitest configuration.
const load = (path: string) => import(pathToFileURL(join(ROOT, path)).href);
const { RUN_LIMIT_MS, STOP_PAUSE_MS, runDepth, runLimit, stopPause } = await load("tools/run-limit.mjs");
const { default: config } = await load("vitest.config.ts");
const SCRIPT = join(ROOT, "tools/run-tests.mjs");
/** For the run that has to reach its limit. Long enough for Vitest to reach the test on a busy machine. */
const SHORT_RUN_LIMIT_MS = 15_000;
/** For the other runs, which end before it. Below the limit of a test, so that no process stays. */
const LONG_RUN_LIMIT_MS = 100_000;

const folders: string[] = [];
afterAll(() => {
  for (const folder of folders) rmSync(folder, { recursive: true, force: true });
});

/** Makes a folder with one test, which starts another program and then does `rest`. */
function makeTest(rest: string, testTimeout: number) {
  const folder = realpathSync(mkdtempSync(join(tmpdir(), "run-tests-")));
  folders.push(folder);
  const pidFile = join(folder, "pids.json");
  writeFileSync(join(folder, "vitest.config.mjs"), `export default { test: { globals: true, pool: "forks", testTimeout: ${testTimeout} } };\n`);
  writeFileSync(
    join(folder, "hangs.test.mjs"),
    `import { spawn } from "node:child_process";
import { existsSync, renameSync, writeFileSync } from "node:fs";
it("never ends", async () => {
  const program = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { stdio: "ignore" });
  writeFileSync("pids.tmp", JSON.stringify([process.pid, program.pid]));
  renameSync("pids.tmp", ${JSON.stringify(pidFile)});
  ${rest}
});
`,
  );
  return { folder, pidFile };
}

/** Code for a test that starts the script on another such test. */
const startInside = (folder: string) =>
  `spawn(process.execPath, [${JSON.stringify(SCRIPT)}], ${JSON.stringify({ cwd: folder, stdio: "ignore" })});`;

/** Starts the script on such a test. */
function startRun(rest: string, testTimeout: number, runLimitMs: number) {
  const { folder, pidFile } = makeTest(rest, testTimeout);
  const script = spawn(process.execPath, [SCRIPT], {
    cwd: folder,
    env: { ...process.env, TEST_RUN_LIMIT_MS: String(runLimitMs) },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  script.stdout.on("data", (data) => (output += data));
  script.stderr.on("data", (data) => (output += data));
  const ended = new Promise<{ code: number | null; output: string }>((resolve) => {
    script.on("close", (code) => resolve({ code, output }));
  });
  return { script, ended, pidFile };
}

function isRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

/** The test process and the program it started are gone. */
async function expectNothingLeft(pidFile: string) {
  const pids: number[] = JSON.parse(readFileSync(pidFile, "utf8"));
  expect(pids).toHaveLength(2);
  // The system may need a moment to clear a process that was stopped.
  try {
    await vi.waitFor(() => expect(pids.filter(isRunning)).toEqual([]), { timeout: 10_000 });
  } catch (error) {
    // A process that loops would keep the machine busy for ever.
    for (const pid of pids.filter(isRunning)) process.kill(pid, "SIGKILL");
    throw error;
  }
}

const LOOPS = "for (;;);";
const WAITS = "await new Promise(() => {});";
const RUN_LIMIT_REACHED = "The time limit of the whole test run was reached";

describe.concurrent("a test that never ends", () => {
  it(`fails the run when it loops without waiting (${AC_2})`, async ({ expect }) => {
    const { ended, pidFile } = startRun(LOOPS, 1_000, SHORT_RUN_LIMIT_MS);
    const { code, output } = await ended;
    expect(output).toContain(RUN_LIMIT_REACHED);
    expect(code).toBe(1);
    await expectNothingLeft(pidFile);
  });

  it(`fails at its own limit when it waits (${AC_2})`, async ({ expect }) => {
    const { ended, pidFile } = startRun(WAITS, 1_000, LONG_RUN_LIMIT_MS);
    const { code, output } = await ended;
    expect(output).toContain("Test timed out in 1000ms");
    expect(output).not.toContain(RUN_LIMIT_REACHED);
    expect(code).toBe(1);
    await expectNothingLeft(pidFile);
  });

  it(`is stopped with the script, as by Ctrl-C (${AC_2})`, async ({ expect }) => {
    const { script, ended, pidFile } = startRun(LOOPS, 1_000, LONG_RUN_LIMIT_MS);
    await vi.waitFor(() => expect(existsSync(pidFile)).toBe(true), { timeout: LONG_RUN_LIMIT_MS });
    script.kill("SIGINT");
    const { code, output } = await ended;
    expect(output).not.toContain(RUN_LIMIT_REACHED);
    expect(code).toBe(1);
    await expectNothingLeft(pidFile);
  });

  it(`is stopped with the script when its run is inside another one (${AC_2}, code-review F4)`, async ({ expect }) => {
    // The inner test ignores the signal, so only the inner script can stop it.
    const inner = makeTest(`process.on("SIGINT", () => {}); ${LOOPS}`, 1_000);
    const outer = startRun(`${startInside(inner.folder)} ${WAITS}`, LONG_RUN_LIMIT_MS, LONG_RUN_LIMIT_MS);
    await vi.waitFor(() => expect(existsSync(inner.pidFile)).toBe(true), { timeout: LONG_RUN_LIMIT_MS });
    outer.script.kill("SIGINT");
    expect((await outer.ended).code).toBe(1);
    await expectNothingLeft(outer.pidFile);
    await expectNothingLeft(inner.pidFile);
  });

  it(`is stopped when the test that started its run fails (${AC_2}, code-review F14)`, async ({ expect }) => {
    const inner = makeTest(LOOPS, 1_000);
    const started = `while (!existsSync(${JSON.stringify(inner.pidFile)})) await new Promise((next) => setTimeout(next, 50));`;
    const outer = startRun(`${startInside(inner.folder)} ${started} throw new Error("failed");`, LONG_RUN_LIMIT_MS, LONG_RUN_LIMIT_MS);
    const { code, output } = await outer.ended;
    expect(output).not.toContain(RUN_LIMIT_REACHED);
    expect(code).toBe(1);
    await expectNothingLeft(outer.pidFile);
    await expectNothingLeft(inner.pidFile);
  });
});

describe("the result of a run", () => {
  it.each([
    ["passes when its test passes", "expect(1).toBe(1)", 0],
    ["fails when its test fails", "expect(1).toBe(2)", 1],
  ])(`%s (${AC_5})`, async (_what, body, expected) => {
    const folder = realpathSync(mkdtempSync(join(tmpdir(), "run-tests-")));
    folders.push(folder);
    writeFileSync(join(folder, "vitest.config.mjs"), "export default { test: { globals: true } };\n");
    writeFileSync(join(folder, "one.test.mjs"), `it("one", () => { ${body}; });\n`);
    const script = spawn(process.execPath, [SCRIPT], { cwd: folder, stdio: "ignore" });
    const code = await new Promise((resolve) => script.on("close", resolve));
    expect(code).toBe(expected);
  });
});

describe("the limits", () => {
  it(`end a run within 8 minutes, and a waiting test before that (${AC_2})`, () => {
    expect(RUN_LIMIT_MS + stopPause(0)).toBeLessThan(8 * 60_000);
    expect(config.test.testTimeout).toBeLessThan(RUN_LIMIT_MS);
    expect(config.test.hookTimeout).toBeLessThan(RUN_LIMIT_MS);
  });

  it(`give a run inside another one half the time to stop (${AC_2}, code-review F13)`, () => {
    expect([0, 1, 2].map(stopPause)).toEqual([STOP_PAUSE_MS, STOP_PAUSE_MS / 2, STOP_PAUSE_MS / 4]);
    expect(runDepth({ TEST_RUN_DEPTH: "1" })).toBe(1);
    expect(runDepth({ TEST_RUN_DEPTH: "10" })).toBe(10);
    for (const value of [undefined, "", "-1", "1.5", "1e3", "abc", "Infinity"]) {
      expect(runDepth({ TEST_RUN_DEPTH: value }), value).toBe(0);
    }
  });

  it(`can be shortened and not removed (${AC_2})`, () => {
    expect(runLimit({ TEST_RUN_LIMIT_MS: "1500" })).toBe(1500);
    expect(runLimit({ TEST_RUN_LIMIT_MS: String(RUN_LIMIT_MS) })).toBe(RUN_LIMIT_MS);
    for (const value of [undefined, "", "0", "-1", "1.5", "1e3", "abc", "Infinity", String(RUN_LIMIT_MS + 1)]) {
      expect(runLimit({ TEST_RUN_LIMIT_MS: value }), value).toBe(RUN_LIMIT_MS);
    }
  });
});
