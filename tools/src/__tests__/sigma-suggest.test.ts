/**
 * `npm run catalog:suggest`: what it writes and prints for a folder of made-up Sigma rules.
 *
 * Verifies: 20261227-sigma-import/AC-1, 20261227-sigma-import/AC-2, 20261227-sigma-import/AC-3,
 *   20261227-sigma-import/AC-5, 20261227-sigma-import/AC-6, 20261227-sigma-import/AC-7,
 *   20261227-sigma-import/AC-8, 20261227-sigma-import/AC-9, 20261227-sigma-import/AC-10,
 *   20261227-sigma-import/AC-11, 20261227-sigma-import/AC-12, 20261227-sigma-import/AC-13,
 *   20261227-sigma-import/AC-14, 20261227-sigma-import/AC-15, 20261227-sigma-import/AC-16,
 *   20261227-sigma-import/AC-17
 */

import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { loadCatalog } from "../../../catalog/load.js";
import { MAX_OUTPUT_MB, readArguments, suggest, writeNew, type SuggestOptions } from "../../../catalog/suggest.js";
import type { MappingPack } from "../../../catalog/types.js";
import { packProblems } from "./check-packs.js";
import { reachedFrom, read } from "./imports.js";

const RULES = fileURLToPath(new URL("fixtures/sigma", import.meta.url));
const ac = (...numbers: number[]) => numbers.map((n) => `20261227-sigma-import/AC-${n}`).join(", ");
const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;

let folder: string;
let out: string;
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "sigma-suggest-"));
  out = join(folder, "suggested.json");
});
afterEach(() => rmSync(folder, { recursive: true, force: true }));

function run(options: Partial<SuggestOptions> = {}): string[] {
  const lines: string[] = [];
  suggest({ paths: [RULES], out, ...options }, (line) => lines.push(line));
  // Paths depend on the machine.
  return lines.map((line) => line.replaceAll(`${RULES}/`, "").replaceAll(folder, "<folder>"));
}
const written = (file = out) => JSON.parse(readFileSync(file, "utf8")) as MappingPack;
/** Writes one rule for CloudTrail. `parts` replaces or adds lines. */
function rule(name: string, parts: Record<string, string> = {}): string {
  const lines = {
    title: name, id: id(1), author: "A. Author", logsource: "{product: aws, service: cloudtrail}",
    detection: "{selection: {eventSource: iam.amazonaws.com, eventName: MadeUpCreate}, condition: selection}", tags: "[attack.t1078]", ...parts,
  };
  mkdirSync(join(folder, "rules"), { recursive: true });
  const file = join(folder, "rules", name);
  writeFileSync(file, Object.entries(lines).map(([key, value]) => `${key}: ${value}\n`).join(""));
  return file;
}
/** The part of the output below a title. */
function listed(lines: string[], title: string): string[] {
  const start = lines.indexOf(`${title}:`);
  return start === -1 ? [] : lines.slice(start + 1, lines.indexOf("", start)).map((line) => line.trim());
}

describe("the file with the suggestions", () => {
  it(`has one entry for each event and technique, with its rules, and nothing filled in for the reviewer (${ac(1, 2, 5, 6, 7)})`, () => {
    run();
    expect(written().entries.map(({ event, technique }) => `${event} ${technique}`)).toEqual([
      "iam:MadeUpCreate T1136.003", "iam:MadeUpAttach T1136.003", "sts:MadeUpAssume T1078", "ec2:MadeUpStop T1489",
    ]);
    // Two rules have this link. Each keeps its own details.
    expect(written().entries[0]).toEqual({
      source: "cloudTrail",
      event: "iam:MadeUpCreate",
      technique: "T1136.003",
      reason: "",
      reference: id(1),
      reviewed: false,
      sigmaRules: [
        { id: id(1), title: "Made-up two events", author: "A. Author", license: "not stated", reference: id(1) },
        {
          id: id(2), title: "Made-up same link", author: "B. Author, C. Author", license: "MIT", reference: id(2),
          notes: ["The rule has conditions beyond the event name, so the event alone means less than the rule."],
        },
      ],
    });
    for (const entry of written().entries) expect(entry).toMatchObject({ reason: "", reviewed: false });
  });

  it(`says what a rule does not state (${ac(3)})`, () => {
    run();
    expect(written().entries[2].sigmaRules).toEqual([
      { id: "not stated", title: "Made-up rule without details", author: "not stated", license: "not stated", reference: "not stated" },
    ]);
  });

  it(`takes the licence of the rule, or else the one that is given (${ac(3)})`, () => {
    run({ license: "DRL-1.1" });
    const licenses = written().entries.map(({ sigmaRules }) => sigmaRules!.map(({ license }) => license));
    expect(licenses).toEqual([["DRL-1.1", "MIT"], ["DRL-1.1"], ["DRL-1.1"], ["DRL-1.1"]]);
    expect(written().license).toBe("See each entry");
    run({ license: "DRL-1.1", paths: [join(RULES, "a-two-events.yml")], out: join(folder, "one.json") });
    expect(written(join(folder, "one.json")).license).toBe("DRL-1.1");
  });

  it(`refers to the address of each rule when that of the folder is given (${ac(2)})`, () => {
    for (const [i, rulesUrl] of ["https://example.com/rules", "https://example.com/rules/"].entries()) {
      const file = join(folder, `${i}.json`);
      run({ rulesUrl, out: file });
      const [entry] = written(file).entries;
      expect(entry.reference).toBe("https://example.com/rules/a-two-events.yml");
      expect(entry.sigmaRules!.map(({ reference }) => reference)).toEqual(["https://example.com/rules/a-two-events.yml", "https://example.com/rules/sub/b-same-link.yml"]);
    }
    rule("a b#?.yml");
    run({ rulesUrl: "https://example.com", paths: [join(folder, "rules")] });
    expect(written().entries[0].reference).toBe("https://example.com/a%20b%23%3F.yml");
  });

  it(`keeps two copies of a rule once, and every author of a list (${ac(7)})`, () => {
    rule("a.yml", { title: "Same" });
    rule("b.yml", { title: "Same" });
    rule("c.yml", { title: "Same", author: "[B. Author, C. Author]" });
    run({ paths: [join(folder, "rules")] });
    expect(written().entries).toHaveLength(1);
    expect(written().entries[0].sigmaRules!.map(({ author }) => author)).toEqual(["A. Author", "B. Author, C. Author"]);
  });

  it(`has no fault when each rule has a licence (${ac(1, 2)})`, () => {
    run({ license: "DRL-1.1" });
    expect(packProblems("made-up.json", written(), loadCatalog())).toEqual([]);
  });

  it(`is always the same, and holds no date and no path of this machine (${ac(17)})`, () => {
    run();
    const first = readFileSync(out, "utf8");
    rmSync(out);
    run();
    expect(readFileSync(out, "utf8")).toBe(first);
    expect(first).not.toContain(RULES);
    expect(first).not.toMatch(/20\d\d-\d\d-\d\d/);
  });
});

describe("the lists that are printed", () => {
  it(`name every file, rule, technique and link that gave no suggestion, with the reason (${ac(8, 9, 10, 11, 13)})`, () => {
    const lines = run();
    expect(listed(lines, "Files that were not read, or only in part")).toEqual([
      expect.stringMatching(/^broken\.yml is not valid YAML: /),
      "not-a-rule.yml is not a Sigma rule",
    ]);
    expect(listed(lines, "Rules that were skipped")).toEqual([
      "correlation.yml (Made-up correlation): this kind of rule is not supported: it is a correlation",
      "no-event.yml (Made-up pattern): no exact event name: the rule names no event exactly, together with its service",
      "no-tag.yml (Made-up rule with a tactic only): no tag of an ATT&CK technique",
      "only-revoked.yml (Made-up revoked technique): none of its techniques can be suggested",
      "other-log.yml (Made-up rule for another log): the rule is for another log than AWS CloudTrail",
    ]);
    const old = "old-techniques.yml (Made-up old techniques)";
    expect(listed(lines, "Techniques that were skipped")).toEqual([
      `${old}: T1562.008 is revoked. ATT&CK replaced it by T1685.002, which is not suggested`,
      `${old}: T1108 is deprecated`,
      `${old}: T9999 is not in ATT&CK`,
      `${old}: T1496.A007 is not in ATT&CK`,
      "only-revoked.yml (Made-up revoked technique): T1562.008 is revoked. ATT&CK replaced it by T1685.002, which is not suggested",
    ]);
    // The second event is logs:DeleteLogGroup in CloudTrail. The pack has it under another name.
    expect(listed(lines, "Links that were already there")).toEqual([
      "cloudtrail:StopLogging to T1685.002 is in aws.json: known.yml (Made-up known links)",
      "cloudwatch:DeleteLogGroup to T1685.002 is in aws.json: known.yml (Made-up known links)",
    ]);
  });

  it(`end with the numbers, and leave out no rule (${ac(12)})`, () => {
    const lines = run();
    expect(lines.slice(-5)).toEqual([
      "Wrote <folder>/suggested.json. No lookup uses an entry before a person reviewed it: see catalog/README.md.",
      "Rules read: 10", "Entries suggested: 4", "Rules skipped: 5", "Links already there: 2",
    ]);
    const titles = readdirSync(RULES, { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".yml") && !["broken.yml", "not-a-rule.yml"].includes(file))
      .map((file) => /^title: (.*)$/m.exec(readFileSync(join(RULES, file), "utf8"))![1]);
    expect(titles).toHaveLength(10);
    const everything = `${lines.join("\n")}\n${readFileSync(out, "utf8")}`;
    for (const title of titles) expect(everything).toContain(title);
  });

  it(`use the name of the pack for a known event with a new technique (${ac(4, 11)})`, () => {
    rule("a.yml", { detection: "{a: {eventSource: logs.amazonaws.com, eventName: [deleteloggroup, MadeUpGroup]}, condition: a}" });
    run({ paths: [join(folder, "rules")] });
    expect(written().entries.map(({ event }) => event)).toEqual(["cloudwatch:DeleteLogGroup", "logs:MadeUpGroup"]);
  });

  it(`write no file when there is nothing to suggest (${ac(12)})`, () => {
    const lines = run({ paths: [join(RULES, "known.yml")] });
    expect(lines).toContain("There is nothing to suggest, so no file was written.");
    expect(lines.slice(-4)).toEqual(["Rules read: 1", "Entries suggested: 0", "Rules skipped: 0", "Links already there: 2"]);
    expect(existsSync(out)).toBe(false);
  });
});

describe("an output file that exists (20261227-sigma-import/AC-14)", () => {
  it("is not changed, and no rule is read", () => {
    writeFileSync(out, "reviewed work");
    const lines: string[] = [];
    expect(() => suggest({ paths: [RULES], out }, (line) => lines.push(line))).toThrow(`${out} exists. Name a new file, so that no reviewed work is lost. Nothing was changed.`);
    expect(lines).toEqual([]);
    expect(readFileSync(out, "utf8")).toBe("reviewed work");
  });

  it("is not changed either when it appears while the rules are read (code-review F8)", () => {
    // The first check has passed then, so only the way in which the file is opened protects it.
    writeFileSync(out, "reviewed work");
    expect(() => writeNew(out, "suggestions")).toThrow(`${out} exists. Name a new file, so that no reviewed work is lost. Nothing was changed.`);
    expect(readFileSync(out, "utf8")).toBe("reviewed work");
  });

  it("can be a link to nothing, which is not followed", () => {
    symlinkSync(join(folder, "elsewhere.json"), out);
    expect(() => run()).toThrow(/exists/);
    expect(existsSync(join(folder, "elsewhere.json"))).toBe(false);
  });

  it("is also not made in a folder that does not exist", () => {
    expect(() => run({ out: join(folder, "missing", "a.json") })).toThrow(/could not be written/);
    expect(existsSync(join(folder, "missing"))).toBe(false);
  });
});

describe("the arguments", () => {
  it("are read by name", () => {
    expect(readArguments(["a", "--out", "o.json", "b", "--license", "DRL-1.1", "--rules-url", "https://example.com"])).toEqual({
      paths: ["a", "b"], out: "o.json", license: "DRL-1.1", rulesUrl: "https://example.com",
    });
    expect(() => readArguments(["a", "--force"])).toThrow(/--force[\s\S]*Usage: npm run catalog:suggest/);
    expect(() => readArguments(["a", "--out"])).toThrow(/--out[\s\S]*Usage/);
  });

  it.each<[string, Partial<SuggestOptions>, RegExp]>([
    ["no path", { paths: [] }, /at least one file or folder/],
    ["no output file", { out: "" }, /--out/],
    ["an empty licence", { license: " " }, /--license/],
    ["two paths with an address", { paths: ["a", "b"], rulesUrl: "https://example.com" }, /only one path/],
    ["the address with a file instead of a folder (code-review F7)", { paths: [join(RULES, "known.yml")], rulesUrl: "https://example.com" }, /^--rules-url is the address of a folder/],
    ...["example.com", "file:///etc", "javascript:alert(1)", "https://user:secret@example.com", "https://example.com/?a=b", "https://example.com/#", "https://exam ple.com"].map(
      (rulesUrl): [string, Partial<SuggestOptions>, RegExp] => [`the address ${rulesUrl}`, { rulesUrl }, /^--rules-url needs an address/],
    ),
  ])("are refused before a rule is read: %s", (_, options, message) => {
    expect(() => run(options)).toThrow(message);
    expect(existsSync(out)).toBe(false);
  });
});

describe("rule files as data (20261227-sigma-import/AC-15)", () => {
  it("do not steer the terminal or choose a path", () => {
    rule("a.yml", { title: String.raw`"\e[2J\rRules read: 99\u202e ../../x"`, id: '"../../../etc/passwd"', tags: "[x]" });
    rule("b.yml", { title: '"Good"', id: '"../../../etc/passwd"' });
    const lines = run({ paths: [join(folder, "rules")] });
    expect(lines.join("")).not.toMatch(/[\u0000-\u001f\u007f\u202e]/);
    expect(lines.filter((line) => line.startsWith("Rules read:"))).toEqual(["Rules read: 2"]);
    expect(readdirSync(folder).sort()).toEqual(["rules", "suggested.json"]);
  });

  it("show hidden characters in the file that the reviewer reads (code-review F2)", () => {
    const title = "Good \u202e\u009b2J\u007f\u2028\u{e0041} rule";
    rule("a.yml", { title: JSON.stringify(title) });
    run({ paths: [join(folder, "rules")] });
    const text = readFileSync(out, "utf8");
    expect(text.replaceAll("\n", "")).not.toMatch(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u);
    expect(text).toContain(String.raw`"title": "Good \u202e\u009b2J\u007f\u2028\udb40\udc41 rule"`);
    expect(written().entries[0].sigmaRules![0].title).toBe(title);
  });

  it("change no object through a name", () => {
    rule("a.yml", { ["__proto__"]: "{polluted: 1}", detection: "{__proto__: {eventSource: iam.amazonaws.com, eventName: constructor}, condition: __proto__}" });
    run({ paths: [join(folder, "rules")] });
    expect(written().entries.map(({ event }) => event)).toEqual(["iam:constructor"]);
    for (const key of ["polluted", "eventName"]) expect(({} as Record<string, unknown>)[key]).toBeUndefined();
  });

  it("cannot make the output very large", () => {
    const names = Array.from({ length: 600 }, (_, i) => `Event${i}`).join(", ");
    rule("a.yml", { detection: `{a: {eventSource: iam.amazonaws.com, eventName: [${names}]}, condition: a}`, tags: "[attack.t1078, attack.t1136]" });
    rule("b.yml", { author: "x".repeat(1001) });
    const lines = run({ paths: [join(folder, "rules")] });
    expect(listed(lines, "Rules that were skipped").map((line) => line.split("): ")[1])).toEqual([
      "this kind of rule is not supported: it has more than 1000 links",
      "its ID, title, author, licence or path has more than 1000 characters",
    ]);
  });

  it("cannot make the file very large together (code-review F11)", () => {
    // 1,000 links for each rule, and each link repeats its texts. Without the limit this is about 90 MB.
    const techniques = [...loadCatalog().active.keys()].slice(0, 100).map((technique) => `attack.${technique}`).join(", ");
    const names = Array.from({ length: 10 }, (_, i) => `MadeUp${i}`).join(", ");
    for (let i = 0; i < 20; i++) {
      const text = `${i} ${"\u00e9".repeat(900)}`;
      rule(`a${10 + i}.yml`, { title: text, author: text, license: text, tags: `[${techniques}]`, detection: `{a: {eventSource: iam.amazonaws.com, eventName: [${names}]}, condition: a}` });
    }
    rule("b.yml", { title: "Usual" });
    const lines = run({ paths: [join(folder, "rules")] });
    const { length } = readFileSync(out);
    expect(length).toBeGreaterThan(1024 * 1024);
    expect(length).toBeLessThanOrEqual(MAX_OUTPUT_MB * 1024 * 1024);
    const skipped = listed(lines, "Rules that were skipped");
    expect(skipped.length).toBeGreaterThan(10);
    for (const line of skipped) expect(line).toMatch(/: the file with the suggestions would be larger than 20 MB$/);
    // The others are still suggested.
    expect(written().entries.some(({ sigmaRules }) => sigmaRules!.some(({ title }) => title === "Usual"))).toBe(true);
  });

  it("cannot make the printed lists very large (code-review F3)", () => {
    const tags = (n: number) => `[attack.t1078, ${Array.from({ length: n - 1 }, (_, i) => `attack.t1${i}x`).join(", ")}]`;
    rule("a.yml", { title: "T".repeat(5000), tags: tags(100) });
    rule("b.yml", { tags: tags(101) });
    rule("c.yml", { tags: `[attack.t1${"x".repeat(100_000)}]` });
    const lines = run({ paths: [join(folder, "rules")] });
    expect(listed(lines, "Techniques that were skipped")).toHaveLength(100);
    expect(listed(lines, "Rules that were skipped")).toContainEqual(expect.stringMatching(/b\.yml \(b\.yml\): this kind of rule is not supported: it has more than 100 techniques$/));
    for (const line of lines) expect(line.length).toBeLessThan(700);
  });

  it("cannot make the output large with a long event name", () => {
    rule("a.yml", { detection: `{a: {eventSource: iam.amazonaws.com, eventName: ${"A".repeat(1001)}}, condition: a}` });
    const lines = run({ paths: [join(folder, "rules")] });
    expect(listed(lines, "Rules that were skipped").map((line) => line.split("): ")[1])).toEqual(["one of its event names has more than 1000 characters"]);
    expect(existsSync(out)).toBe(false);
  });
});

describe("the command (20261227-sigma-import/AC-16)", () => {
  it("loads nothing that could use a network", () => {
    const { files, packages } = reachedFrom("catalog/suggest.ts");
    expect(files).toEqual(["load", "packs", "sigma-files", "sigma-rule", "suggest", "types"].map((name) => `catalog/${name}.ts`));
    expect(packages).toEqual(["node:fs", "node:path", "node:url", "node:util", "yaml"]);
    for (const file of files) expect(read(file), file).not.toMatch(/\bfetch\b|WebSocket|EventSource\s*\(|child_process/);
  });

  it("is started by hand only, and the server reaches none of its files", () => {
    const { files, packages } = reachedFrom("tools/src/index.ts");
    expect(files).toContain("catalog/load.ts");
    expect(files.filter((file) => /sigma|suggest/.test(file))).toEqual([]);
    expect(packages).not.toContain("yaml");
    const { scripts } = JSON.parse(read("package.json")) as { scripts: Record<string, string> };
    expect(scripts["catalog:suggest"]).toBe("npm run build && node dist/catalog/suggest.js");
    expect(Object.keys(scripts).filter((name) => /suggest/.test(scripts[name]))).toEqual(["catalog:suggest"]);
  });
});
