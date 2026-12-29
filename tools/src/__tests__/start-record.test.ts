/** The record of the one start of the real Claude Code through the adapter, made by hand in testing. */

import { describe, expect, it } from "vitest";
import { read } from "./imports.js";

const RECORD = ".aidlc/state/20261227-host-adapters/test-results.md";
const HEADING = "## Start in Claude Code";

/** What the record is missing. It is about one date, so it is not compared with the server's tools of the day. */
function recordProblems(markdown: string): string[] {
  const from = markdown.split(`\n${HEADING}\n`)[1];
  if (from === undefined) return ["no section"];
  const section = from.split(/^## /m)[0];
  const field = (name: string) => new RegExp(`^- ${name}:[ \\t]*(.*)$`, "m").exec(section)?.[1].trim() ?? "";
  const [version, command, shown] = [field("Version"), field("Command"), field("Shown")];
  const tools = new Set(shown.match(/mcp__sec_tools__\w+/g));
  return [
    ...(/^\d+\.\d+\.\d+\b/.test(version) ? [] : ["no version of Claude Code"]),
    ...(command.includes("adapters/claude-code/start.sh") ? [] : ["no command that runs start.sh"]),
    ...(/`sec_tools` connected\b/.test(shown) ? [] : ["does not say that sec_tools is connected"]),
    ...(tools.size === 10 ? [] : ["does not name ten tools"]),
    ...(/\bno built-in tool\b/.test(shown) ? [] : ["does not say that there is no built-in tool"]),
  ];
}

describe("the record of the start in Claude Code", () => {
  const record = read(RECORD);

  it("has the version, the command and what it showed (20261227-host-adapters/AC-5)", () => {
    expect(recordProblems(record)).toEqual([]);
  });

  it.each([
    ["the section", HEADING, "## Other", ["no section"]],
    ["the version", /^- Version:.*$/m, "- Version:", ["no version of Claude Code"]],
    ["the command", /^- Command:.*$/m, "- Command:", ["no command that runs start.sh"]],
    ["the connection", "`sec_tools` connected", "`sec_tools` failed", ["does not say that sec_tools is connected"]],
    ["one tool", "mcp__sec_tools__list_sources", "", ["does not name ten tools"]],
    ["the built-in tools", "no built-in tool", "", ["does not say that there is no built-in tool"]],
  ])("is reported when it lacks %s (20261227-host-adapters/AC-5)", (_name, from, to, problems) => {
    const at = record.indexOf(`\n${HEADING}\n`);
    const changed = record.slice(0, at) + record.slice(at).replace(from, to);
    expect(changed).not.toBe(record);
    expect(recordProblems(changed)).toEqual(problems);
  });
});
