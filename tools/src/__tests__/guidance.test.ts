import { describe, it, expect } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..", "..");
const FILE = "changing-or-removing-a-feature.md";

const read = (name: string) => readFileSync(join(ROOT, ".aidlc/guidance", name), "utf8");
const oneLine = (text: string) => text.replace(/\s+/g, " ");
// The index is read as text: the project has no YAML parser.
const entriesFor = (file: string) =>
  read("index.yaml")
    .split(/^ {2}- /m)
    .slice(1)
    .map((entry) => entry.trimEnd().split(/\n\s*/))
    .filter((entry) => entry.includes(`file: ${file}`));
// The text of one step, so that an instruction is noticed when it moves
// (20261229-changed-feature-guidance, code-review F2). It ends at the next step.
const step = (number: 1 | 2) =>
  read(FILE).match(new RegExp(`^## ${number}\\. .+\\n([\\s\\S]*?)\\n## `, "m"))?.[1] ?? "";

describe("the guidance for removing or changing a feature", () => {
  // These phrases are checked word for word. After a rewording, confirm that each
  // instruction is still there, then update the phrase.
  it.each([
    "list every file that describes the feature",
    "For each generated file, also list every source it is built from.",
    "Read every listed file from start to end",
    "Compare with an expected or allowed list where one is possible",
    "Otherwise, treat a word search as a safety net only.",
  ])("says: %s (20261228-feature-removal-guidance/AC-1, 20261229-changed-feature-guidance/AC-7, 20261229-knowledge-entries-in-guidance/AC-7, 20270101-specs-in-change-guidance/AC-4)", (instruction) => {
    expect(oneLine(read(FILE))).toContain(instruction);
  });

  it.each([
    ["20261229-changed-feature-guidance/AC-2, 20261229-knowledge-entries-in-guidance/AC-7, 20270101-specs-in-change-guidance/AC-4", "must cover what they say, not only the names in them"],
    ["20261229-changed-feature-guidance/AC-3, 20261229-knowledge-entries-in-guidance/AC-7, 20270101-specs-in-change-guidance/AC-4", "When only some features change, check the text they share with others"],
  ])("covers a feature that changes (%s): %s", (_criterion, instruction) => {
    expect(oneLine(read(FILE))).toContain(instruction);
  });

  it("says in step 2 to look for how the feature worked before (20261229-changed-feature-guidance/AC-4, 20261229-knowledge-entries-in-guidance/AC-7, 20270101-specs-in-change-guidance/AC-4)", () => {
    expect(oneLine(step(2))).toContain(
      "Look for text about how the feature worked before, and steps, choices or warnings that make sense only if it exists.",
    );
  });

  it("names the knowledge entries in the list of step 1 (20261229-knowledge-entries-in-guidance/AC-1, 20261229-knowledge-entries-in-guidance/AC-3, 20270101-specs-in-change-guidance/AC-4)", () => {
    const list = step(1).split("\n").filter((line) => line.startsWith("- "));
    expect(list).toContainEqual(expect.stringContaining("the knowledge entries in `.aidlc/knowledge/`"));
  });

  it("says in the list of step 1 what belongs in the spec delta (20270101-specs-in-change-guidance/AC-1, 20270101-specs-in-change-guidance/AC-2)", () => {
    const list = step(1).split("\n").filter((line) => line.startsWith("- "));
    expect(list).toContainEqual(
      expect.stringContaining(
        "the specs in `.aidlc/specs/`: each requirement the change makes untrue belongs in the spec delta",
      ),
    );
  });

  it("says in step 1 to look for other copies of a corrected statement (20261229-knowledge-entries-in-guidance/AC-2, 20261229-knowledge-entries-in-guidance/AC-3, 20270101-specs-in-change-guidance/AC-4)", () => {
    expect(oneLine(step(1))).toContain(
      "When a statement about a feature is corrected, also after a review finding, look for every other file that repeats it.",
    );
  });

  it("says in its opening when to read it (20261229-changed-feature-guidance/AC-1, 20261229-knowledge-entries-in-guidance/AC-4, 20261229-knowledge-entries-in-guidance/AC-7, 20270101-specs-in-change-guidance/AC-4)", () => {
    const opening = read(FILE).match(/^# .+\n\n([\s\S]*?)\n\n/m)?.[1] ?? "";
    expect(oneLine(opening)).toContain(
      "Read this when a feature is removed, renamed, replaced, or changes what it covers",
    );
    expect(oneLine(opening)).toContain("Read it also when a statement about a feature is corrected.");
  });

  // Holds before and after the rename: only `name` may differ.
  it("keeps its description and heading (20261229-name-for-change-guidance/AC-4)", () => {
    const lines = read(FILE).split("\n");
    expect(lines).toContain(
      "description: How to remove or change a feature without leaving outdated text about it behind. Read when a feature is removed, renamed, replaced, or changes what it covers, or when a statement about a feature is corrected.",
    );
    expect(lines).toContain("# Removing or changing a feature");
  });

  it("names only repository files that exist (20261228-feature-removal-guidance/AC-1, 20261229-knowledge-entries-in-guidance/AC-1, 20270101-specs-in-change-guidance/AC-1)", () => {
    const paths = [...read(FILE).matchAll(/`([^`\s]+\/[^`\s]+)`/g)].map((match) => match[1]);
    // The whole list, so that a file named without its folder is noticed (code-review F3).
    expect(paths).toEqual([
      ".aidlc/knowledge/",
      ".aidlc/specs/",
      "adapters/claude-code/compose-prompt.sh",
      "adapters/claude-code/prompt.md",
      "workflow/system-prompt.md",
      "tools/src/__tests__/ci-workflow.test.ts",
      "tools/src/__tests__/guides.test.ts",
    ]);
    expect(paths.filter((path) => !existsSync(join(ROOT, path)))).toEqual([]);
  });

  // Leaves out `on_demand` of the page, which the next test checks. The file and name are those
  // since 20261229-name-for-change-guidance.
  it("has its file and name in the index, and leaves the diagrams page on-demand (20261229-read-change-guidance-early/AC-5, 20261229-name-for-change-guidance/AC-2, 20261229-name-for-change-guidance/AC-3, 20261229-name-for-change-guidance/AC-5, 20270101-specs-in-change-guidance/AC-5)", () => {
    expect(entriesFor(FILE).map((entry) => entry.filter((line) => !line.startsWith("on_demand:")))).toEqual([
      [`file: ${FILE}`, "name: changing-or-removing-a-feature"],
    ]);
    expect(entriesFor("mermaid-diagrams.md")).toEqual([
      ["file: mermaid-diagrams.md", "name: mermaid-diagrams", "on_demand: true"],
    ]);
  });

  it("is in the index once, as a layer that every phase reads (20261229-read-change-guidance-early/AC-1, 20261229-read-change-guidance-early/AC-2, 20261229-name-for-change-guidance/AC-2, 20261229-name-for-change-guidance/AC-3, 20261229-name-for-change-guidance/AC-5)", () => {
    // Without `on_demand`, the always-read rule covers the page.
    expect(entriesFor(FILE)).toEqual([[`file: ${FILE}`, "name: changing-or-removing-a-feature"]]);
  });

  it("has its old name nowhere in use (20261229-name-for-change-guidance/AC-2, 20261229-name-for-change-guidance/AC-3)", () => {
    // The new name contains the old one.
    const oldName = /(?<!changing-or-)removing-a-feature/;
    const knowledge = join(ROOT, ".aidlc/knowledge");
    const entries = readdirSync(knowledge, { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".yaml"));
    // Fails when the folder moves and the search would find nothing for that reason.
    expect(entries).toContain(join("modules", "feature-removal-guidance.yaml"));
    expect(entries.filter((file) => oldName.test(readFileSync(join(knowledge, file), "utf8")))).toEqual([]);
    expect(read("index.yaml")).not.toMatch(oldName);
    expect(existsSync(join(ROOT, ".aidlc/guidance/removing-a-feature.md"))).toBe(false);
  });

  it("fits on one page (20261228-feature-removal-guidance/AC-3, 20261229-changed-feature-guidance/AC-6, 20261229-knowledge-entries-in-guidance/AC-5, 20270101-specs-in-change-guidance/AC-3)", () => {
    const text = read(FILE);
    // Counted as `wc` counts them.
    expect(text.split("\n").length - 1).toBeLessThanOrEqual(50);
    expect(text.trim().split(/\s+/).length).toBeLessThanOrEqual(450);
  });

  it("says in its front matter when to read it (20261228-feature-removal-guidance/AC-4, 20261229-changed-feature-guidance/AC-1, 20261229-changed-feature-guidance/AC-5, 20261229-knowledge-entries-in-guidance/AC-4, 20261229-knowledge-entries-in-guidance/AC-6, 20261229-knowledge-entries-in-guidance/AC-7, 20261229-name-for-change-guidance/AC-2, 20261229-name-for-change-guidance/AC-3, 20270101-specs-in-change-guidance/AC-5)", () => {
    const frontMatter = read(FILE).match(/^---\n([\s\S]*?)\n---\n/)?.[1].split("\n");
    expect(frontMatter).toContain("name: changing-or-removing-a-feature");
    expect(frontMatter).toContainEqual(
      expect.stringMatching(/^description: .*\bRead when a feature is removed, renamed, replaced, or changes what it covers, or when a statement about a feature is corrected\.$/),
    );
  });
});
