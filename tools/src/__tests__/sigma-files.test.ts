/**
 * Finding, reading and parsing files with Sigma rules. The hostile files are made here.
 *
 * Verifies: 20261227-sigma-import/AC-13, 20261227-sigma-import/AC-15, 20261227-sigma-import/AC-17
 */

import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MAX_FILE_KB, readRules, type RuleDocument } from "../../../catalog/sigma-files.js";
import { read } from "./imports.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-sigma-import/AC-${n}`).join(", ");
const rule = (title: string, rest = "") => `title: ${title}\nlogsource: {product: aws}\ndetection: {condition: x}\n${rest}`;

let folder: string;
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "sigma-files-"));
});
afterEach(() => rmSync(folder, { recursive: true, force: true }));

const write = (name: string, content: string | Buffer) => {
  mkdirSync(dirname(join(folder, name)), { recursive: true });
  writeFileSync(join(folder, name), content);
  return join(folder, name);
};
/** All rules at once. The command takes them one by one. */
function readAll(paths: string[]) {
  const documents: RuleDocument[] = [];
  const unread = readRules(paths, (document) => documents.push(document));
  return { documents, unread };
}
const titles = (paths: string[]) => readAll(paths).documents.map(({ rule }) => rule.get("title"));
/** Why the only file here is refused. No rule is read from it. */
function refusal(content: string | Buffer): string {
  const { documents, unread } = readAll([write("rule.yml", content)]);
  expect(documents).toEqual([]);
  expect(unread).toHaveLength(1);
  return unread[0].reason;
}

describe("the files that are read", () => {
  it(`are those ending in .yml or .yaml in a folder and below it, in one order (${ac(17)})`, () => {
    for (const name of ["b.yml", "a/z.yaml", "a/B.yml", "a/a.YML", "Z.yml", "notes.md", "rule.yml.txt"]) write(name, rule(name));
    const { documents, unread } = readAll([folder]);
    expect(documents.map(({ path }) => path)).toEqual(["Z.yml", "a/B.yml", "a/a.YML", "a/z.yaml", "b.yml"]);
    expect(documents.map(({ file }) => relative(folder, file))).toEqual(["Z.yml", "a/B.yml", "a/a.YML", "a/z.yaml", "b.yml"]);
    expect(unread).toEqual([]);
  });

  it("are read once, and a file that is named has any ending", () => {
    const file = write("a/rule.txt", rule("One"));
    write("a/two.yml", rule("Two"));
    expect(readAll([file, join(folder, "a"), join(folder, "a", "two.yml"), file]).documents.map(({ path }) => path)).toEqual(["rule.txt", "two.yml"]);
  });

  it("are read one after the other, so that only one is in memory (code-review F3)", () => {
    const first = write("a.yml", rule("One"));
    const second = write("b.yml", rule("Two"));
    const seen: string[] = [];
    const unread = readRules([first, second], ({ path }) => {
      seen.push(path);
      if (path === "a.yml") rmSync(second);
    });
    expect(seen).toEqual(["a.yml"]);
    expect(unread).toEqual([{ file: second, reason: "cannot be read: it does not exist" }]);
  });

  it("can hold several rules, and empty documents between them", () => {
    expect(titles([write("rules.yml", `---\n${rule("One")}---\n---\n${rule("Two")}---\n`)])).toEqual(["One", "Two"]);
  });

  it("are not reached through a symbolic link in a folder, unless the user names it (20261227-sigma-import/AC-15)", () => {
    write("outside/secret.yml", rule("Outside"));
    mkdirSync(join(folder, "rules"));
    symlinkSync(join(folder, "outside"), join(folder, "rules", "folder"));
    symlinkSync(join(folder, "outside", "secret.yml"), join(folder, "rules", "link.yml"));
    const { documents, unread } = readAll([join(folder, "rules")]);
    expect(documents).toEqual([]);
    expect(unread).toEqual(["folder", "link.yml"].map((name) => ({ file: join(folder, "rules", name), reason: "is a symbolic link, which is not followed" })));
    expect(titles([join(folder, "rules", "link.yml")])).toEqual(["Outside"]);
  });
});

describe("a file that is not read", () => {
  it(`is listed with the reason, and the others are read (${ac(13)})`, () => {
    write("a.yml", "a: b: c");
    write("b.yml", rule("Good"));
    write("c.yml", "just: a map");
    const missing = join(folder, "missing.yml");
    const { documents, unread } = readAll([missing, folder]);
    expect(documents.map(({ path }) => path)).toEqual(["b.yml"]);
    expect(unread).toEqual([
      { file: missing, reason: "cannot be read: it does not exist" },
      { file: join(folder, "a.yml"), reason: "is not valid YAML: Nested mappings are not allowed in compact mappings at line 1, column 4" },
      { file: join(folder, "c.yml"), reason: "is not a Sigma rule" },
    ]);
  });

  it.runIf(process.getuid?.() !== 0)(`cannot be opened (${ac(13)})`, () => {
    chmodSync(write("closed.yml", rule("Closed")), 0);
    mkdirSync(join(folder, "closed"));
    chmodSync(join(folder, "closed"), 0);
    const { unread } = readAll([folder]);
    chmodSync(join(folder, "closed"), 0o700);
    expect(unread.map(({ reason }) => reason)).toEqual(Array(2).fill("cannot be read: there is no permission to read it"));
  });

  it.runIf(process.getuid?.() !== 0)(`is in a folder that can be listed but not entered (${ac(13)})`, () => {
    write("locked/closed.yml", rule("Closed"));
    write("open.yml", rule("Open"));
    chmodSync(join(folder, "locked"), 0o400);
    try {
      const { documents, unread } = readAll([folder]);
      expect(documents.map(({ path }) => path)).toEqual(["open.yml"]);
      expect(unread).toEqual([{ file: join(folder, "locked", "closed.yml"), reason: "cannot be read: there is no permission to read it" }]);
    } finally {
      chmodSync(join(folder, "locked"), 0o700);
    }
  });

  it(`is no regular file (${ac(15)})`, () => {
    const pipe = join(folder, "pipe.yml");
    expect(spawnSync("mkfifo", [pipe]).status).toBe(0);
    expect(readAll([pipe]).unread).toEqual([{ file: pipe, reason: "cannot be read: it is not a regular file" }]);
  });

  it.each([
    ["nothing", "", "is not a Sigma rule: it is empty"],
    ["only comments", "# nothing\n---\n", "is not a Sigma rule: it is empty"],
    ["a list", "- a\n- b", "is not a Sigma rule"],
    ["no title", "logsource: {}\ndetection: {}", "is not a Sigma rule"],
    ["no detection", "title: x\nlogsource: {}", "is not a Sigma rule"],
    ["an old collection", `action: global\ntitle: x\n---\n${rule("One")}`, 'is not supported: it is an old collection of rules, with "action"'],
    ["the same key twice", `${rule("One")}title: Two\n`, "is not valid YAML: a map has the same key twice"],
    ["an error in one of its documents", `${rule("One")}---\na: b: c\n`, expect.stringMatching(/^is not valid YAML: /)],
  ])(`holds %s (${ac(13)})`, (_, content, reason) => {
    expect(refusal(content)).toEqual(reason);
  });

  it(`is not in UTF-8 (${ac(13)})`, () => {
    expect(refusal(Buffer.from([0x74, 0x3a, 0x20, 0xff, 0xfe]))).toMatch(/^is not valid YAML: /);
  });

  it(`is named beside the rules that it does hold (${ac(13)})`, () => {
    const file = write("mixed.yml", `${rule("One")}---\nother: x\n---\njust text\n`);
    const { documents, unread } = readAll([file]);
    expect(documents).toHaveLength(1);
    expect(unread).toEqual([{ file, reason: "has 3 documents, of which 2 are not a Sigma rule" }]);
  });

  it("keeps a correlation and a filter, which are a kind of rule (20261227-sigma-import/AC-13)", () => {
    expect(titles([write("a.yml", "title: C\ncorrelation: {}\n---\ntitle: F\nfilter: {}\n")])).toEqual(["C", "F"]);
  });
});

describe("a hostile file (20261227-sigma-import/AC-15)", () => {
  it(`above ${MAX_FILE_KB} KB is refused`, () => {
    const limit = MAX_FILE_KB * 1024;
    const start = `${rule("Large")}# `;
    expect(titles([write("limit.yml", start.padEnd(limit, "x"))])).toEqual(["Large"]);
    expect(refusal(start.padEnd(limit + 1, "x"))).toBe("is larger than 256 KB");
    // The documents name the limit.
    expect(MAX_FILE_KB).toBe(256);
  });

  it("with aliases that expand without limit is refused", () => {
    const levels = [..."bcdefghi"].map((name, i) => `${name}: &${name} [${Array(10).fill(`*${"abcdefgh"[i]}`).join(", ")}]`);
    expect(refusal(rule("Laughs", `a: &a [${Array(10).fill("x").join(", ")}]\n${levels.join("\n")}\n`))).toMatch(/^is not valid YAML: Excessive alias count/);
  });

  it("with very deep nesting is refused", () => {
    expect(refusal(rule("Deep", `a: ${"[".repeat(100_000)}`))).toMatch(/^is not valid YAML: /);
  });

  it("changes no object, and makes none from a tag", () => {
    const text = rule("Tags", '__proto__: {polluted: "yes"}\nconstructor: {prototype: {polluted: "yes"}}\nnumber: !!int 3\ndate: 2026-01-01\nbinary: !!binary aGk=\ncode: !!js/function "x"\nset: !!set {a, b}\n');
    const { documents } = readAll([write("rule.yml", text)]);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    const read = documents[0].rule;
    expect(Object.getPrototypeOf(read)).toBe(Map.prototype);
    expect(read.get("__proto__")).toEqual(new Map([["polluted", "yes"]]));
    expect(["number", "date", "binary", "code"].map((key) => read.get(key))).toEqual(["3", "2026-01-01", "aGk=", "x"]);
    expect(read.get("set")).toBeInstanceOf(Map);
  });

  it("with very many keys does not take long", () => {
    // The parser's own check for repeated keys took 12 seconds for such a file.
    const { cpuUsage } = process;
    const before = cpuUsage();
    expect(titles([write("keys.yml", rule("Keys", Array.from({ length: 25_000 }, (_, i) => `k${i}: `).join("\n")))])).toEqual(["Keys"]);
    expect(cpuUsage(before).user / 1e6).toBeLessThan(4);
  });
});

describe("the YAML parser", () => {
  it("is one development package with an exact version, imported by one file", () => {
    const { dependencies, devDependencies } = JSON.parse(read("package.json"));
    expect(dependencies).not.toHaveProperty("yaml");
    expect(devDependencies.yaml).toMatch(/^\d+\.\d+\.\d+$/);
    const importing = readdirSync("catalog").filter((name) => name.endsWith(".ts") && /from "yaml"/.test(read(`catalog/${name}`)));
    expect(importing).toEqual(["sigma-files.ts"]);
  });
});
