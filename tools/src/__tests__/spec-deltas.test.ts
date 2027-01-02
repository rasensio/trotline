/**
 * A change says in the section "Spec delta" of its requirements.md how it will update the specs in
 * .aidlc/specs/. When another change updates the same requirement first, that plan is out of date.
 */

import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ROOT, read } from "./imports.js";
import { entriesOf, requirementsOf, revisionOf } from "./spec-deltas.js";

const ARCHIVE = ".aidlc/specs/archive";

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
