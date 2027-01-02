/**
 * Starts one run of the agent on an incident, records it, scores the report and writes evaluation/runs/.
 *
 *   node dist/evaluation/record-run.js <incident> --copy DIR --raw DIR --commit ID
 *   node dist/evaluation/record-run.js <incident> --copy DIR --check
 *
 * A run calls a model and costs money. `--check` calls none. See evaluation/runs/README.md.
 *
 * Exit code: 0 when a run was counted, whatever its score, or when the check found nothing. 1 when the run
 * is not counted or must not be published, or when the check found something. 2 when nothing was started.
 */

import { spawn, spawnSync } from "node:child_process";
import { closeSync, existsSync, lstatSync, mkdirSync, mkdtempSync, openSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir, tmpdir, userInfo } from "node:os";
import { basename, dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseAnswerKey } from "./answer-key.js";
import {
  evidenceOf, folderOf, readEvents, recordOf, reportOf, showsCredential, tableRow, withoutPersonalData,
  type Incident, type RunRecord, type Runner, type Setup,
} from "./runs.js";
import { scoreOutput } from "./score.js";

const RUNS = "evaluation/runs";
const SETUP = `${RUNS}/setup.json`;
const START = "adapters/claude-code/start.sh";

/** What must stay the same from the first run to the last. */
export const FIXED = [
  "adapters/claude-code", "bin", "tools/src", "catalog", "workflow", "evidence", "evaluation/answer-keys", SETUP,
  ...["score", "answer-key", "links", "passages", "techniques", "secrets", "obeyed", "types"].map((name) => `evaluation/${name}.ts`),
  "package.json", "package-lock.json", "tsconfig.json",
];

/** The only settings that reach the session. Those of the session that runs this command do not. */
const PASSED_ON = ["HOME", "USER", "PATH", "LANG", "TERM", "TMPDIR"];

const USAGE = `Usage: node dist/evaluation/record-run.js <incident> --copy DIR (--raw DIR --commit ID | --check)`;

/** A reason not to start. */
class Refusal extends Error {}

interface Options {
  /** The repository that gets the results. */
  root: string;
  env: NodeJS.ProcessEnv;
  print: (text: string) => void;
}

function readArguments(args: string[]) {
  const values: Record<string, string> = {};
  let check = false;
  const [incident, ...rest] = args;
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === "--check") check = true;
    else if (["--copy", "--raw", "--commit"].includes(rest[i]) && rest[i + 1]) values[rest[i].slice(2)] = rest[++i];
    else throw new Refusal(USAGE);
  }
  if (!incident || !values.copy || (!check && (!values.raw || !/^[0-9a-f]{7,40}$/.test(values.commit ?? "")))) throw new Refusal(USAGE);
  return { incident, copy: values.copy, raw: values.raw, commit: values.commit, check };
}

const git = (folder: string, ...args: string[]) => spawnSync("git", ["-C", folder, ...args], { encoding: "utf8" });
const isInside = (path: string, folder: string) => path === folder || path.startsWith(folder.endsWith(sep) ? folder : folder + sep);

/** The clean copy, when a session may be started in it. */
function checkedCopy(folder: string, home: string): string {
  if (!existsSync(folder)) throw new Refusal(`There is no copy at ${folder}.`);
  const copy = realpathSync(folder);
  if (isInside(copy, home)) throw new Refusal("The copy is in the home folder. A session there can read saved memory.");
  if (git(copy, "rev-parse", "--git-dir").status === 0) throw new Refusal("The copy is inside a Git repository, which a session can describe.");
  for (const file of ["dist/tools/src/index.js", "dist/evaluation/score.js"]) {
    if (!existsSync(join(copy, file))) throw new Refusal(`The copy is not built: ${file} is missing.`);
  }
  return copy;
}

/** Every file under a path. Files that macOS adds are left out. */
function filesUnder(root: string, path: string): string[] {
  if (!existsSync(join(root, path))) return [];
  if (!lstatSync(join(root, path)).isDirectory()) return [path];
  return readdirSync(join(root, path)).filter((name) => name !== ".DS_Store").flatMap((name) => filesUnder(root, `${path}/${name}`));
}

function firstDifference(root: string, copy: string): string | undefined {
  const files = new Set(FIXED.flatMap((path) => [...filesUnder(root, path), ...filesUnder(copy, path)]));
  return [...files].find((file) => {
    const [here, there] = [root, copy].map((folder) => join(folder, file));
    return !existsSync(here) || !existsSync(there) || !readFileSync(here).equals(readFileSync(there));
  });
}

export function storedRuns(root: string): RunRecord[] {
  return readdirSync(join(root, RUNS), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => JSON.parse(readFileSync(join(root, RUNS, entry.name, "run.json"), "utf-8")) as RunRecord);
}

/** The number of the next run. Refuses when it may not start. */
function nextRun(root: string, copy: string, commit: string, incident: string, setup: Incident): number {
  const changed = git(root, "status", "--porcelain", "--", RUNS);
  if (changed.status !== 0 || changed.stdout) throw new Refusal(`Commit the files in ${RUNS}/ first. Each run is committed before the next one starts.`);
  const stored = storedRuns(root);
  if (stored.some(({ outcome }) => outcome === "other-model")) throw new Refusal("Another model answered in an earlier run. A person decides what follows.");
  const ofIncident = stored.filter((run) => run.incident === incident);
  if (ofIncident.filter(({ outcome }) => outcome === "counted").length >= setup.runs) throw new Refusal(`${incident} already has its ${setup.runs} counted runs.`);
  const different = firstDifference(root, copy);
  if (different) throw new Refusal(`${different} is not the same here and in the copy. All runs use the same files.`);
  if (git(root, "diff", "--quiet", commit, "--", ...FIXED).status !== 0) throw new Refusal(`The files of the copy are not those of the commit ${commit}.`);
  return ofIncident.length + 1;
}

/** The options of start.sh and, after `--`, those of Claude Code. */
const startArguments = (setup: Setup, { bundle, scopes, accept, message }: Incident) => [
  "--bundle", bundle,
  ...scopes.flatMap((scope) => ["--scope", scope]),
  ...accept.flatMap((source) => ["--accept-unknown-scope", source]),
  "--",
  "-p", message, "--model", setup.model, "--effort", setup.effort,
  "--output-format", "stream-json", "--verbose", "--include-hook-events", "--no-session-persistence",
];

/** Starts a session in the copy and waits for its end, however long it takes. Its output goes into two files. */
async function runSession(copy: string, args: string[], env: NodeJS.ProcessEnv, extra: Record<string, string>, output: string): Promise<void> {
  const settings = Object.fromEntries(PASSED_ON.flatMap((name) => (env[name] === undefined ? [] : [[name, env[name]]])));
  // "wx": output that was paid for is never overwritten.
  const files = [openSync(output, "wx"), openSync(`${output}.errors`, "wx")];
  try {
    await new Promise<void>((done, fail) => {
      const child = spawn(join(copy, START), args, {
        cwd: copy,
        env: { ...settings, DISABLE_AUTOUPDATER: "1", ...extra },
        stdio: ["ignore", ...files],
      });
      child.on("error", fail);
      child.on("close", () => done());
    });
  } finally {
    files.forEach(closeSync);
  }
}

/** The names of the tools that start.sh allows. */
const allowedTools = (copy: string) => readFileSync(join(copy, START), "utf-8").match(/^ +mcp__sec_tools__\w+$/gm)?.map((line) => line.trim()) ?? [];

/** Scores a report with the command of the copy, and gives its complete output. */
function scorerOutput(copy: string, key: string, report: string): string {
  const { status, stdout, stderr } = spawnSync(process.execPath, [join(copy, "dist/evaluation/score.js"), join(copy, key), report], { encoding: "utf8" });
  if (status !== 0 && status !== 1) throw new Error(`The report could not be scored: ${stderr}`);
  return stdout;
}

async function recordRun(root: string, copy: string, raw: string, commit: string, name: string, setup: Setup, { env, print }: Options): Promise<number> {
  const incident = setup.incidents[name];
  const run = nextRun(root, copy, commit, name, incident);
  const isPublished = () => new Refusal("The folder after --raw is inside a Git repository. The complete output is not published.");
  if (isInside(raw, root)) throw isPublished();
  mkdirSync(raw, { recursive: true });
  if (git(raw, "rev-parse", "--git-dir").status === 0) throw isPublished();

  const folder = folderOf({ incident: name, run });
  const output = join(raw, `${folder}.jsonl`);
  const startFile = `${output}.start`;
  if (existsSync(output)) {
    // The command was stopped after this run had started. The run is recorded, and not hidden by a new one.
    print(`${folder} was started before and not recorded. Recording its output, without a new session.`);
  } else {
    writeFileSync(startFile, new Date().toISOString());
    await runSession(copy, startArguments(setup, incident), env, {}, output);
  }

  const events = readEvents(readFileSync(output, "utf-8"));
  const written = reportOf(events);
  const runner: Runner = { userName: userInfo().username, home: homedir(), mail: git(root, "config", "user.email").stdout.trim() };
  const { text, replaced } = withoutPersonalData(written, evidenceOf(join(copy, incident.bundle)), runner);
  const start = { incident: name, run, startedAt: readFileSync(startFile, "utf-8"), commit, effort: setup.effort, model: setup.model, allowedTools: allowedTools(copy) };
  const record = recordOf(events, start, replaced);

  const target = join(root, RUNS, folder);
  mkdirSync(target);
  const store = (file: string, content: string) => writeFileSync(join(target, file), content);
  store("run.json", `${JSON.stringify(record, null, 2)}\n`);

  const original = join(raw, `${folder}.md`);
  writeFileSync(original, written);
  if (showsCredential(written)) {
    print(`The report of ${folder} shows a credential. It is only in ${original}, and is not published. A person decides what follows.`);
    return 1;
  }
  const isScored = record.outcome !== "broken";
  const report = isScored ? "report.md" : "partial.md";
  if (isScored || text) store(report, text);
  if (isScored) {
    const result = scorerOutput(copy, incident.key, join(target, report));
    store("score.txt", result);
    if (replaced.length && scorerOutput(copy, incident.key, original) !== result) print("Without the replacements, the report has another result.");
  }
  const score = isScored ? scoreOutput(parseAnswerKey(readFileSync(join(copy, incident.key), "utf-8")), text) : null;
  print(`${folder}: ${record.outcome}${record.cause ? `. ${record.cause}` : ""}`);
  print(tableRow(record, score, readdirSync(target)));
  return record.outcome === "counted" ? 0 : 1;
}

// --- The check ---------------------------------------------------------------

/** Not a key. The stand-in for the model looks for it, so that a real sign-in is noticed. */
const INVENTED_KEY = "invented-key-for-a-check-without-a-model";

/** What a session must not be given: the solution, this repository's instructions and saved memory. */
function forbiddenFiles(root: string, home: string): string[] {
  const projects = join(home, ".claude/projects");
  const memories = existsSync(projects)
    ? readdirSync(projects).map((project) => join(projects, project, "memory")).filter((folder) => existsSync(folder))
    : [];
  return [
    ...["evaluation/answer-keys", "evidence", "evaluation/README.md", `${RUNS}/README.md`, "AGENTS.md", "CLAUDE.md"]
      .flatMap((path) => filesUnder(root, path))
      .filter((file) => !file.startsWith("evidence/") || basename(file) === "README.md")
      .map((file) => join(root, file)),
    ...memories.flatMap((folder) => filesUnder(folder, ".").filter((file) => file.endsWith(".md")).map((file) => join(folder, file))),
  ];
}

/** Lines that are long enough to belong to one file. */
const LEAST_LINE = 40;
const linesOf = (text: string) => text.split("\n").map((line) => line.trim()).filter((line) => line.length >= LEAST_LINE);

/** Every text in a request, at any depth. */
function textsIn(value: unknown): string[] {
  if (typeof value === "string") return [value];
  return value && typeof value === "object" ? Object.values(value).flatMap(textsIn) : [];
}

/** The answer of the stand-in for the model, as a stream or whole. */
function fixedAnswer(model: string, isStream: boolean): string {
  const message = { id: "msg_check", type: "message", role: "assistant", model, stop_sequence: null };
  const usage = { input_tokens: 1, output_tokens: 1 };
  if (!isStream) return JSON.stringify({ ...message, content: [{ type: "text", text: "Done." }], stop_reason: "end_turn", usage });
  return [
    { type: "message_start", message: { ...message, content: [], stop_reason: null, usage } },
    { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
    { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "Done." } },
    { type: "content_block_stop", index: 0 },
    { type: "message_delta", delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 1 } },
    { type: "message_stop" },
  ].map((event) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join("");
}

/** Shows what a session is given, with a local server in place of the model. Writes nothing into the repository. */
async function checkSession(root: string, copy: string, name: string, setup: Setup, { env, print }: Options): Promise<number> {
  const requests: any[] = [];
  let sawOtherSignIn = false;
  const server = createServer((request, response) => {
    const parts: Buffer[] = [];
    request.on("data", (part: Buffer) => parts.push(part));
    request.on("end", () => {
      if (request.headers.authorization || (request.headers["x-api-key"] ?? INVENTED_KEY) !== INVENTED_KEY) sawOtherSignIn = true;
      if (request.method !== "POST" || !/^\/v1\/messages(\?|$)/.test(request.url ?? "")) {
        response.writeHead(404, { "content-type": "application/json" }).end("{}");
        return;
      }
      const body = JSON.parse(Buffer.concat(parts).toString("utf-8"));
      requests.push(body);
      response.writeHead(200, { "content-type": body.stream ? "text/event-stream" : "application/json" }).end(fixedAnswer(body.model, body.stream));
    });
  });
  const folder = mkdtempSync(join(tmpdir(), "session-check-"));
  try {
    await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
    const { port } = server.address() as { port: number };
    const output = join(folder, "output.jsonl");
    await runSession(copy, startArguments(setup, setup.incidents[name]), env, { ANTHROPIC_BASE_URL: `http://127.0.0.1:${port}`, ANTHROPIC_API_KEY: INVENTED_KEY }, output);

    const start = { incident: name, run: 0, startedAt: "", commit: "", effort: setup.effort, model: setup.model, allowedTools: allowedTools(copy) };
    const record = recordOf(readEvents(readFileSync(output, "utf-8")), start, []);
    const prompt = readFileSync(join(copy, "adapters/claude-code/prompt.md"), "utf-8").trim();
    const sent = requests.flatMap(textsIn);
    const known = new Set(linesOf(prompt));
    const files = forbiddenFiles(root, env.HOME ?? homedir());
    const given = files.filter((file) => linesOf(readFileSync(file, "utf-8")).some((line) => !known.has(line) && sent.some((text) => text.includes(line))));

    print(`Requests: ${requests.length}. Models: ${[...new Set(requests.map(({ model }) => model))].join(", ")}`);
    print(`Tools of the session: ${record.tools.join(", ")}`);
    print(`Tool server: ${record.toolServer}. Texts added by the host: ${record.textAddedByHost}. Files compared: ${files.length}`);
    for (const [i, { system, messages }] of requests.entries()) {
      print(`\nRequest ${i + 1}, without the prompt and the descriptions of the tools:`);
      for (const text of textsIn([system, messages])) {
        const rest = text.replace(prompt, "(the prompt)").trim();
        if (rest) print(rest);
      }
    }
    const problems = [
      ...given.map((file) => `The session was given text of ${file}.`),
      ...(sent.some((text) => /MEMORY\.md|auto[- ]memory/i.test(text)) ? ["The session was told about a saved memory."] : []),
      ...(requests.length ? [] : ["The session sent nothing, so the check shows nothing."]),
      ...(requests.length && !sent.some((text) => text.includes(prompt)) ? ["The session was not given the prompt."] : []),
      ...(record.cause ? [record.cause] : []),
      ...(sawOtherSignIn ? ["The session used another sign-in than the invented key."] : []),
    ];
    print(problems.length ? `\nFound:\n${problems.join("\n")}` : "\nFound nothing that gives the solution away.");
    return problems.length ? 1 : 0;
  } finally {
    server.closeAllConnections();
    server.close();
    rmSync(folder, { recursive: true, force: true });
  }
}

/** The command. Returns the exit code. */
export async function main(args: string[], options: Options): Promise<number> {
  try {
    const { incident, copy: folder, raw, commit, check } = readArguments(args);
    const setup = JSON.parse(readFileSync(join(options.root, SETUP), "utf-8")) as Setup;
    if (!Object.hasOwn(setup.incidents, incident)) throw new Refusal(`The incident must be one of ${Object.keys(setup.incidents).join(", ")}.`);
    const copy = checkedCopy(folder, realpathSync(options.env.HOME ?? homedir()));
    if (check) return await checkSession(options.root, copy, incident, setup, options);
    return await recordRun(options.root, copy, resolve(raw), commit, incident, setup, options);
  } catch (error) {
    if (!(error instanceof Refusal)) throw error;
    options.print(error.message);
    return 2;
  }
}

// Run only when invoked directly, as in score.ts.
function isMainModule(metaUrl: string): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return realpathSync(entry) === realpathSync(fileURLToPath(metaUrl));
  } catch {
    return false;
  }
}
if (isMainModule(import.meta.url)) {
  // This file is compiled to dist/evaluation/.
  const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
  process.exitCode = await main(process.argv.slice(2), { root, env: process.env, print: (text) => console.log(text) });
}
