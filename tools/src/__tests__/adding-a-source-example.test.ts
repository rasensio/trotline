/**
 * Follows docs/adding-a-source.md in a temporary copy of the project: once with the code that the guide shows,
 * and once with the example source AcmeDocs. Both are registered with the lines of the guide, so a wrong line
 * there fails here. The project itself does not know either of them.
 *
 * Verifies:
 * 20261227-add-a-source-guide/AC-1, 20261227-add-a-source-guide/AC-4, 20261227-add-a-source-guide/AC-5, 20261227-add-a-source-guide/AC-8
 * 20261227-add-a-source-guide/AC-10, 20261227-add-a-source-guide/AC-11, 20261227-add-a-source-guide/AC-13
 */

import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { BlockList, isIP } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { stripVTControlCharacters } from "node:util";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PACKS } from "../../../catalog/packs.js";
import { SOURCES } from "../backends/sources.js";
import { buildBackendFromEnv } from "../config.js";
import { SCOPED_SOURCES } from "../types.js";
import { ROOT, read } from "./imports.js";
import { problemsIn } from "./read-only-code.js";
import { GUIDE, additionsOf, filesOf, register, type Names } from "./source-guide.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-add-a-source-guide/AC-${n}`).join(", ");
const guide = read(GUIDE);
const EXAMPLE = "tools/src/__tests__/fixtures/acme-docs";
const DATA = "tools/src/__tests__/fixtures/acme-docs";
/** For each program in the copy. They run at the same time. */
const PROGRAM_LIMIT_MS = 100_000;

const OF_GUIDE: Names = { "my-source": "my-source", mySource: "mySource", MY_SOURCE: "MY_SOURCE", "My Product": "My Product" };
const OF_EXAMPLE: Names = { "my-source": "acme-docs", mySource: "acmeDocs", MY_SOURCE: "ACME_DOCS", "My Product": "AcmeDocs" };

/** The test of the Okta pack, and those of its checks that read the packs of every source. The others need files that the copy lacks. */
const OKTA_TEST = "tools/src/__tests__/okta-pack.test.ts";
const OKTA_CHECKS = ["has a service before it in every pack", "is named once and by its type alone in the answer about a technique"];

const copy = realpathSync(mkdtempSync(join(tmpdir(), "adding-a-source-")));
afterAll(() => rmSync(copy, { recursive: true, force: true }));

interface Finished {
  status: number | null;
  output: string;
}

function run(...args: string[]): Promise<Finished> {
  // Vitest tells its own processes apart by these. An inner run has to start without them.
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith("VITEST")));
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { cwd: copy, env, stdio: ["ignore", "pipe", "pipe"], timeout: PROGRAM_LIMIT_MS });
    let output = "";
    for (const stream of [child.stdout, child.stderr]) stream.setEncoding("utf8").on("data", (text: string) => (output += text));
    child.on("error", reject);
    // A program that it started can keep the output open, and then "close" would not come.
    child.on("exit", () => {
      if (child.killed) setTimeout(() => [child.stdout, child.stderr].forEach((stream) => stream.destroy()), 1_000);
    });
    // Some terminals and CI services turn colors on, and the codes would split the words that are looked for.
    child.on("close", (status) => {
      const text = stripVTControlCharacters(output);
      resolve({ status, output: child.killed ? `${text}\nStopped at the time limit.` : text });
    });
  });
}

function write(path: string, content: string): void {
  mkdirSync(dirname(join(copy, path)), { recursive: true });
  writeFileSync(join(copy, path), content);
}

/** Adds a link to a pack in the copy. */
function linkAlso(path: string, source: string, event: string): void {
  const pack = JSON.parse(readFileSync(join(copy, path), "utf8")) as { entries: object[] };
  const link = { source, event, technique: "T1110", reason: "Only for this test.", reference: "https://attack.mitre.org/techniques/T1110/" };
  write(path, JSON.stringify({ ...pack, entries: [...pack.entries, link] }));
}

/** The project without its tests, test data and compiled files. The helpers of the tests stay. */
function copyProject(): void {
  const fixtures = join(ROOT, "tools/src/__tests__/fixtures");
  for (const path of ["tools/src", "catalog", "third_party/ocsf", "package.json", "tsconfig.json", "vitest.config.ts"]) {
    cpSync(join(ROOT, path), join(copy, path), { recursive: true, filter: (source) => source !== fixtures && !source.endsWith(".test.ts") });
  }
  symlinkSync(join(ROOT, "node_modules"), join(copy, "node_modules"));
}

describe("the steps of the guide, in a copy", () => {
  let types: Finished;
  let tests: Finished;
  let okta: Finished;

  beforeAll(async () => {
    copyProject();
    cpSync(join(ROOT, EXAMPLE), copy, { recursive: true });
    for (const [path, content] of filesOf(guide)) write(path, content);
    for (const names of [OF_GUIDE, OF_EXAMPLE]) register(guide, names, (path) => readFileSync(join(copy, path), "utf8"), write);
    // Another source can have an event of the same name, with another technique (code-review F6).
    linkAlso("catalog/packs/my-source.json", "mySource", "user.login");
    linkAlso("catalog/packs/acme-docs.json", "acmeDocs", "session.start");
    write("tools/src/__tests__/registered-example.test.ts", read("tools/src/__tests__/registered-example.ts"));
    write(OKTA_TEST, read(OKTA_TEST));
    [types, tests, okta] = await Promise.all([
      run("node_modules/typescript/bin/tsc", "--noEmit"),
      run("node_modules/vitest/vitest.mjs", "run", "--cache=false", "--reporter=verbose", `--exclude=${OKTA_TEST}`),
      run("node_modules/vitest/vitest.mjs", "run", OKTA_TEST, "--cache=false", "--reporter=verbose", "-t", OKTA_CHECKS.join("|")),
    ]);
  });

  it(`give code that passes the type check (${ac(1, 8, 10)})`, () => {
    expect(types.status, types.output).toBe(0);
  });

  it(`give sources whose tests pass, and the example answers as it should (${ac(1, 10, 11)})`, () => {
    expect(tests.status, tests.output).toBe(0);
    // Guards against passing because a file was not found.
    for (const file of ["my-source", "acme-docs", "registered-example"]) expect(tests.output).toContain(`tools/src/__tests__/${file}.test.ts`);
    expect(tests.output).toMatch(/Test Files\s+3 passed \(3\)/);
  });

  it(`give packs that can link the techniques of Okta, and have a service for each event (${ac(4)})`, () => {
    expect(okta.status, okta.output).toBe(0);
    expect(okta.output).toMatch(new RegExp(`Tests\\s+${OKTA_CHECKS.length} passed`));
  });
});

describe("the code that the guide shows", () => {
  it(`is every file of its steps but the document, and the lines of the registration (${ac(1)})`, () => {
    expect([...filesOf(guide).keys()].sort()).toEqual([
      "catalog/packs/my-source.json", "tools/src/__tests__/fixtures/my-source/bundle-manifest.json", "tools/src/__tests__/fixtures/my-source/events.jsonl",
      "tools/src/__tests__/my-source.test.ts", "tools/src/backends/my-source-shape.ts", "tools/src/my-source/log.ts",
    ]);
    expect(additionsOf(guide).map(({ file }) => file)).toEqual(["tools/src/types.ts", "tools/src/backends/sources.ts", "tools/src/backends/sources.ts", "catalog/packs.ts", "catalog/load.ts"]);
  });

  it.each(["../outside/my-source.ts", "/tmp/my-source.ts", "tools/../../my-source.ts"])("is refused when its path leaves the project: %s (code-review F1)", (path) => {
    expect(() => filesOf(`\`\`\`ts\n// ${path}\nexport {};\n\`\`\`\n`)).toThrow("outside the project");
  });

  it(`only reads (${ac(5)})`, () => {
    for (const path of ["tools/src/my-source/log.ts", "tools/src/backends/my-source-shape.ts"]) expect(problemsIn(path, filesOf(guide).get(path)!)).toEqual([]);
  });
});

describe("the example source", () => {
  const CODE = ["tools/src/acme-docs/log.ts", "tools/src/backends/acme-docs-shape.ts"];
  const events = read(`${EXAMPLE}/${DATA}/events.jsonl`);

  it(`has each file that the guide asks for, and no other (${ac(8)})`, () => {
    const files = readdirSync(join(ROOT, EXAMPLE), { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name).slice(join(ROOT, EXAMPLE).length + 1));
    const asked = [...filesOf(guide).keys(), "docs/ocsf-my-source-mapping.md"].map((path) => path.replaceAll("my-source", "acme-docs"));
    expect(files.sort()).toEqual([...asked, "README.md"].sort());
  });

  it(`has two event types, and a technique for at least one (${ac(8)})`, () => {
    const types = ["user.login", "share_link.create"];
    for (const type of types) expect(events).toContain(`"event":"${type}"`);
    const { entries } = JSON.parse(read(`${EXAMPLE}/catalog/packs/acme-docs.json`)) as { entries: { event: string }[] };
    expect(entries.filter(({ event }) => types.includes(event)).length).toBeGreaterThan(0);
  });

  it(`has only reserved addresses and domains, and says that its product is invented (${ac(5, 8)})`, () => {
    const reserved = new BlockList();
    for (const net of ["192.0.2.0", "198.51.100.0", "203.0.113.0"]) reserved.addSubnet(net, 24);
    reserved.addSubnet("2001:db8::", 32, "ipv6");
    const addresses = events.split(/[^0-9a-fA-F:.]+/).filter((part) => isIP(part));
    expect(addresses.length).toBeGreaterThan(0);
    expect(addresses.filter((ip) => !reserved.check(ip, isIP(ip) === 6 ? "ipv6" : "ipv4"))).toEqual([]);
    const domains = [...events.matchAll(/@([\w.-]+)/g)].map(([, domain]) => domain);
    expect(domains.length).toBeGreaterThan(0);
    expect(domains.filter((domain) => !/^(?:.+\.)?example\.(?:com|net|org)$/.test(domain))).toEqual([]);
    for (const file of ["README.md", "docs/ocsf-acme-docs-mapping.md", "catalog/packs/acme-docs.json"]) expect(read(`${EXAMPLE}/${file}`), file).toContain("invented");
  });

  it(`has code that only reads (${ac(5)})`, () => {
    for (const path of CODE) expect(problemsIn(path, read(`${EXAMPLE}/${path}`))).toEqual([]);
  });
});

describe(`the project itself (${ac(13)})`, () => {
  it("does not know the example, or the source of the guide", () => {
    for (const name of ["acmeDocs", "mySource"]) {
      expect(SCOPED_SOURCES).not.toContain(name);
      expect(Object.keys(SOURCES)).not.toContain(name);
    }
    for (const pack of ["acme-docs.json", "my-source.json"]) expect(PACKS).not.toContain(pack);
    expect(existsSync(join(ROOT, "tools/src/acme-docs"))).toBe(false);
  });

  it("refuses a manifest that names the example", () => {
    expect(() => buildBackendFromEnv({ SEC_BUNDLE: join(ROOT, EXAMPLE, DATA) })).toThrow(/files\[0\] \("events\.jsonl"\): the source must be one of/);
  });
});
