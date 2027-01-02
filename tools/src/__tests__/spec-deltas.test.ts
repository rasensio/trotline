/**
 * A change says in the section "Spec delta" of its requirements.md how it will update the specs in
 * .aidlc/specs/. When another change updates the same requirement first, that plan is out of date.
 */

import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ROOT, reachedFrom, read } from "./imports.js";
import { entriesOf, outdatedEntries, requirementsOf, revisionOf } from "./spec-deltas.js";

const ARCHIVE = ".aidlc/specs/archive";

describe("spec deltas that are out of date", () => {
  it("has none in this repository (20270101-outdated-spec-deltas/AC-1, 20270101-outdated-spec-deltas/AC-2, 20270101-outdated-spec-deltas/AC-5)", () => {
    const outdated = outdatedEntries(ROOT);
    expect(outdated, `These entries of spec deltas are out of date:\n${outdated.join("\n")}\n`).toEqual([]);
  });

  // fixtures/outdated-spec-delta holds five files of .aidlc/ as they were at fbb720f, where main had been
  // merged into the branch of 20261227-okta-source. Its delta was repaired only after its own merge.
  it("finds the one of 20261227-okta-source, and no other (20270101-outdated-spec-deltas/AC-2, 20270101-outdated-spec-deltas/AC-4)", () => {
    expect(outdatedEntries(join(ROOT, "tools/src/__tests__/fixtures/outdated-spec-delta"))).toEqual([
      expect.stringContaining(
        "20261227-okta-source: MODIFIED technique-catalog: Link events to techniques in mapping packs: written against 86db6de5, but the text is now 22d888eb.",
      ),
    ]);
  });

  const folders: string[] = [];
  afterEach(() => {
    for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
  });

  const TEXT = "The server keeps a log.";
  const CURRENT = revisionOf(TEXT);
  /** A temporary folder with one spec and these files in .aidlc/. */
  function project(files: Record<string, string>): string {
    const root = mkdtempSync(join(tmpdir(), "spec-deltas-"));
    folders.push(root);
    const all = { "specs/a-spec.md": `# a-spec\n\n### Requirement: Keep the log\n${TEXT}\n\n_Last changed by 20270101-example, 2027-01-01._\n`, ...files };
    for (const [path, text] of Object.entries(all)) {
      mkdirSync(dirname(join(root, ".aidlc", path)), { recursive: true });
      writeFileSync(join(root, ".aidlc", path), text);
    }
    return root;
  }
  const delta = (...entries: string[]) => `# Requirements\n\n## Spec delta\n\n${entries.join("\n\n")}\n`;
  const OUTDATED = delta("### MODIFIED a-spec: Keep the log\nBase: 00000000\n\nNew text.");

  it("names every faulty entry of every unfinished change in one run (20270101-outdated-spec-deltas/AC-1, 20270101-outdated-spec-deltas/AC-2, 20270101-outdated-spec-deltas/AC-3)", () => {
    const root = project({
      "outside.md": `### Requirement: Keep the log\n${TEXT}\n`,
      "state/one/instance.yaml": "name: one\nphase:\n  status: complete\n",
      "state/one/requirements.md": OUTDATED,
      "state/two/instance.yaml": "name: two\nstatus: active\n",
      "state/two/requirements.md": delta(
        "### REMOVED a-spec: Keep the log\nBase: 00000000",
        "### REMOVED a-spec: Show the log\nBase: 00000000",
        "### MODIFIED b-spec: Keep the log\nBase: 00000000\n\nNew text.",
        `### REMOVED ../outside: Keep the log\nBase: ${CURRENT}`,
        "### MODIFIED a-spec: Keep the log\n\nNew text.",
        `### MODIFIED a-spec: Keep the log\nBase: ${CURRENT}\nBase: ${CURRENT}\n\nNew text.`,
        "### MODIFIED a-spec: Keep the log\nBase: unknown\n\nNew text.",
      ),
    });
    const outdated =
      `written against 00000000, but the text is now ${CURRENT}. Write the entry again against the current text. ` +
      "If `aidlc spec show a-spec` prints 00000000, `aidlc` calculates revisions in a new way: change spec-deltas.ts.";
    const noBase = `the entry has no readable base. The current revision is ${CURRENT}.`;
    expect(outdatedEntries(root)).toEqual([
      `one: MODIFIED a-spec: Keep the log: ${outdated}`,
      `two: REMOVED a-spec: Keep the log: ${outdated}`,
      "two: REMOVED a-spec: Show the log: the requirement is no longer in the spec.",
      "two: MODIFIED b-spec: Keep the log: the requirement is no longer in the spec.",
      "two: REMOVED ../outside: Keep the log: the requirement is no longer in the spec.",
      ...Array(3).fill(`two: MODIFIED a-spec: Keep the log: ${noBase}`),
    ]);
  });

  it("reads no spec whose name has more than 64 characters (20270101-outdated-spec-deltas/AC-3)", () => {
    const entry = (spec: string) => `### MODIFIED ${spec}: Keep the log\nBase: ${CURRENT}\n\nNew text.`;
    const [longest, tooLong] = ["a".repeat(64), "a".repeat(65)];
    const spec = `### Requirement: Keep the log\n${TEXT}\n`;
    const root = project({
      [`specs/${longest}.md`]: spec,
      [`specs/${tooLong}.md`]: spec,
      "state/one/requirements.md": delta(entry(longest), entry(tooLong)),
    });
    expect(outdatedEntries(root)).toEqual([`one: MODIFIED ${tooLong}: Keep the log: the requirement is no longer in the spec.`]);
  });

  it("reports nothing for finished changes, and for changes without an entry that has a base (20270101-outdated-spec-deltas/AC-1, 20270101-outdated-spec-deltas/AC-8)", () => {
    const root = project({
      "specs/archive/2027-01-01-archived.md": "# Spec fold",
      "state/.gitignore": "*.tmp\n",
      "state/archived/instance.yaml": "name: archived\n",
      "state/archived/requirements.md": OUTDATED,
      "state/complete/instance.yaml": "name: complete\nstatus: complete\ntemplate: quick-feature\n",
      "state/complete/requirements.md": OUTDATED,
      "state/no-requirements/instance.yaml": "name: no-requirements\n",
      "state/no-delta/requirements.md": "# Requirements\n",
      "state/only-added/requirements.md": delta("### ADDED a-spec: Show the log\n\nNew text."),
      "state/up-to-date/requirements.md": delta(`### MODIFIED a-spec: keep  the LOG\n**Base:** ${CURRENT}\n\nNew text.`),
    });
    expect(outdatedEntries(root)).toEqual([]);
  });

  it("needs only Node.js, and starts no command (20270101-outdated-spec-deltas/AC-7)", () => {
    const reader = "tools/src/__tests__/spec-deltas.ts";
    expect(reachedFrom(reader)).toEqual({ files: [reader], packages: ["node:crypto", "node:fs", "node:path"] });
  });
});

describe("reading specs and spec deltas as aidlc does (20270101-outdated-spec-deltas/AC-6)", () => {
  const TEXT = "The first line.\n\nThe second line.";

  it("gives the same revision when only spaces at the end of lines and blank lines differ", () => {
    for (const same of [`\n\n${TEXT}\n\n`, "The first line.  \n\n \t\n\nThe second line.\t", TEXT.replaceAll("\n", "\r\n")]) {
      expect(revisionOf(same), JSON.stringify(same)).toBe(revisionOf(TEXT));
    }
    for (const other of [TEXT.replace("second", "third"), TEXT.replace("\n\n", "\n"), ` ${TEXT}`]) {
      expect(revisionOf(other), JSON.stringify(other)).not.toBe(revisionOf(TEXT));
    }
  });

  it("finds each requirement of a spec, without the line that says who changed it last", () => {
    const spec = [
      "# a-spec",
      "### Requirement: Keep   the Log",
      TEXT,
      "",
      "_Last changed by 20270101-example, 2027-01-01._",
      "",
      "### Requirement: Show an example",
      "```",
      "### Requirement: Not a requirement",
      "```",
      "#### A smaller heading",
      "### Requirement: keep the log",
      "A second text for the first name.",
      "## Notes",
      "Not part of a requirement.",
    ].join("\n");
    expect([...requirementsOf(spec)]).toEqual([
      ["keep the log", revisionOf(TEXT)],
      ["show an example", revisionOf("```\n### Requirement: Not a requirement\n```\n#### A smaller heading")],
    ]);
  });

  it("finds each entry of a spec delta, with its base in plain or bold text", () => {
    const delta = [
      "### MODIFIED a-spec: Before the section",
      "## spec DELTA",
      "Some words first.",
      "### MODIFIED a-spec: Plain",
      "Base: 11111111",
      "",
      "New text.",
      "~~~~",
      "Base: 22222222",
      "```",
      "~~~",
      "### REMOVED a-spec: An example",
      "~~~~",
      "### REMOVED b-spec: Bold: with a colon",
      "**Base:** 33333333",
      "### REMOVED b-spec: Also bold",
      "**Base**: 44444444",
      "### RENAMED b-spec: Not an operation",
      "Base: 55555555",
      "### ADDED c-spec: New",
      "Text.",
      "## Notes",
      "### MODIFIED a-spec: After the section",
    ].join("\n");
    expect(entriesOf(delta).map(({ operation, spec, requirement, bases }) => [operation, spec, requirement, ...bases])).toEqual([
      ["MODIFIED", "a-spec", "Plain", "11111111"],
      ["REMOVED", "b-spec", "Bold: with a colon", "33333333"],
      ["REMOVED", "b-spec", "Also bold", "44444444"],
      ["ADDED", "c-spec", "New"],
    ]);
    expect(revisionOf(entriesOf(delta)[0].text)).toBe(revisionOf("New text.\n~~~~\nBase: 22222222\n```\n~~~\n### REMOVED a-spec: An example\n~~~~"));
    expect(entriesOf("# Requirements\n\nNo delta.")).toEqual([]);
  });

  // code-review F2. aidlc 2.118.0 does the same: it reports no delta, and no requirement in the spec.
  it("finds no requirement and no entry in a file with Windows line ends", () => {
    const spec = `### Requirement: Keep the log\n${TEXT}\n`;
    const delta = "## Spec delta\n\n### REMOVED a-spec: Keep the log\nBase: 11111111\n";
    expect([requirementsOf(spec).size, entriesOf(delta).length]).toEqual([1, 1]);
    expect([requirementsOf(spec.replaceAll("\n", "\r\n")).size, entriesOf(delta.replaceAll("\n", "\r\n")).length]).toEqual([0, 0]);
  });

  // If this fails after a change was closed, `aidlc` calculates revisions or writes entries in a new way.
  // The record has a requirement's name as the spec writes it, so letter case and spaces are not compared.
  const comparable = (lines: string[]) => lines.map((line) => line.replace(/\s+/g, " ").toLowerCase());
  const archived = readdirSync(join(ROOT, ARCHIVE)).filter((file) => file.endsWith(".md")).sort();
  it.each(archived)("gives the operations and revisions that aidlc recorded in %s", (file) => {
    const [record, delta] = read(`${ARCHIVE}/${file}`).split("\n## Delta as written\n");
    const recorded = record.split("\n").filter((line) => line.startsWith("- "));
    expect(recorded).not.toEqual([]);
    const entries = entriesOf(delta).map(({ operation, spec, requirement, bases, text }) => {
      const after = operation === "REMOVED" ? "none" : revisionOf(text);
      if (operation !== "REMOVED") {
        const written = `# ${spec}\n\n### Requirement: ${requirement}\n${text.trim()}\n\n_Last changed by ${file.slice(11, -3)}, ${file.slice(0, 10)}._\n`;
        expect([...requirementsOf(written).values()]).toEqual([after]);
      }
      return `- ${operation} ${spec}: ${requirement} — ${bases.join(", ") || "none"} → ${after}`;
    });
    expect(comparable(entries)).toEqual(comparable(recorded));
  });
});
