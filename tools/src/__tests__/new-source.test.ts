/**
 * Registers a made-up source in a copy of the repository. The tests that fail there have to be those that
 * docs/adding-a-source.md lists, and they have to pass once the steps of that document are done.
 *
 * Only the test files that name the list of sources, or import their registration, are run. A whole second test run would take too long.
 *
 * Verifies:
 * 20270101-new-source-fails-tests/AC-3, 20270101-new-source-fails-tests/AC-4
 * 20270101-new-source-fails-tests/AC-5, 20270101-new-source-fails-tests/AC-6
 */

import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SCOPED_SOURCES } from "../types.js";
import { ROOT, read } from "./imports.js";
import { testFiles } from "./time-limits.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20270101-new-source-fails-tests/AC-${n}`).join(", ");
const DOCUMENT = "docs/adding-a-source.md";
const SETUP_LIMIT_MS = 5 * 60_000;
/** For all programs together. Shorter than the limit of the setup, so that one that hangs is stopped and its output is shown. */
const PROGRAMS_LIMIT_MS = 4 * 60_000;

/** Random, so that no file of the repository can name it. */
const NAME = `madeUp${randomUUID().slice(0, 8)}`;

/** The test files in the table of the document. */
const listed = read(DOCUMENT)
  .split("\n| Test file |")[1]
  .split("\n\n")[0]
  .split("\n")
  .slice(2)
  .map((row) => /^\| `([^`]+)` \|/.exec(row)?.[1]);
// Loaded by path: the Docker build compiles this file without the Vitest configuration.
const { default: config } = await import(pathToFileURL(join(ROOT, "vitest.config.ts")).href);
const chosen = testFiles(config.test.include, config.test.exclude)
  .filter((file) => basename(file) !== "new-source.test.ts" && /SCOPED_SOURCES|list_sources|reference-results|backends\/sources\.js/.test(read(file)));

const temporary = realpathSync(mkdtempSync(join(tmpdir(), "new-source-")));
afterAll(() => rmSync(temporary, { recursive: true, force: true }));

// --- The copies ---------------------------------------------------------------------------------------

const NOT_COPIED = [".claude", "node_modules", "dist", "coverage"];
const git = (...args: string[]) => execFileSync("git", ["ls-files", "-z", ...args], { cwd: ROOT, encoding: "utf8" }).split("\0").filter(Boolean);
/**
 * The files that git has, and new ones that it does not ignore: a source that somebody is adding needs its
 * own. Under evidence/ only those that git has, because a folder there can be a real case.
 */
const filesToCopy = () =>
  [...new Set([...git("--cached"), ...git("--others", "--exclude-standard", "--", ".", ":!evidence")])].filter(
    (path) => !NOT_COPIED.includes(path.split("/")[0]) && !/^\.env(\.|$)/.test(basename(path)) && existsSync(join(ROOT, path)),
  );
function copyRepository(name: string): string {
  const copy = join(temporary, name);
  mkdirSync(copy);
  for (const path of filesToCopy()) cpSync(join(ROOT, path), join(copy, path), { recursive: true });
  symlinkSync(join(ROOT, "node_modules"), join(copy, "node_modules"));
  return copy;
}

/** Fails when the place for the text is not there, so that no step is left out without notice. */
function change(copy: string, file: string, place: RegExp, replacement: string): void {
  const before = readFileSync(join(copy, file), "utf8");
  const after = before.replace(place, replacement);
  if (after === before) throw new Error(`${file} has no place for the made-up source: ${place}`);
  writeFileSync(join(copy, file), after);
}

function register(copy: string): void {
  change(copy, "tools/src/types.ts", /(export const SCOPED_SOURCES = \[[^\]]+)\]/, `$1, "${NAME}"]`);
  change(copy, "tools/src/backends/sources.ts", /(export const SOURCES: Sources = \{\n[\s\S]*?)(\n  findings:)/, `$1\n  ${NAME}: { fixedFiles: [], load: loadLines, format: OCSF },$2`);
}

/**
 * What the document says to do for each test file. It is done for every source that lacks it: somebody who
 * has just registered a real one has these steps still to do, and this test must not fail for that.
 */
async function doTheSteps(copy: string): Promise<Finished> {
  for (const name of [...SCOPED_SOURCES, NAME]) {
    if (!read("docs/bundle-manifest.md").includes(`\n| \`${name}\` |`)) {
      change(copy, "docs/bundle-manifest.md", /(\n\| Source \|[^\n]*(?:\n\|[^\n]*)+)/, `$1\n| \`${name}\` | A new source |`);
    }
    if (!read("README.md").includes(`\`${name}\``)) change(copy, "README.md", /(The names in the configuration are\s+)/, `$1\`${name}\`, `);
  }
  return run(copy, "npm", "run", "reference:update");
}

/** Every file of a copy that differs from the other one, or is in only one of them. */
function differences(one: string, other: string): string[] {
  const filesOf = (copy: string) =>
    readdirSync(copy, { recursive: true, encoding: "utf8" }).filter((path) => !/^(node_modules|dist)(\/|$)/.test(path) && statSync(join(copy, path)).isFile());
  const [inOne, inOther] = [new Set(filesOf(one)), new Set(filesOf(other))];
  return [...new Set([...inOne, ...inOther])]
    .filter((path) => !inOne.has(path) || !inOther.has(path) || !readFileSync(join(one, path)).equals(readFileSync(join(other, path))))
    .sort();
}

// --- The programs -------------------------------------------------------------------------------------

interface Finished {
  status: number | null;
  output: string;
}

/** When the programs have to be finished. The setup sets it. */
let stopAt = 0;

/**
 * Does not block, so that both copies are tested at the same time. The programs get a low priority, and the
 * test runs one worker each: more work beside them made tests fail that compare processor times.
 * Found by code-review F11 of 20270101-new-source-fails-tests.
 */
function run(copy: string, program: string, ...args: string[]): Promise<Finished> {
  // Vitest tells its own processes apart by these. An inner run has to start without them.
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith("VITEST")));
  return new Promise((resolve, reject) => {
    const child = spawn("nice", ["-n", "10", program, ...args], { cwd: copy, env, stdio: ["ignore", "pipe", "pipe"], timeout: Math.max(1, Math.round(stopAt - performance.now())) });
    let output = "";
    for (const stream of [child.stdout, child.stderr]) stream.setEncoding("utf8").on("data", (text: string) => (output += text));
    child.on("error", reject);
    // A program that it started can keep the output open. tools/run-tests.mjs stops that one at the end of the run.
    child.on("exit", () => {
      if (child.killed) setTimeout(() => [child.stdout, child.stderr].forEach((stream) => stream.destroy()), 1_000);
    });
    child.on("close", (status) =>
      child.killed ? reject(new Error(`Stopped at the time limit: ${[program, ...args].join(" ")}\n${output}`)) : resolve({ status, output }),
    );
  });
}

interface Tested {
  files: string[];
  failed: string[];
  output: string;
}

async function runTests(copy: string): Promise<Tested> {
  const report = `${copy}.json`;
  const { output } = await run(
    copy, process.execPath, "node_modules/vitest/vitest.mjs", "run", ...chosen,
    "--maxWorkers=1", "--cache=false", "--reporter=default", "--reporter=json", `--outputFile.json=${report}`,
  );
  let results: { name: string; status: string }[];
  try {
    results = JSON.parse(readFileSync(report, "utf8")).testResults;
  } catch (error) {
    throw new Error(`The tests in the copy gave no report.\n${output}`, { cause: error });
  }
  const names = (of: typeof results) => of.map(({ name }) => relative(copy, name)).sort();
  return { files: names(results), failed: names(results.filter(({ status }) => status !== "passed")), output };
}

// --- The tests ----------------------------------------------------------------------------------------

describe("a made-up source that is registered and has nothing else", () => {
  let types: Finished;
  let steps: Finished;
  let changedBySteps: string[];
  let registered: Tested;
  let done: Tested;

  beforeAll(async () => {
    stopAt = performance.now() + PROGRAMS_LIMIT_MS;
    const [first, second] = ["registered", "done"].map(copyRepository);
    for (const copy of [first, second]) register(copy);
    [types, steps] = await Promise.all([run(first, process.execPath, "node_modules/typescript/bin/tsc", "--noEmit"), doTheSteps(second)]);
    changedBySteps = differences(first, second);
    [registered, done] = await Promise.all([runTests(first), runTests(second)]);
  }, SETUP_LIMIT_MS);

  it(`is tested with every test file of the document (${ac(3)})`, () => {
    expect(chosen).toEqual(expect.arrayContaining(listed));
    expect(registered.files, registered.output).toEqual(chosen);
    expect(done.files, done.output).toEqual(chosen);
  });

  it(`fails the tests in the files of the document, and no other (${ac(3, 4)})`, () => {
    expect(registered.failed, registered.output).toEqual([...listed].sort());
  });

  it(`passes the type check (${ac(5)})`, () => {
    expect(types.status, types.output).toBe(0);
  });

  it(`passes every test when the steps are done, which change only documents and stored answers (${ac(6)})`, () => {
    expect(steps.status, steps.output).toBe(0);
    expect(changedBySteps).toEqual([
      "README.md",
      "docs/bundle-manifest.md",
      "evaluation/reference-results/demo-incident/list_sources/all.json",
      "evaluation/reference-results/sample-incident/list_sources/all.json",
    ]);
    expect(done.failed, done.output).toEqual([]);
  });
});
