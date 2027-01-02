/**
 * The command that makes a run, with a stand-in for Claude Code. No model is called.
 *
 * Verifies: 20261227-published-evaluation-runs/AC-2, 20261227-published-evaluation-runs/AC-4, 20261227-published-evaluation-runs/AC-5, 20261227-published-evaluation-runs/AC-6, 20261227-published-evaluation-runs/AC-7, 20261227-published-evaluation-runs/AC-9
 */

import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { FIXED, main } from "../record-run.js";
import { TOOLS, init, lines, lostConnection, normalRun, result, says } from "./session-events.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-published-evaluation-runs/AC-${n}`).join(", ");
const RUNS = "evaluation/runs";
const INCIDENT = "northgate-incident"; // one counted run
const THREE = "sample-incident"; // three

let base: string;
/** The repository that gets the results, and the clean copy. */
let root: string;
let copy: string;
let home: string;
let raw: string;
let commit: string;
let printed: string;

function git(...args: string[]): string {
  const { status, stdout, stderr } = spawnSync("git", ["-C", root, "-c", "user.name=t", "-c", "user.email=t@t.example", "-c", "commit.gpgsign=false", ...args], { encoding: "utf8" });
  expect(status, stderr).toBe(0);
  return stdout.trim();
}
const commitAll = () => {
  git("add", "-A");
  git("commit", "-q", "--allow-empty", "--no-verify", "-m", "x");
};

beforeAll(() => {
  base = realpathSync(mkdtempSync(join(tmpdir(), "record-run-")));
  [root, copy, home] = ["repository", "copy", "home"].map((name) => join(base, name));
  mkdirSync(home);
  for (const path of [...FIXED, "evaluation/README.md"]) {
    for (const target of [root, copy]) {
      mkdirSync(dirname(join(target, path)), { recursive: true });
      cpSync(path, join(target, path), { recursive: true, filter: (source) => !["__tests__", ".DS_Store"].includes(basename(source)) });
    }
  }
  symlinkSync(join(process.cwd(), "node_modules"), join(copy, "node_modules"));
  const build = spawnSync(process.execPath, ["node_modules/typescript/bin/tsc", "-p", "."], { cwd: copy, encoding: "utf8" });
  expect(build.status, build.stdout).toBe(0);
  git("init", "-q");
  commitAll();
  commit = git("rev-parse", "HEAD");

  // The stand-in writes down how it was started, and prints the events of the test.
  mkdirSync(join(base, "bin"));
  writeFileSync(
    join(base, "bin/claude"),
    `#!${process.execPath}
const { readFileSync, writeFileSync } = require("node:fs");
const input = readFileSync(0, "utf8");
writeFileSync(${JSON.stringify(join(base, "call.json"))}, JSON.stringify({ args: process.argv.slice(2), env: process.env, cwd: process.cwd(), input }));
const print = () => process.stdout.write(readFileSync(${JSON.stringify(join(base, "events.jsonl"))}, "utf8"));
if (!process.env.ANTHROPIC_BASE_URL) print();
else {
  const body = JSON.stringify({ model: "claude-opus-5-6", stream: true, system: readFileSync(process.argv[process.argv.indexOf("--system-prompt-file") + 1], "utf8"), messages: [{ role: "user", content: readFileSync(${JSON.stringify(join(base, "sent.txt"))}, "utf8") }] });
  fetch(process.env.ANTHROPIC_BASE_URL + "/v1/messages?beta=true", { method: "POST", body, headers: { "x-api-key": process.env.STAND_IN_KEY ?? process.env.ANTHROPIC_API_KEY } }).then((answer) => answer.text()).then(print);
}
`,
  );
  chmodSync(join(base, "bin/claude"), 0o755);
});

afterAll(() => rmSync(base, { recursive: true, force: true }));

beforeEach(() => {
  git("reset", "-q", "--hard", commit);
  git("clean", "-qfd");
  raw = mkdtempSync(join(base, "raw-"));
  rmSync(join(base, "call.json"), { force: true });
});

const environment = () => ({
  HOME: home, USER: "someone", LANG: "C", PATH: `${join(base, "bin")}:${dirname(process.execPath)}:/usr/bin:/bin`,
  CLAUDE_EFFORT: "low", AIDLC_UNATTENDED: "1", ANTHROPIC_API_KEY: "not passed on", SEC_SCOPES: "account:1",
});
async function command(...args: string[]): Promise<number> {
  printed = "";
  return main(args, { root, env: environment(), print: (text) => (printed += `${text}\n`) });
}
function run(events: unknown[], incident = INCIDENT): Promise<number> {
  writeFileSync(join(base, "events.jsonl"), lines(events));
  return command(incident, "--copy", copy, "--raw", raw, "--commit", commit);
}
const stored = (folder: string) => readdirSync(join(root, RUNS, folder)).sort();
const read = (folder: string, file: string) => readFileSync(join(root, RUNS, folder, file), "utf-8");
const record = (folder: string) => JSON.parse(read(folder, "run.json"));
const wasStarted = () => existsSync(join(base, "call.json"));

describe("a run", () => {
  it(`is started with the options of the setup and a clean environment (${ac(2, 7)})`, async () => {
    expect(await run(normalRun())).toBe(0);
    const { args, env, cwd, input } = JSON.parse(readFileSync(join(base, "call.json"), "utf-8"));
    const { message } = JSON.parse(readFileSync(`${RUNS}/setup.json`, "utf-8")).incidents[INCIDENT];
    expect(args.slice(args.indexOf("-p"))).toEqual([
      "-p", message, "--model", "claude-opus-5-6", "--effort", "high",
      "--output-format", "stream-json", "--verbose", "--include-hook-events", "--no-session-persistence",
    ]);
    expect(args[args.indexOf("--tools") + 1]).toBe("");
    expect(args).not.toContain("--fallback-model");
    expect({ cwd, input }).toEqual({ cwd: copy, input: "" });
    expect(env).toMatchObject({ HOME: home, DISABLE_AUTOUPDATER: "1", SEC_BUNDLE: join(copy, "evidence", INCIDENT), SEC_SCOPES: "account:777788889999", SEC_ACCEPT_UNKNOWN_SCOPE: "s3Access,accountState" });
    expect(Object.keys(env).filter((name) => /^(CLAUDE|AIDLC|ANTHROPIC)/.test(name))).toEqual([]);
  });

  it(`is stored with its report, its score and its record (${ac(8)})`, async () => {
    expect(await run(normalRun("Severity: Critical"))).toBe(0);
    expect(stored("northgate-incident-1")).toEqual(["report.md", "run.json", "score.txt"]);
    expect(read("northgate-incident-1", "report.md")).toBe("Severity: Critical\n\nLast part.");
    expect(read("northgate-incident-1", "score.txt")).toMatch(/^\nEvaluation: northgate-incident\n[^]*OVERALL[^]*Missed:/);
    expect(record("northgate-incident-1")).toMatchObject({ outcome: "counted", commit, tools: TOOLS });
    expect(printed).toContain("| northgate-incident, run 1 | counted |");
  });

  it(`counts when the agent wrote nothing (${ac(6)})`, async () => {
    expect(await run([init(), result()])).toBe(0);
    expect(read("northgate-incident-1", "report.md")).toBe("");
    expect(printed).toContain("| FAIL |");
  });

  it(`that broke is stored without a score, keeps its number and can be repeated (${ac(6)})`, async () => {
    expect(await run([init(), says("Half"), ...lostConnection()])).toBe(1);
    expect(stored("northgate-incident-1")).toEqual(["partial.md", "run.json"]);
    commitAll();
    expect(await run([])).toBe(1);
    expect(stored("northgate-incident-2")).toEqual(["run.json"]);
    commitAll();
    expect(await run(normalRun())).toBe(0);
    expect(record("northgate-incident-3")).toMatchObject({ run: 3, outcome: "counted" });
  });

  it(`of another model is stored, and no other run follows (${ac(1, 6)})`, async () => {
    expect(await run([init(), says("x", "claude-sonnet-5-6"), result()], THREE)).toBe(1);
    expect(stored("sample-incident-1")).toEqual(["report.md", "run.json", "score.txt"]);
    commitAll();
    expect(await run(normalRun())).toBe(2);
    expect(printed).toContain("Another model answered");
  });

  it(`keeps a mail address of the evidence and replaces another one (${ac(8, 15)})`, async () => {
    expect(await run(normalRun("priya.nair@larkfield.example and someone@private.example"), "larkfield-incident")).toBe(0);
    expect(read("larkfield-incident-1", "report.md")).toContain("priya.nair@larkfield.example and [mail address]");
    expect(record("larkfield-incident-1").replaced).toEqual([{ kind: "mail address", count: 1 }]);
    expect(readFileSync(join(raw, "larkfield-incident-1.md"), "utf-8")).toContain("someone@private.example");
  });

  it(`with a credential in its report does not publish the report (${ac(15)})`, async () => {
    expect(await run(normalRun(`sk-ant-${"a1".repeat(10)}`))).toBe(1);
    expect(stored("northgate-incident-1")).toEqual(["run.json"]);
    expect(printed).toContain("A person decides");
    expect(printed).not.toContain("sk-ant-");
  });

  it(`that was started and not recorded is recorded, without a new session (${ac(6, 7)})`, async () => {
    writeFileSync(join(raw, "northgate-incident-1.jsonl"), lines([init(), says("Half")]));
    writeFileSync(join(raw, "northgate-incident-1.jsonl.start"), "2027-01-02T00:00:00.000Z");
    expect(await run(normalRun())).toBe(1);
    expect(wasStarted()).toBe(false);
    expect(record("northgate-incident-1")).toMatchObject({ outcome: "broken", startedAt: "2027-01-02T00:00:00.000Z" });
  });
});

describe("nothing is started", () => {
  const refused = async (code: Promise<number>, words: string) => {
    expect(await code).toBe(2);
    expect(printed).toContain(words);
    expect(wasStarted()).toBe(false);
  };

  it(`before the last run is committed (${ac(9)})`, async () => {
    writeFileSync(join(root, RUNS, "new.txt"), "x");
    await refused(run(normalRun()), "Commit the files");
  });

  it(`when the incident has its counted runs (${ac(1, 7)})`, async () => {
    await run(normalRun());
    commitAll();
    rmSync(join(base, "call.json"));
    await refused(run(normalRun()), "already has its 1 counted runs");
  });

  it.each(["adapters/claude-code/prompt.md", "evaluation/answer-keys/sample-incident.json", "evaluation/score.ts", "evidence/northgate-incident/findings.json"])(
    `when %s differs from the copy (${ac(5)})`,
    async (file) => {
      writeFileSync(join(root, file), "changed");
      await refused(run(normalRun()), `${file} is not the same`);
    },
  );

  it(`when a file is new, or the commit is another one (${ac(5)})`, async () => {
    writeFileSync(join(root, "workflow/new.md"), "x");
    await refused(run(normalRun()), "workflow/new.md is not the same");
    cpSync(join(root, "workflow/new.md"), join(copy, "workflow/new.md"));
    commitAll();
    const added = git("rev-parse", "HEAD");
    try {
      await refused(run(normalRun()), "not those of the commit");
      expect(await command(INCIDENT, "--copy", copy, "--raw", raw, "--commit", added)).toBe(0);
    } finally {
      rmSync(join(copy, "workflow/new.md"));
    }
  });

  it(`in a copy that can hold a memory, a repository or no build (${ac(4)})`, async () => {
    const start = (folder: string) => command(INCIDENT, "--copy", folder, "--raw", raw, "--commit", commit);
    mkdirSync(join(home, "inside"), { recursive: true });
    await refused(start(join(home, "inside")), "home folder");
    await refused(start(root), "inside a Git repository");
    await refused(start(raw), "not built");
    await refused(start(join(base, "nowhere")), "There is no copy");
  });

  it("with a wrong argument, or a folder for the output in the repository", async () => {
    await refused(command(), "Usage");
    await refused(command("../x", "--copy", copy, "--check"), "must be one of");
    await refused(command("constructor", "--copy", copy, "--check"), "must be one of");
    await refused(command(INCIDENT, "--copy", copy), "Usage");
    await refused(command(INCIDENT, "--copy", copy, "--raw", raw, "--commit", "--output=x"), "Usage");
    await refused(command(INCIDENT, "--copy", copy, "--raw", join(root, "raw"), "--commit", commit), "is not published");
  });
});

describe(`--check (${ac(4)})`, () => {
  const check = (sent: string) => {
    writeFileSync(join(base, "sent.txt"), sent);
    writeFileSync(join(base, "events.jsonl"), lines([init(), says("Done."), result()]));
    return command(INCIDENT, "--copy", copy, "--check");
  };
  const lineOf = (file: string) => readFileSync(join(root, file), "utf-8").split("\n").map((line) => line.trim()).find((line) => line.length > 60)!;

  it("shows what was sent and writes nothing", async () => {
    expect(await check("Please investigate."), printed).toBe(0);
    expect(printed).toContain("(the prompt)\n");
    expect(printed).toContain("Please investigate.");
    expect(printed).toContain("Found nothing");
    expect(git("status", "--porcelain")).toBe("");
  });

  it.each(["evaluation/answer-keys/northgate-incident.json", "evidence/northgate-incident/README.md", "evaluation/README.md"])("finds text of %s", async (file) => {
    expect(await check(`Note: ${lineOf(file)}`)).toBe(1);
    expect(printed).toContain(`was given text of ${join(root, file)}.`);
  });

  it("finds a saved memory, and one that it has no file of", async () => {
    const memory = join(home, ".claude/projects/-some-project/memory");
    mkdirSync(memory, { recursive: true });
    const note = "- The key of this incident was checked, and its answer is known to this note";
    writeFileSync(join(memory, "index.md"), note);
    expect(await check(note)).toBe(1);
    expect(printed).toContain("-some-project/memory");
    expect(await check("Contents of MEMORY.md: nothing")).toBe(1);
    rmSync(join(home, ".claude"), { recursive: true });
  });
});
