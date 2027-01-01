import { afterAll, beforeAll, beforeEach, describe, it, expect } from "vitest";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir, userInfo } from "node:os";
import { join } from "node:path";
import { ROOT, compileCopy } from "./compiled-server.js";

/** Shorter than the limit of a test, so that the failure names the program. */
const RUN_LIMIT_MS = 60_000;

let copy: string;
/** A folder whose only command is the Node.js that runs this test. */
let nodeOnly: string;

beforeAll(() => {
  copy = compileCopy("start-server");

  nodeOnly = join(copy, "node-only");
  mkdirSync(nodeOnly);
  symlinkSync(process.execPath, join(nodeOnly, "node"));
});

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
      const environments: Record<string, string>[] = [
        { SEC_BACKEND: value },
        { SEC_BACKEND: value, SEC_BUNDLE: bundle },
      ];
      for (const env of environments) {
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

  it.each([
    [{ SEC_SCOPES: "account:111122223333,acount:444455556666" }, 'SEC_SCOPES, entry 2 ("acount:444455556666")'],
    [{ SEC_ACCEPT_UNKNOWN_SCOPE: "s3" }, 'SEC_ACCEPT_UNKNOWN_SCOPE, entry 1 ("s3")'],
  ])("refuses to start with %j (20261227-typed-scopes/AC-6, 20261227-typed-scopes/AC-12)", (settings, message) => {
    const { status, stdout, stderr } = start({ SEC_BUNDLE: join(copy, "evidence/sample-incident"), ...settings });
    expect(status).toBe(1);
    expect(stdout).toBe("");
    expect(stderr).toContain(message);
    expect(stderr).not.toContain("ready");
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

  it("contains no eval (20261228-launcher-eval/AC-1)", () => {
    expect(readFileSync(join(ROOT, "bin/sec-tools-server.sh"), "utf8")).not.toMatch(/\beval\b/);
  });

  describe("looks up the home folder of the account in USER", () => {
    const { username, uid, homedir } = userInfo();
    const reducedPath = () => `${nodeOnly}:/usr/bin:/bin`;
    const resolvedTo = (home: string) => `[sec-tools] HOME was unset; resolved to ${home}`;

    // FILE stands for the path of a file that must never be created.
    it.each([
      `${username};touch FILE`,
      "$(touch FILE)",
      "`touch FILE`",
      "no-such-account",
      "-x",
      // Read as an option, each of these prints a record: -P by id on macOS, -sfiles by getent.
      "-P",
      "-sfiles",
      `${username}\nroot`,
      "a".repeat(10_000),
      "../../etc",
      `${username}/..`,
      "Shared",
      // The lookup commands would also take a number with a sign or a space for a user ID.
      String(uid),
      `+${uid}`,
      ` ${uid}`,
      " -2",
    ])("runs nothing, warns and starts when USER is %j (20261228-launcher-eval/AC-2)", (user) => {
      const file = join(copy, "created-by-user");
      rmSync(file, { force: true });
      const { status, stderr } = launch({ PATH: reducedPath(), USER: user.replace("FILE", file) });
      expect(existsSync(file)).toBe(false);
      expect(stderr).toContain("HOME is unset and could not be resolved");
      expect(stderr).toMatch(READY);
      expect(status).toBe(0);
    });

    it("finds the current user's folder when HOME is missing (20261228-launcher-eval/AC-3)", () => {
      const { status, stderr } = launch({ PATH: reducedPath(), USER: username });
      expect(stderr.split("\n")).toContain(resolvedTo(homedir));
      expect(stderr).toMatch(READY);
      expect(status).toBe(0);
    });

    it("finds the current user's folder when HOME is not a folder (20261228-launcher-eval/AC-5)", () => {
      const { status, stderr } = launch({ PATH: reducedPath(), USER: username, HOME: join(copy, "no-such-folder") });
      expect(stderr.split("\n")).toContain(resolvedTo(homedir));
      expect(stderr).toMatch(READY);
      expect(status).toBe(0);
    });

    it("finds the folder of another account (20261228-launcher-eval/AC-6)", () => {
      const { status, stderr } = launch({ PATH: reducedPath(), USER: "root" });
      expect(stderr.split("\n")).toContain(resolvedTo(process.platform === "darwin" ? "/var/root" : "/root"));
      expect(stderr).toMatch(READY);
      expect(status).toBe(0);
    });

    /** A folder with a stand-in for getent that runs these shell lines. */
    const withGetent = (name: string, lines: string) => {
      const folder = join(copy, name);
      mkdirSync(folder);
      writeFileSync(join(folder, "getent"), `#!/bin/sh\n${lines}\n`);
      chmodSync(join(folder, "getent"), 0o755);
      return folder;
    };

    it("finds the folder when the account's full name has a colon (20261228-launcher-eval/AC-3, code-review F3)", () => {
      const folder = withGetent("getent-colon", `echo '${username}:x:1:1:Name: a:b:${homedir}:/bin/sh'`);
      const { status, stderr } = launch({ PATH: `${folder}:${reducedPath()}`, USER: username });
      expect(stderr.split("\n")).toContain(resolvedTo(homedir));
      expect(stderr).toMatch(READY);
      expect(status).toBe(0);
    });

    // Only macOS has "id -P".
    it.runIf(process.platform === "darwin")(
      "finds the folder on macOS when another getent does not know the account (20261228-launcher-eval/AC-3, code-review F4)",
      () => {
        const folder = withGetent("getent-unknown", "exit 2");
        const { status, stderr } = launch({ PATH: `${folder}:${reducedPath()}`, USER: username });
        expect(stderr.split("\n")).toContain(resolvedTo(homedir));
        expect(stderr).toMatch(READY);
        expect(status).toBe(0);
      },
    );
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

describe("adapters/claude-code/start.sh", () => {
  let standIn: string;
  let record: string;

  // A stand-in for Claude Code that records how it was started.
  beforeAll(() => {
    standIn = join(copy, "stand-in");
    record = join(copy, "claude-call.txt");
    mkdirSync(standIn);
    writeFileSync(
      join(standIn, "claude"),
      `#!/bin/sh
printf '%s\\n' "$PWD" "$SEC_TOOLS_LAUNCHER" "$SEC_BACKEND" "$SEC_BUNDLE" "$@" > "${record}"
`,
    );
    chmodSync(join(standIn, "claude"), 0o755);
  });

  beforeEach(() => rmSync(record, { force: true }));

  const start = (args: string[], env: Record<string, string> = {}) =>
    run("/bin/bash", [join(copy, "adapters/claude-code/start.sh"), ...args], {
      PATH: `${standIn}:/usr/bin:/bin`,
      ...env,
    });

  /** Stands for the list of allowed tools, which has its own test below. */
  const ALLOWED = "(allowed tools)";

  /** What the script passed to Claude Code before live AWS was removed. */
  const expected = (bundle: string, extra: string[] = []) => [
    copy,
    join(copy, "bin/sec-tools-server.sh"),
    "local",
    join(copy, bundle),
    "--system-prompt-file",
    join(copy, "adapters/claude-code/prompt.md"),
    "--tools",
    "",
    "--strict-mcp-config",
    "--mcp-config",
    join(copy, "adapters/claude-code/mcp.json"),
    "--allowedTools",
    ALLOWED,
    "--setting-sources",
    "user",
    "--settings",
    `{"claudeMdExcludes":["**/AGENTS.md","${copy}/CLAUDE.md"]}`,
    ...extra,
  ];

  it.each([
    { name: "no options", args: [], bundle: "evidence/sample-incident", extra: [] },
    {
      name: "--bundle DIR",
      args: ["--bundle", "evidence/demo-incident"],
      bundle: "evidence/demo-incident",
      extra: [],
    },
    {
      name: "arguments after --",
      args: ["--", "--model", "opus"],
      bundle: "evidence/sample-incident",
      extra: ["--model", "opus"],
    },
    {
      name: "the scope options, --bundle DIR and arguments after --",
      args: ["--scope", "account:111122223333", "--bundle", "evidence/demo-incident", "--accept-unknown-scope", "s3Access", "--", "--model", "opus"],
      bundle: "evidence/demo-incident",
      extra: ["--model", "opus"],
      // With a scope, the script starts the server once to check it, and that needs Node.js.
      needsNode: true,
    },
  ])("starts Claude Code as before with $name (20261227-remove-live-aws/AC-16, 20261227-host-adapters/AC-11)", ({ args, bundle, extra, needsNode }) => {
    // A setting left over from live AWS has no effect here, as before.
    const environments: Record<string, string>[] = [{}, { SEC_BACKEND: "aws" }];
    for (const env of environments) {
      const path: Record<string, string> = needsNode ? { PATH: `${standIn}:${nodeOnly}:/usr/bin:/bin` } : {};
      expect(start(args, { ...path, ...env }).status).toBe(0);
      const passed = readFileSync(record, "utf8").split("\n").slice(0, -1);
      passed[passed.indexOf("--allowedTools") + 1] = ALLOWED;
      expect(passed).toEqual(expected(bundle, extra));
    }
  });

  describe("passes the scopes to the server (20261227-typed-scopes/AC-11)", () => {
    // The stand-in for Claude Code writes the two settings that a tool server would inherit.
    beforeAll(() => {
      const claude = join(standIn, "claude");
      writeFileSync(claude, `${readFileSync(claude, "utf8")}printf '%s\\n' "\${SEC_SCOPES-not set}" "\${SEC_ACCEPT_UNKNOWN_SCOPE-not set}" > "${record}.scopes"\n`);
    });
    const startWithNode = (args: string[], env: Record<string, string> = {}) =>
      start(args, { PATH: `${standIn}:${nodeOnly}:/usr/bin:/bin`, ...env });
    const settings = () => readFileSync(`${record}.scopes`, "utf8").split("\n").slice(0, -1);
    const FROM_ENV = { SEC_SCOPES: "project:example", SEC_ACCEPT_UNKNOWN_SCOPE: "dns" };

    it.each<[string, string[], Record<string, string>, string[]]>([
      ["no option", [], {}, ["not set", "not set"]],
      ["one of each", ["--scope", "account:111122223333", "--accept-unknown-scope", "s3Access"], {}, ["account:111122223333", "s3Access"]],
      [
        "several, before and after --bundle",
        ["--scope", "tenant:example-org", "--accept-unknown-scope", "s3Access", "--bundle", "evidence/demo-incident",
          "--scope", "account:111122223333", "--accept-unknown-scope", "accountState"],
        {},
        ["tenant:example-org,account:111122223333", "s3Access,accountState"],
      ],
      ["the environment only", [], FROM_ENV, ["project:example", "dns"]],
      ["an option instead of the environment", ["--scope", "domain:example.com"], FROM_ENV, ["domain:example.com", "dns"]],
      ["text that a shell could run", ["--scope", "tenant:$(touch created) `touch created`;x"], {}, ["tenant:$(touch created) `touch created`;x", "not set"]],
    ])("from %s", (_name, args, env, expected) => {
      const { status, stderr } = startWithNode(args, env);
      expect(status, stderr).toBe(0);
      expect(settings()).toEqual(expected);
      expect(existsSync(record)).toBe(true);
      expect(existsSync(join(copy, "created"))).toBe(false);
    });

    it.each<[string[], Record<string, string>, string]>([
      [["--scope", "acount:111122223333"], {}, 'SEC_SCOPES, entry 1 ("acount:111122223333"): the type must be one of account'],
      [["--accept-unknown-scope", "s3"], {}, 'SEC_ACCEPT_UNKNOWN_SCOPE, entry 1 ("s3"): the source must be one of cloudTrail'],
      [[], { SEC_SCOPES: "111122223333" }, 'SEC_SCOPES, entry 1 ("111122223333")'],
    ])("and stops for %j %j before it starts Claude Code", (args, env, message) => {
      const { status, stderr } = startWithNode(args, env);
      expect(status).toBe(1);
      expect(stderr).toContain(message);
      expect(existsSync(record)).toBe(false);
    });

    it.each(["--scope", "--accept-unknown-scope"])("and refuses %s without a value", (option) => {
      const { status, stderr } = startWithNode([option]);
      expect(status).toBe(2);
      expect(stderr).toContain(`${option} needs a value.`);
    });
  });

  describe("with a bundle that has a manifest", () => {
    const MANIFEST = "bundle-manifest.json";
    const GOOD = '{"version":1,"files":[{"path":"sso/events.jsonl","source":"ocsf","scope":"unknown"}]}';
    let bundles = 0;
    /** A folder with this manifest, or with one that is a link to this place. */
    function bundleWith(manifest: { text: string } | { link: string } | undefined): string {
      const bundle = join(copy, `bundle-${bundles++}`);
      mkdirSync(join(bundle, "sso"), { recursive: true });
      if (manifest && "text" in manifest) writeFileSync(join(bundle, MANIFEST), manifest.text);
      if (manifest && "link" in manifest) symlinkSync(manifest.link, join(bundle, MANIFEST));
      return bundle;
    }
    const startWithNode = (bundle: string) => start(["--bundle", bundle], { PATH: `${standIn}:${nodeOnly}:/usr/bin:/bin` });

    it("starts Claude Code without a CloudTrail file (20261227-bundle-manifest/AC-20)", () => {
      const bundle = bundleWith({ text: GOOD });
      const linked = bundleWith({ link: "real.json" });
      writeFileSync(join(linked, "real.json"), GOOD);
      for (const folder of [bundle, linked]) {
        const { status, stderr } = startWithNode(folder);
        expect(status, stderr).toBe(0);
        expect(readFileSync(record, "utf8").split("\n")[3]).toBe(folder);
        rmSync(record);
      }
    });

    it.each<[string, Parameters<typeof bundleWith>[0], string]>([
      ["an unknown source", { text: GOOD.replace("ocsf", "noSuchSource") }, `${MANIFEST}, files[0] ("sso/events.jsonl"): the source must be one of cloudTrail`],
      ["no JSON", { text: "{" }, MANIFEST],
      ["a link to nothing", { link: "gone.json" }, MANIFEST],
      ["a path out of the folder through a link (code-review F5)", { text: GOOD }, `${MANIFEST}, files[0] ("sso/events.jsonl"): the path leads outside the bundle folder.`],
    ])("shows what is wrong with it before it starts Claude Code: %s (20261227-bundle-manifest/AC-21)", (_name, manifest, message) => {
      const bundle = bundleWith(manifest);
      if (message.includes("leads outside")) symlinkSync("../../gone.jsonl", join(bundle, "sso/events.jsonl"));
      // The fixed name does not help: the manifest counts.
      writeFileSync(join(bundle, "cloudtrail-mgmt.jsonl"), "");
      const { status, stderr } = startWithNode(bundle);
      expect(status).toBe(1);
      expect(stderr).toContain(message);
      expect(existsSync(record)).toBe(false);
    });

    it("names both files when there is neither (20261227-bundle-manifest/AC-21)", () => {
      const { status, stderr } = startWithNode(bundleWith(undefined));
      expect(status).toBe(1);
      expect(stderr).toMatch(/^No bundle-manifest\.json and no cloudtrail-mgmt\.jsonl in /m);
      expect(existsSync(record)).toBe(false);
    });
  });

  it.each([
    [["--aws"]],
    [["--region", "us-east-1"]],
    [["--profile", "someone"]],
    [["--bundle", "evidence/demo-incident", "--aws"]],
  ])("refuses %j without starting Claude Code (20261227-remove-live-aws/AC-5)", (args) => {
    const { status, stderr } = start(args);
    expect(status).toBe(2);
    expect(stderr).toMatch(/live AWS access was removed.*--bundle DIR/);
    expect(existsSync(record)).toBe(false);
  });

  it("does not list the removed options in its help (20261227-remove-live-aws/AC-5)", () => {
    const { status, stdout } = start(["--help"]);
    expect(status).toBe(0);
    expect(stdout).toMatch(/^Usage.*\n.*start\.sh .*\n.*--bundle DIR.*\n\nSay which.*\n +--scope TYPE:ID .*\n +--accept-unknown-scope SOURCE .*\n\nArguments after `--`.*\n$/);
    expect(stdout).not.toMatch(/aws|--region|--profile/i);
  });
});

/** What differs between the tools of the server and the names that the adapter allows. */
function differences(tools: string[], allowed: string[]): string[] {
  const names = tools.map((tool) => `mcp__sec_tools__${tool}`);
  return [
    ...tools.filter((_tool, i) => !allowed.includes(names[i])).map((tool) => `the server has ${tool}, but start.sh does not allow it`),
    ...allowed.filter((name) => !names.includes(name)).map((name) => `start.sh allows ${name}, but the server has no such tool`),
    ...allowed.filter((name, i) => allowed.indexOf(name) !== i).map((name) => `start.sh allows ${name} more than once`),
  ];
}

describe("the tools that start.sh allows", () => {
  let folder: string;

  // A stand-in for Claude Code. It starts the server from the file after --mcp-config, as Claude Code does,
  // and prints the tools of the server and the names after --allowedTools.
  beforeAll(() => {
    folder = join(copy, "listing");
    mkdirSync(folder);
    writeFileSync(
      join(copy, "list.mjs"),
      `import { readFileSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
const after = (option) => {
  const at = process.argv.indexOf(option);
  if (at < 0) throw new Error(option + " is missing");
  return process.argv[at + 1];
};
const filled = (text) => text.replace(/\\$\\{(\\w+)\\}/g, (_all, name) => {
  if (process.env[name] === undefined) throw new Error(name + " is not set");
  return process.env[name];
});
const { mcpServers } = JSON.parse(readFileSync(after("--mcp-config"), "utf8"));
const [{ command, args = [], env = {} }] = Object.values(mcpServers);
const settings = Object.fromEntries(Object.entries(env).map(([name, value]) => [name, filled(value)]));
const client = new Client({ name: "stand-in", version: "1.0.0" });
await client.connect(new StdioClientTransport({
  command: filled(command), args: args.map(filled), env: { ...process.env, ...settings }, cwd: ${JSON.stringify(tmpdir())}, stderr: "ignore",
}));
const tools = (await client.listTools()).tools.map(({ name }) => name);
await client.close();
console.log(JSON.stringify({ servers: Object.keys(mcpServers), allowed: after("--allowedTools").split(","), tools }));
`,
    );
    writeFileSync(join(folder, "claude"), `#!/bin/sh\nexec node "${join(copy, "list.mjs")}" "$@"\n`);
    chmodSync(join(folder, "claude"), 0o755);
  });

  function list(script = "start.sh"): { servers: string[]; allowed: string[]; tools: string[] } {
    const result = spawnSync("/bin/bash", [join(copy, "adapters/claude-code", script)], {
      cwd: tmpdir(),
      env: { PATH: `${folder}:${nodeOnly}:/usr/bin:/bin`, HOME: userInfo().homedir },
      input: "",
      encoding: "utf8",
      timeout: RUN_LIMIT_MS,
    });
    expect(result.status, result.stderr).toBe(0);
    return JSON.parse(result.stdout);
  }

  it("are exactly those of the server that mcp.json starts (20261227-host-adapters/AC-1, 20261227-host-adapters/AC-4)", () => {
    const { servers, allowed, tools } = list();
    expect(servers).toEqual(["sec_tools"]);
    expect(tools).not.toEqual([]);
    expect(differences(tools, allowed)).toEqual([]);
  });

  const LINE = "  mcp__sec_tools__dns_search\n";
  it.each<[string, string, string, string[]]>([
    ["a tool that is not allowed", LINE, "", ["the server has dns_search, but start.sh does not allow it"]],
    ["a name that is no tool", LINE, `${LINE}  mcp__sec_tools__new_tool\n`, ["start.sh allows mcp__sec_tools__new_tool, but the server has no such tool"]],
    ["a name that stands twice", LINE, `${LINE}${LINE}`, ["start.sh allows mcp__sec_tools__dns_search more than once"]],
  ])("are reported with %s (20261227-host-adapters/AC-2)", (_name, from, to, expected) => {
    const script = readFileSync(join(copy, "adapters/claude-code/start.sh"), "utf8");
    const planted = script.replace(from, to);
    expect(planted).not.toBe(script);
    writeFileSync(join(copy, "adapters/claude-code/planted.sh"), planted);
    const { allowed, tools } = list("planted.sh");
    expect(differences(tools, allowed)).toEqual(expected);
  });

  it("are reported when a pattern stands in place of the names (20261227-host-adapters/AC-1)", () => {
    const script = readFileSync(join(copy, "adapters/claude-code/start.sh"), "utf8");
    const planted = script.replace(/ALLOWED_TOOLS=\([^)]*\)/, "ALLOWED_TOOLS=('mcp__sec_tools__*')");
    expect(planted).not.toBe(script);
    writeFileSync(join(copy, "adapters/claude-code/planted.sh"), planted);
    const { allowed, tools } = list("planted.sh");
    expect(allowed).toEqual(["mcp__sec_tools__*"]);
    expect(differences(tools, allowed)).toContain("start.sh allows mcp__sec_tools__*, but the server has no such tool");
  });
});

describe("the guidance for sources (20261227-neutral-workflow/AC-22)", () => {
  const GUIDANCE = "workflow/guidance/aws.md";

  it("is found by the compiled server when start.sh runs from another folder", () => {
    // A stand-in for Claude Code that starts the tool server as adapters/claude-code/mcp.json says, and asks it.
    const folder = join(copy, "asking");
    mkdirSync(folder);
    writeFileSync(
      join(copy, "ask.mjs"),
      `import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
const client = new Client({ name: "stand-in", version: "1.0.0" });
await client.connect(new StdioClientTransport({ command: process.env.SEC_TOOLS_LAUNCHER, env: process.env, cwd: ${JSON.stringify(tmpdir())}, stderr: "ignore" }));
console.log((await client.callTool({ name: "list_sources" })).content[0].text);
await client.close();
`,
    );
    writeFileSync(join(folder, "claude"), `#!/bin/sh\nexec node "${join(copy, "ask.mjs")}"\n`);
    chmodSync(join(folder, "claude"), 0o755);

    const result = spawnSync("/bin/bash", [join(copy, "adapters/claude-code/start.sh")], {
      cwd: tmpdir(),
      env: { PATH: `${folder}:${nodeOnly}:/usr/bin:/bin`, HOME: userInfo().homedir },
      input: "",
      encoding: "utf8",
      timeout: RUN_LIMIT_MS,
    });
    expect(result.status, result.stderr).toBe(0);
    const { guidance } = JSON.parse(result.stdout);
    expect(guidance).toHaveLength(1);
    expect(guidance[0].text).toBe(readFileSync(join(ROOT, GUIDANCE), "utf8"));
  });

  it("is in the Docker image, beside the compiled server and package.json", () => {
    const stages = readFileSync(join(ROOT, "Dockerfile"), "utf8").split(/^(?=FROM )/m);
    const server = stages.find((stage) => /^FROM \S+ AS demo$/m.test(stage))!;
    for (const line of ["WORKDIR /app", "COPY --from=build /src/package.json ./", "COPY --from=build /src/dist ./dist", "COPY workflow ./workflow"]) {
      expect(server.split("\n")).toContain(line);
    }
    // The image with Claude Code is made from it.
    expect(stages.at(-1)).toMatch(/^FROM demo AS agent$/m);

    // The last rule that matches a path decides. No rule after the one for the folder takes a part of it out.
    const rules = readFileSync(join(ROOT, ".dockerignore"), "utf8").split("\n").filter((rule) => rule && !rule.startsWith("#"));
    const later = rules.slice(rules.indexOf("!workflow") + 1).filter((rule) => !rule.startsWith("!"));
    expect(rules).toContain("!workflow");
    expect(later).toEqual(["adapters/*", "**/.env*", "**/.DS_Store"]);
  });
});
