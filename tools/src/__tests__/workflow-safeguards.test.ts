/**
 * `docs/workflow-safeguards.md` lists every safeguard of the workflow, and each one is still there.
 * A test cannot tell whether new words mean less than the old ones: a person compares them.
 *
 * Verifies: 20261227-neutral-workflow/AC-5, 20261227-neutral-workflow/AC-6, 20261227-neutral-workflow/AC-7
 * 20261227-neutral-workflow/AC-24, 20270101-practice-answers-in-the-prompt/AC-6
 */

import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { read } from "./imports.js";
import { withoutStrayFiles } from "./stray-files.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-neutral-workflow/AC-${n}`).join(", ");

const DOCUMENT = "docs/workflow-safeguards.md";
const SYSTEM = "workflow/system-prompt.md";
const GENERATED = "adapters/claude-code/prompt.md";
/** Every file with rules for the agent. A new report format is covered without a change here. */
const FILES = [
  SYSTEM,
  "workflow/communication-guidelines.md",
  "adapters/claude-code/prompt-preamble.md",
  ...withoutStrayFiles(readdirSync(fileURLToPath(new URL("../../../workflow/schemas", import.meta.url)))).sort().map((name) => `workflow/schemas/${name}`),
];
const KINDS = [
  "phase", "stop point", "loop-back rule", "draft-only rule", "read-only work", "allowed tools", "evidence scope", "secrets",
  "log content", "visibility gap", "cut result", "failed call", "ruled-out tactic", "other",
];
/** Sections added after 0f959d2, which hold only safeguards. */
const NEW_SECTIONS = ["Coverage report", "Guidance for sources"];

const plain = (text: string) => text.replace(/\s+/g, " ").trim();

/** The text right under each heading. A heading inside a code block is a part of that text. */
function sectionsOf(markdown: string): Map<string, string> {
  const sections = new Map<string, string>();
  let [heading, isCode] = ["", false];
  for (const line of markdown.split("\n")) {
    if (/^\s*```/.test(line)) isCode = !isCode;
    const found = isCode ? null : /^#{1,6} (.*)$/.exec(line);
    if (found) heading = found[1];
    sections.set(heading, `${sections.get(heading) ?? ""}${found ? "" : line}\n`);
  }
  return new Map([...sections].map(([name, text]) => [name, plain(text)]));
}

interface Place { file: string; heading: string }
interface Entry { id: string; kind: string; before?: Place; now?: Place; words: string; old: string; current: string }

const placeIn = (entry: string, name: string): Place | undefined => {
  const found = new RegExp(`^- ${name}: \`([^\`]+)\`, "(.+)"$`, "m").exec(entry);
  return found ? { file: found[1], heading: found[2] } : undefined;
};

function entriesOf(document: string): Entry[] {
  return document.split(/^### (?=SG-)/m).slice(1).map((entry) => {
    const words = /^- Words: (.*)$/m.exec(entry)?.[1] ?? "";
    const quote = entry.split("\n").filter((line) => line.startsWith(">")).map((line) => line.slice(1)).join("\n");
    // The block around a part of a report format is not a part of its words.
    const quoted = plain(quote.replace(/^ ```text\n([\s\S]*)\n ```$/, "$1"));
    const row = /^\| Old words \| New words \|\n\|---\|---\|\n\| (.*) \|$/m.exec(entry)?.[1].split(" | ") ?? [];
    const [old = "", current = ""] = words === "changed" ? row.map((cell) => cell.replace(/\\([|<])/g, "$1")) : [words === "new" ? "" : quoted, quoted];
    return { id: entry.split(":")[0], kind: /^- Kind: (.*)$/m.exec(entry)?.[1] ?? "", before: placeIn(entry, "Before"), now: placeIn(entry, "Now"), words, old, current };
  });
}

type Reader = (file: string) => string;

/** What is wrong with the entries, given the files. */
function problems(entries: Entry[], readFile: Reader = read): string[] {
  const sections = new Map(FILES.map((file) => [file, sectionsOf(readFile(file))]));
  const generated = plain(readFile(GENERATED));
  const inPlace = (file: string, heading: string) => entries.filter(({ now }) => now?.file === file && now.heading === heading);
  const found: string[] = [];

  for (const [i, { id, kind, before, now, words, old, current }] of entries.entries()) {
    if (id !== `SG-${String(i + 1).padStart(3, "0")}`) found.push(`${id}: not the next number`);
    if (!KINDS.includes(kind)) found.push(`${id}: no kind`);
    // A new safeguard has no place and no words in the old files.
    if (!now || !before !== (words === "new")) found.push(`${id}: no place`);
    if (!["changed", "unchanged", "new"].includes(words) || !old !== (words === "new") || !current || (words === "unchanged") !== (old === current)) found.push(`${id}: no words`);
    if (now && !sections.get(now.file)?.get(now.heading)?.includes(current)) found.push(`${id}: not in its section`);
    if (!generated.includes(current)) found.push(`${id}: not in the generated prompt`);
  }

  for (const [file, ofFile] of sections) {
    for (const [heading, text] of ofFile) {
      const here = inPlace(file, heading);
      if (file === SYSTEM && /^Phase \d/.test(heading) && !here.some(({ kind }) => kind === "phase")) found.push(`${heading}: no entry`);
      if (file === SYSTEM && heading === "Loop-back rules") {
        const rules = here.filter(({ kind }) => kind === "loop-back rule");
        for (const bullet of text.split(/ (?=- )/).filter((part) => part.startsWith("- "))) {
          if (!rules.some(({ current }) => current.includes(bullet.slice(2)))) found.push(`no entry: ${bullet}`);
        }
      }
      const rest = here.reduce((left, { current }) => (current ? left.replaceAll(current, " § ") : left), `${heading} § ${text}`);
      for (const [stop] of rest.matchAll(/.{0,40}\bstop(?:s|ped|ping)?\b.{0,40}/gi)) found.push(`no entry: ${file}: ${stop}`);
      if (file === SYSTEM && NEW_SECTIONS.includes(heading)) {
        for (const left of rest.slice(heading.length).split("§").filter((part) => part.trim())) found.push(`no entry: ${heading}: ${left.trim()}`);
      }
    }
  }
  return found;
}

const entries = entriesOf(read(DOCUMENT));
/** Reads the files with a change in one of them. The generated prompt gets it too. */
const withChange = (file: string, change: (text: string) => string): Reader => (path) => (path === file || path === GENERATED ? change(read(path)) : read(path));
const flexible = (text: string) => new RegExp(plain(text).split(" ").map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s+"));

describe(`the list of safeguards (${ac(5, 6, 7)})`, () => {
  it("has a kind, both places and the words of each safeguard, and each is in its section", () => {
    // Guards against a document that is not read.
    expect(entries.length).toBeGreaterThan(150);
    expect(new Set(entries.map(({ kind }) => kind))).toEqual(new Set(KINDS));
    expect(new Set(entries.map(({ now }) => now?.file))).toEqual(new Set(FILES));
    expect(problems(entries)).toEqual([]);
  });

  it("fails for each entry whose words are lost", () => {
    for (const { id, now, current } of entries) {
      const lost = withChange(now!.file, (text) => text.replace(flexible(current), ""));
      expect(problems(entries, lost), id).toContain(`${id}: not in its section`);
    }
  });

  it.each<[string, string, string, string, string]>([
    ["a phase", SYSTEM, "## Phase pacing and handoff", "### Phase 7 — More\n\nDo more.\n\n## Phase pacing and handoff", "Phase 7 — More: no entry"],
    ["a loop-back rule", SYSTEM, "- Any phase -> Phase 1:", "- Phase 3 -> Phase 2: a new baseline.\n- Any phase -> Phase 1:", "no entry: - Phase 3 -> Phase 2: a new baseline."],
    ["a stop", SYSTEM, "Assume a credential may be", "Stop when unsure. Assume a credential may be", "Stop when unsure"],
    ["a stop in a report format", "workflow/schemas/timeline.md", "- Include denied calls.", "- The agent stops here.\n- Include denied calls.", "The agent stops here"],
    ["a rule of the coverage report (code-review F3)", SYSTEM, "None of these proves that nothing happened.", "None of these proves that nothing happened. Name the owner.", "Coverage report: "],
    ["a rule about guidance (code-review F3)", SYSTEM, "With `notRead`, say once", "Never quote it. With `notRead`, say once", "no entry: Guidance for sources: Never quote it."],
  ])("fails for %s without an entry", (_name, file, before, after, message) => {
    expect(read(file)).toContain(before);
    expect(problems(entries, withChange(file, (text) => text.replace(before, after))).join("\n")).toContain(message);
  });

  it.each<[string, Partial<Entry>, string]>([
    ["a kind", { kind: "important" }, "no kind"],
    ["a place", { before: undefined }, "no place"],
    ["words", { old: "", current: "" }, "no words"],
    ["its own number", { id: "SG-001" }, "not the next number"],
    ["a real change", { words: "changed" }, "no words"],
  ])("fails for an entry without %s", (_name, change, message) => {
    const at = entries.findIndex(({ words }, i) => i > 0 && words === "unchanged");
    expect(problems(entries.map((entry, i) => (i === at ? { ...entry, ...change } : entry))).join("\n")).toContain(message);
  });

  it("has an entry for each safeguard that came with the coverage report, the guidance and the manifest (code-review F3)", () => {
    const added = entries.filter(({ words }) => words === "new").map(({ now }) => now!.heading);
    expect(new Set(added)).toEqual(new Set([...NEW_SECTIONS, "Tools", "Core assumptions", "Format", "Phase 1 — Case Intake", "Phase 2 — Environment Baseline", "Phase 3 — Indicator Analysis", "Phase 4 — Scope Determination", "Phase 5 — Triage Assessment"]));
    for (const heading of NEW_SECTIONS) {
      const without = entries.filter(({ now }) => now?.heading !== heading);
      expect(problems(without).join("\n")).toContain(`no entry: ${heading}: `);
    }
  });

  it("names the same classes wherever the old words named the primary source (20261227-neutral-workflow/AC-6, code-review F2)", () => {
    const CLASSES = "sign-ins, API activity, and changes of users and roles";
    for (const [id, times] of [["SG-008", 1], ["SG-030", 1], ["SG-082", 2]] as const) {
      const { old, current } = entries.find((entry) => entry.id === id)!;
      expect(old.split("CloudTrail").length - 1, id).toBe(times);
      expect(current.split(CLASSES).length - 1, id).toBe(times);
    }
  });

  it("reads the old and the new words of an entry that changed", () => {
    const [entry] = entriesOf(
      '### SG-001: Example\n\n- Kind: other\n- Before: `a.md`, "A"\n- Now: `b.md`, "B"\n- Words: changed\n\n| Old words | New words |\n|---|---|\n| one \\| two | \\<three> |\n',
    );
    expect(entry).toEqual({
      id: "SG-001", kind: "other", before: { file: "a.md", heading: "A" }, now: { file: "b.md", heading: "B" }, words: "changed", old: "one | two", current: "<three>",
    });
  });
});

describe(`the form of the workflow (${ac(24)})`, () => {
  const prompt = read(SYSTEM);

  it("has the same six phases in the same order", () => {
    expect(prompt.match(/^### Phase .*$/gm)).toEqual([
      "### Phase 1 — Case Intake",
      "### Phase 2 — Environment Baseline",
      "### Phase 3 — Indicator Analysis",
      "### Phase 4 — Scope Determination",
      "### Phase 5 — Triage Assessment",
      "### Phase 6 — Documentation & Handoff",
    ]);
  });

  it("has the same loop-back rules", () => {
    expect(sectionsOf(prompt).get("Loop-back rules")!.match(/(?:Phase \d|Any phase) -> Phase \d/g)).toEqual([
      "Phase 4 -> Phase 2", "Phase 4 -> Phase 3", "Phase 5 -> Phase 4", "Any phase -> Phase 1",
    ]);
  });

  // At 0f959d2: 5, 5, 5, 7, 8 and 3. Phase 1 got the call of list_sources and the report, Phase 5 the list of gaps.
  // Phase 4 got the resources that a log does not cover (20270101-practice-answers-in-the-prompt/AC-6).
  it("has every step of each phase, and the new ones (20261227-neutral-workflow/AC-4)", () => {
    const steps = prompt.split(/^(?=##+ )/m).filter((part) => part.startsWith("### Phase ")).map((part) => part.match(/^- \[ \] /gm)!.length);
    expect(steps).toEqual([7, 5, 5, 8, 9, 3]);
  });

  it.each([
    ["the header of a phase", "```\n=== PHASE X: <PHASE NAME> ===\n```"],
    ["the header of a loop-back", "```\n=== LOOP BACK: Phase X -> Phase Y ===\nReason: <why you are returning to an earlier phase>\n```"],
    ["the format for missing data", "```\n!! CRITICAL DATA MISSING\n   - <what is missing and why it matters>\n```"],
    ["one phase per turn", "Run the investigation **one phase per turn**, and stop at every phase boundary for the\nanalyst."],
    ["the handoff line", "Ready to move to Phase X (<phase name>)? Reply to continue, or tell me what to adjust."],
  ])("has the same words for %s", (_name, words) => {
    expect(prompt).toContain(words);
  });
});
