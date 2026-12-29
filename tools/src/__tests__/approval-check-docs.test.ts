/** The guide has the steps that show what Claude Code approves. This reads the texts and starts nothing. */
// Covers 20261229-repeat-the-approval-check/AC-1,
// 20261229-repeat-the-approval-check/AC-2,
// 20261229-repeat-the-approval-check/AC-3,
// 20261229-repeat-the-approval-check/AC-4,
// 20261229-repeat-the-approval-check/AC-5,
// 20261229-repeat-the-approval-check/AC-6.

import { describe, expect, it } from "vitest";
import { read } from "./imports.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261229-repeat-the-approval-check/AC-${n}`).join(", ");
const plain = (text: string) => text.replace(/\s+/g, " ");

const GUIDE = "adapters/claude-code/README.md";
const HEADING = "## For maintainers: checking what Claude Code approves";
const guide = read(GUIDE);
const startScript = read("adapters/claude-code/start.sh");

/** The text under the heading, up to the next one of its level. */
function section(markdown: string): string {
  const [, text = ""] = markdown.split(`${HEADING}\n`);
  return text.split(/^## /m)[0];
}

/** What the section has to say, and the words that say it. */
const FACTS: [fact: string, words: string, criterion: number][] = [
  ["what the first start must show", "| `Call` | `ran` | `refused or failed`, with a text that says permission was not given |", 2],
  ["which permission is denied", "| `Permissions denied` | `none` | `mcp__sec_tools__list_sources` |", 2],
  ["that both starts show ten tools", "Both starts show ten tools, so that number is not the result of the check.", 2],
  ["what a call that runs with the copy means", "The list does not protect the user, or one of your own settings allows the tool. Do not take the new version until you know the cause.", 3],
  ["what a refused call with start.sh means", "The list does not approve the tool. Do not take the new version until you know the cause.", 3],
  ["when the check showed nothing", "The check showed nothing. Correct the cause and repeat it.", 3],
  ["when to do the check", "Do this check when you change `CLAUDE_CODE_VERSION`", 5],
  // code-review F2: results that are neither a pass nor a refusal.
  ["what more than one call means", "There is no `Call` line, there is more than one and no point above fits", 3],
  // code-review F13: two calls that both run with the copy are a broken list, not an empty result.
  ["that more than one call can run with the copy", "**A call also runs with the copy, and `Permissions denied` shows `none`.** This counts for one call and for more.", 3],
  ["what a call that failed for another reason means", "`Permissions denied` shows `none` although the call did not run.", 3],
  // code-review F4: a copy that is left behind would go into the image.
  ["when to remove the copy", "before you build the image or commit", 5],
  // code-review F3
  ["that it needs a build", "You need a build", 5],
  ["what it needs", "a signed-in Claude Code of the new version", 5],
  ["where the data goes", "It sends this made-up data to your model provider and costs a small amount", 5],
];

/** What has to be known before the first command. */
const SETTINGS: [fact: string, words: string][] = [
  ["that the settings must not allow the tool", "**Your own Claude Code settings must not allow `mcp__sec_tools__list_sources`.** Otherwise the check shows nothing."],
  ["the rule", "no rule that allows this tool or all tools of `sec_tools`"],
  ["the permission mode", "no permission mode that skips the questions"],
  ["the hook", "no hook that approves the tool"],
];

/** The commands, in the order in which they are run. */
const COMMANDS = [
  "sed '/^  mcp__sec_tools__list_sources$/d' adapters/claude-code/start.sh > adapters/claude-code/start-without-tool.sh",
  "diff adapters/claude-code/start.sh adapters/claude-code/start-without-tool.sh",
  "check() {",
  // code-review F3: the lines on which the result depends.
  '  bash "adapters/claude-code/$1" -- -p "Call list_sources once, then reply only DONE." \\',
  "    --output-format stream-json --verbose --no-session-persistence < /dev/null |",
  '    for (const a of answers) console.log("Call:", a.is_error ? "refused or failed: " + JSON.stringify(a.content) : "ran");',
  '    console.log("Permissions denied:", end.permission_denials.map((d) => d.tool_name).join(", ") || "none");',
  "check start.sh",
  "check start-without-tool.sh",
  "rm adapters/claude-code/start-without-tool.sh",
];

function guideProblems(markdown: string): string[] {
  const text = section(markdown);
  if (!text) return ["no section"];
  const before = plain(text.split("```bash")[0]);
  const lines = [...text.matchAll(/^```bash\n([\s\S]*?)^```$/gm)].flatMap(([, code]) => code.split("\n"));
  const places = COMMANDS.map((command) => lines.indexOf(command));
  return [
    ...FACTS.filter(([, words]) => !plain(text).includes(words)).map(([fact]) => `does not say ${fact}`),
    ...SETTINGS.filter(([, words]) => !before.includes(words)).map(([fact]) => `does not say before the first command: ${fact}`),
    ...COMMANDS.filter((_, i) => places[i] < 0).map((command) => `lacks the command: ${command}`),
    ...(places.some((place, i) => i > 0 && place >= 0 && place < places[i - 1]) ? ["the commands are in another order"] : []),
  ];
}

/** The lines of the script that the `sed` command of the guide takes out. */
function removedLines(markdown: string, script: string): string[] {
  const pattern = /^sed '\/(.+)\/d' /m.exec(section(markdown))?.[1];
  if (!pattern) return [];
  return script.split("\n").filter((line) => new RegExp(pattern).test(line));
}

/** The number of tools that `start.sh` approves. */
function approvedTools(script: string): number {
  const list = /^ALLOWED_TOOLS=\(\n([^)]*)^\)/m.exec(script)?.[1] ?? "";
  return list.split("\n").filter((line) => line.trim()).length;
}

/** The guide without these words, wherever its lines break. */
function without(words: string): string {
  const pattern = words.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+");
  const shorter = guide.replace(new RegExp(pattern), "");
  expect(shorter).not.toBe(guide);
  return shorter;
}

describe("the steps of the approval check in the adapter guide", () => {
  it(`are complete, and name the settings before the first command (${ac(1, 2, 3, 4, 5)})`, () => {
    expect(guideProblems(guide)).toEqual([]);
  });

  it(`are missed when the section is gone (${ac(1)})`, () => {
    expect(guideProblems(guide.replace(HEADING, "## Another section"))).toEqual(["no section"]);
  });

  it.each(FACTS)("are reported when they do not say %s", (fact, words, criterion) => {
    expect(guideProblems(without(words)), ac(criterion)).toContain(`does not say ${fact}`);
  });

  it.each(SETTINGS)(`are reported when they do not name, before the first command, %s (${ac(4)})`, (fact, words) => {
    const problem = `does not say before the first command: ${fact}`;
    expect(guideProblems(without(words))).toEqual([problem]);
    // The section is the last one, so this puts the words after the commands.
    expect(guideProblems(`${without(words)}\n${words}\n`)).toEqual([problem]);
  });

  it.each(COMMANDS)(`are reported when this command is gone: %s (${ac(1, 5)})`, (command) => {
    const shorter = guide.replace(`\n${command}\n`, "\n");
    expect(shorter).not.toBe(guide);
    expect(guideProblems(shorter)).toEqual([`lacks the command: ${command}`]);
  });

  it(`are reported when the copy is removed before it is started (${ac(1)})`, () => {
    const start = "check start-without-tool.sh";
    const removal = "rm adapters/claude-code/start-without-tool.sh";
    const swapped = guide.replace(`\n${start}\n`, "\nSWAP\n").replace(`\n${removal}\n`, `\n${start}\n`).replace("\nSWAP\n", `\n${removal}\n`);
    expect(guideProblems(swapped)).toEqual(["the commands are in another order"]);
  });
});

// code-review F3: a tool that is added or removed changes the number in the table.
describe("the number of tools in the expected results", () => {
  const row = (count: number) => `| \`Tools shown\` | ${count} | ${count} |`;

  it(`is the number that start.sh approves (${ac(2)})`, () => {
    expect(section(guide)).toContain(row(approvedTools(startScript)));
  });

  it(`is another one when a tool is added (${ac(2)})`, () => {
    const longer = startScript.replace("ALLOWED_TOOLS=(\n", "ALLOWED_TOOLS=(\n  mcp__sec_tools__new_tool\n");
    expect(longer).not.toBe(startScript);
    expect(section(guide)).not.toContain(row(approvedTools(longer)));
  });
});

describe("the copy that lacks one tool", () => {
  const LINE = "  mcp__sec_tools__list_sources";

  it(`lacks exactly the line of list_sources (${ac(1)})`, () => {
    expect(removedLines(guide, startScript)).toEqual([LINE]);
  });

  it.each([
    ["is indented in another way", `    ${LINE.trim()}`],
    ["has a second tool on the line", `${LINE} mcp__sec_tools__evidence_search`],
    ["is in quotes", `  "${LINE.trim()}"`],
  ])(`would lack nothing when the tool %s (${ac(1)})`, (_, line) => {
    const changed = startScript.replace(`${LINE}\n`, `${line}\n`);
    expect(changed).not.toBe(startScript);
    expect(removedLines(guide, changed)).toEqual([]);
  });
});

/** What is wrong with the comment directly above the version of Claude Code. */
function commentProblems(dockerfile: string, markdown: string): string[] {
  const comment = /((?:^#.*\n)+)ARG CLAUDE_CODE_VERSION=/m.exec(dockerfile)?.[1];
  if (!comment) return ["no comment directly above the version"];
  const text = plain(comment.replace(/^# ?/gm, ""));
  const heading = /"([^"]+)"/.exec(text)?.[1];
  return [
    ...(text.includes("When you change this version, check") ? [] : ["does not say when to do the check"]),
    ...(text.includes(GUIDE) ? [] : ["does not name the guide"]),
    ...(heading && markdown.split("\n").includes(`## ${heading}`) ? [] : ["names no section of the guide"]),
  ];
}

describe("the comment at CLAUDE_CODE_VERSION in the Dockerfile", () => {
  const dockerfile = read("Dockerfile");

  it(`names the guide and a section that exists in it (${ac(6)})`, () => {
    expect(commentProblems(dockerfile, guide)).toEqual([]);
  });

  it.each([
    ["is gone", /(?:^#.*\n)+(?=ARG CLAUDE_CODE_VERSION=)/m, "", "no comment directly above the version"],
    ["stands further up", /^(?=ARG CLAUDE_CODE_VERSION=)/m, "\n", "no comment directly above the version"],
    ["does not say when", "When you change this version, check", "Check", "does not say when to do the check"],
    ["names another file", GUIDE, "README.md", "does not name the guide"],
  ])(`is reported when it %s (${ac(6)})`, (_, from, to, problem) => {
    const changed = dockerfile.replace(from, to);
    expect(changed).not.toBe(dockerfile);
    expect(commentProblems(changed, guide)).toEqual([problem]);
  });

  it(`is reported when the section has another name (${ac(6)})`, () => {
    expect(commentProblems(dockerfile, guide.replace(HEADING, "## Another section"))).toEqual(["names no section of the guide"]);
  });
});
