/** Both guides say, before the command that starts an investigation, that tool results go to a model provider. */
// Covers 20261227-host-adapters/AC-6, 20261227-host-adapters/AC-7, 20261227-host-adapters/AC-8 and 20261227-host-adapters/AC-9.

import { describe, expect, it } from "vitest";
import { read } from "./imports.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-host-adapters/AC-${n}`).join(", ");
const plain = (text: string) => text.replace(/\s+/g, " ");

/** The text under a heading, up to the next one of the same or a higher level. A comment in a code block is no heading. */
function section(markdown: string, heading: string): string {
  const lines = markdown.split("\n");
  const start = lines.indexOf(heading);
  if (start < 0) return "";
  const next = new RegExp(`^#{1,${heading.indexOf(" ")}} `);
  let inCode = false;
  const end = lines.findIndex((line, i) => {
    if (i <= start) return false;
    if (line.trimStart().startsWith("```")) inCode = !inCode;
    return !inCode && next.test(line);
  });
  return lines.slice(start + 1, end < 0 ? undefined : end).join("\n");
}

const CODE = /^```[\s\S]*?^```$/gm;
const NOTICE = /^> \[!IMPORTANT\]\n(?:>.*\n)+/m;

/** What the notice has to say, and the words that say it. */
const FACTS: [fact: string, words: string][] = [
  ["that results leave the machine", "**Tool results leave your machine.**"],
  ["that they hold the user's data", "They hold your log data"],
  ["who gets them", "Claude Code sends them to its model provider"],
  ["the usual provider", "This is usually Anthropic"],
  ["that another provider can apply", "or another provider when your Claude Code is set up for one"],
  ["that known secrets are hidden first", "are hidden first"],
  ["that the rest is sent", "Everything else is sent as it is"],
];

function noticeProblems(markdown: string, heading: string): string[] {
  const text = section(markdown, heading);
  const commands = [...text.matchAll(CODE)];
  if (!commands.some(([code]) => code.includes("adapters/claude-code/start.sh"))) return ["no command starts an investigation"];
  const notice = NOTICE.exec(text);
  if (!notice) return ["no notice"];
  const said = plain(notice[0].replace(/^> ?/gm, ""));
  return [
    ...(notice.index > commands[0].index ? ["the notice comes after a command"] : []),
    ...FACTS.filter(([, words]) => !said.includes(words)).map(([fact]) => `the notice does not say ${fact}`),
  ];
}

const TRY = "docker compose run --rm --build investigate";
const TRY_SENTENCE = /The results of its tools, which hold the log data, are sent to Claude Code's model provider,\s+usually Anthropic; the data of this incident is made up\./;

function tryItNowProblems(markdown: string): string[] {
  const text = section(markdown, "## Try it now");
  const command = text.indexOf(TRY);
  if (command < 0) return ["no command starts the agent"];
  return TRY_SENTENCE.test(text.slice(0, command)) ? [] : ["no notice before the command"];
}

/** Sentences that say the user's data stays where it is. A list of phrases cannot find every one. */
function contradictions(markdown: string): string[] {
  const subject = /\b(?:data|evidence|logs?|results?|records?|files?|nothing)\b/i;
  const stays = [
    /\b(?:never|not|cannot|nothing|\w+n['’]t)\b(?: \w+){0,2} (?:leaves?|leaving|sen[dt]s?|upload(?:s|ed)?|transmit(?:s|ted)?)\b/i,
    /\b(?:stays?|remains?|kept)\b[^.]{0,30}\b(?:on|in|inside) (?:this|your|the)(?: own| local)? (?:computer|machine|laptop|network)\b/i,
  ];
  return plain(markdown.replace(CODE, ""))
    .split(/(?<=[.!?:;][*"]*) /)
    .filter((sentence) => subject.test(sentence) && stays.some((pattern) => pattern.test(sentence)));
}

const GUIDES = [
  ["README.md", "## Run it in Claude Code"],
  ["adapters/claude-code/README.md", "## Run an investigation"],
] as const;

describe.each(GUIDES)("the notice in %s", (file, heading) => {
  const markdown = read(file);
  const notice = NOTICE.exec(section(markdown, heading))?.[0] ?? "";

  it(`stands before the first command and says everything (${ac(6, 7, 8)})`, () => {
    expect(noticeProblems(markdown, heading)).toEqual([]);
  });

  it(`is missed when it is gone (${ac(8)})`, () => {
    expect(notice).not.toBe("");
    expect(noticeProblems(markdown.replace(notice, ""), heading)).toEqual(["no notice"]);
  });

  it(`is reported when it comes after the command (${ac(8)})`, () => {
    const without = markdown.replace(notice, "");
    const [code] = section(without, heading).match(CODE)!;
    const moved = without.replace(code, () => `${code}\n\n${notice}`);
    expect(noticeProblems(moved, heading)).toEqual(["the notice comes after a command"]);
  });

  it.each(FACTS)(`is reported when it does not say %s (${ac(6)})`, (fact, words) => {
    const pattern = new RegExp(words.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+(?:> )?"));
    const shorter = notice.replace(pattern, "");
    expect(shorter).not.toBe(notice);
    expect(noticeProblems(markdown.replace(notice, () => shorter), heading)).toEqual([`the notice does not say ${fact}`]);
  });

  it(`is contradicted by no sentence (${ac(9)})`, () => {
    expect(contradictions(markdown)).toEqual([]);
  });
});

describe('the notice under "Try it now" in README.md', () => {
  const markdown = read("README.md");
  const sentence = TRY_SENTENCE.exec(markdown)?.[0] ?? "";

  it(`stands before the command that starts the agent (${ac(7, 8)})`, () => {
    expect(tryItNowProblems(markdown)).toEqual([]);
  });

  it(`is missed when it is gone or comes after the command (${ac(8)})`, () => {
    expect(sentence).not.toBe("");
    const without = markdown.replace(sentence, "");
    expect(tryItNowProblems(without)).toEqual(["no notice before the command"]);
    const moved = without.replace(`${TRY}\n\`\`\`\n`, () => `${TRY}\n\`\`\`\n\n${sentence}\n`);
    expect(moved).toContain(sentence);
    expect(tryItNowProblems(moved)).toEqual(["no notice before the command"]);
  });
});

describe("the check for contradictions", () => {
  it.each([
    "Your logs never leave your machine.",
    "The evidence stays on this computer.",
    "Tool results are not sent to anyone.",
    "Nothing leaves your network.",
    "Claude Code doesn't upload\nyour data.",
  ])(`finds: %s (${ac(9)})`, (sentence) => {
    expect(contradictions(`Read this first. ${sentence} Then start.`)).toHaveLength(1);
  });

  it(`allows what is true of the tool server, and the adapter guide keeps it (${ac(9)})`, () => {
    const sentence = "makes no network calls and takes no credentials";
    expect(plain(read("adapters/claude-code/README.md"))).toContain(sentence);
    expect(contradictions(`The tool server ${sentence}.`)).toEqual([]);
  });
});
