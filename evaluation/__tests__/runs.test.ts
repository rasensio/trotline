/**
 * How the output of a session becomes a report, a record and a row. The events are invented.
 *
 * Verifies: 20261227-published-evaluation-runs/AC-1, 20261227-published-evaluation-runs/AC-6, 20261227-published-evaluation-runs/AC-11, 20261227-published-evaluation-runs/AC-15
 */

import { describe, expect, it } from "vitest";
import { readEvents, recordOf, reportOf, showsCredential, tableRow, withoutPersonalData } from "../runs.js";
import { MODEL, TOOLS, assistant, calls, hook, init, lines, lostConnection, normalRun, result, says, toolResult } from "./session-events.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-published-evaluation-runs/AC-${n}`).join(", ");
const START = { incident: "sample-incident", run: 2, startedAt: "2027-01-02T00:00:00.000Z", commit: "abcdef1", effort: "high", model: MODEL, allowedTools: TOOLS };
const record = (events: unknown[]) => recordOf(readEvents(lines(events)), START, []);

describe("the report", () => {
  it(`is every text of the agent, in order and as written (${ac(8)})`, () => {
    expect(reportOf(readEvents(lines(normalRun("# One\n\n  two  \n"))))).toBe("# One\n\n  two  \n\n\nLast part.");
  });

  it("leaves out other sessions, messages of the host and a line that was cut", () => {
    const events = [init(), assistant([{ type: "text", text: "helper" }], MODEL, { parent_tool_use_id: "x" }), says("host", "<synthetic>"), says("agent")];
    expect(reportOf(readEvents(`${lines(events)}{"type":"assist`))).toBe("agent");
  });
});

describe(`the outcome (${ac(1, 6)})`, () => {
  it("of a normal run is counted, with the model that answered", () => {
    expect(record(normalRun())).toEqual({
      incident: "sample-incident", run: 2, outcome: "counted", cause: null, startedAt: START.startedAt, durationMs: 61000, commit: "abcdef1",
      host: "Claude Code", hostVersion: "2.1.358", effort: "high", modelAsked: MODEL, modelsAnswered: [MODEL],
      modelUsage: { [MODEL]: { inputTokens: 10, outputTokens: 20, cacheReadInputTokens: 30, cacheCreationInputTokens: 40, costUSD: 1.2345, costBasis: "list" } },
      tools: TOOLS, toolServer: "connected", toolCalls: { mcp__sec_tools__list_sources: 1, mcp__sec_tools__dns_search: 1 }, permissionDenials: [],
      textAddedByHost: 0, turns: 3, stopReason: "end_turn", terminalReason: "completed", costUsd: 1.2345, replaced: [],
    });
  });

  it.each<[string, unknown[]]>([
    ["asked a question", [init(), says("Which account is in scope?"), result()]],
    ["wrote nothing", [init(), result()]],
    ["declined to answer", [init(), result({ is_error: true, stop_reason: "refusal" })]],
  ])("is counted when the agent %s", (_name, events) => {
    expect(record(events)).toMatchObject({ outcome: "counted", cause: null });
  });

  it.each<[string, unknown[], string]>([
    ["nothing started", [], "The session did not start."],
    ["the connection was lost", [init(), says("Half"), ...lostConnection()], "The session ended with an error (api_error)."],
    ["there is no result", [init(), says("Half")], "The session ended without a result."],
    ["the tool server failed", [init({ mcp_servers: [{ name: "sec_tools", status: "failed" }] }), result()], "The tool server was not connected."],
    ["there is an eleventh tool", [init({ tools: [...TOOLS, "Bash"] }), result()], "The session did not have exactly the allowed tools."],
    ["a tool is missing", [init({ tools: TOOLS.slice(1) }), result()], "The session did not have exactly the allowed tools."],
  ])("is broken when %s", (_name, events, cause) => {
    expect(record(events)).toMatchObject({ outcome: "broken", cause });
  });

  it("is broken, and not another model, for an error text of the host", () => {
    expect(record([init(), ...lostConnection()]).modelsAnswered).toEqual([]);
  });

  it("is other-model when one message came from another model, and a suffix does not count", () => {
    expect(record([init(), says("a"), says("b", "claude-sonnet-5-6"), result()])).toMatchObject({ outcome: "other-model", modelsAnswered: [MODEL, "claude-sonnet-5-6"] });
    expect(record([init(), says("a", `${MODEL}[1m]`), result()])).toMatchObject({ outcome: "counted", modelsAnswered: [`${MODEL}[1m]`] });
  });

  it("is other-model when only the usage names another model (code-review F6)", () => {
    const usage = (model: string) => ({ modelUsage: { [MODEL]: {}, [model]: {} } });
    expect(record([init(), says("a"), result(usage("claude-sonnet-5-6"))])).toMatchObject({ outcome: "other-model", modelsAnswered: [MODEL] });
    expect(record([init(), says("a"), result(usage(`${MODEL}[1m]`))]).outcome).toBe("counted");
  });

  it("has no cost when none was reported", () => {
    expect(record([init()]).costUsd).toBeNull();
  });
});

describe("text that the host adds", () => {
  it.each<[string, unknown, number]>([
    ["a second message", { type: "user", message: { content: [{ type: "text", text: "go on" }] } }, 1],
    ["a second message as plain text", { type: "user", message: { content: "go on" } }, 1],
    ["a tool result", toolResult(), 0],
    ["a hook with context", hook("PostToolUse", '{"hookSpecificOutput":{"additionalContext":"x"}}'), 1],
    ["a hook that blocks the end", hook("Stop", '{"decision":"block","reason":"x"}'), 1],
    ["a hook with plain text at the start", hook("SessionStart", "remember this"), 1],
    ["a hook with plain text at the end", hook("Stop", "done"), 0],
    ["a hook without text", hook("UserPromptSubmit", "{}\n"), 0],
  ])("is counted for %s", (_name, event, count) => {
    expect(record([init(), event, result()]).textAddedByHost).toBe(count);
  });
});

it(`copies no unknown field, message or path of the host (${ac(15)})`, () => {
  const events = [init({ plugins: [{ path: "/Users/someone/p" }] }), calls("dns_search"), ...lostConnection(), result({ is_error: true, terminal_reason: "at /Users/someone/x", secret: "new field" })];
  const text = JSON.stringify(record(events));
  expect(text).toContain("no code");
  // The ID is taken from the events, so that a changed one is still looked for (code-review F15).
  for (const word of ["someone", "new field", init().session_id, "private thought"]) expect(text).not.toContain(word);
});

describe(`personal data (${ac(8, 15)})`, () => {
  const runner = { userName: "jdoe", home: "/data/jdoe", mail: "j.doe@private.example" };
  const EVIDENCE = 'priya.nair@larkfield.example 11111111-2222-3333-4444-555555555555 "/home/ec2-user/x"';

  it("is replaced, and each kind is named with its number", () => {
    const text = "/Users/someone/a, /data/jdoe/b, x@y.example, J.Doe@private.example, 99999999-2222-3333-4444-555555555555, by jdoe.";
    expect(withoutPersonalData(text, EVIDENCE, runner)).toEqual({
      text: "[home folder]/a, [home folder]/b, [mail address], [mail address], [ID], by [user name].",
      replaced: [{ kind: "home folder", count: 2 }, { kind: "mail address", count: 2 }, { kind: "ID", count: 1 }, { kind: "user name", count: 1 }],
    });
  });

  it("stays when the evidence has it", () => {
    const text = "Priya.Nair@larkfield.example used 11111111-2222-3333-4444-555555555555 in /home/ec2-user/x. jdoesnt stays.";
    expect(withoutPersonalData(text, EVIDENCE, runner)).toEqual({ text, replaced: [] });
  });

  it("is no credential, and a credential is found", () => {
    expect(showsCredential("x@y.example")).toBe(false);
    expect(showsCredential(`sk-ant-${"a1".repeat(10)}`)).toBe(true);
    expect(showsCredential(`ghp_${"a1B2".repeat(9)}`)).toBe(true);
  });
});

describe(`the row (${ac(11)})`, () => {
  const score = (pass: boolean) =>
    ({ dimensions: { a: { score: 90 }, b: { score: 80 }, c: { score: 70 }, d: { score: 60 } }, overall: 75, pass }) as unknown as Parameters<typeof tableRow>[1];

  it("has the scores, the result as a word, the cost and links that name their target", () => {
    expect(tableRow(record(normalRun()), score(false), ["score.txt", "run.json", "report.md"])).toBe(
      "| sample-incident, run 2 | counted | 90 | 80 | 70 | 60 | 75 | FAIL | 1.23 USD | [report of sample-incident, run 2](runs/sample-incident-2/report.md), [score of sample-incident, run 2](runs/sample-incident-2/score.txt), [record of sample-incident, run 2](runs/sample-incident-2/run.json) |",
    );
  });

  it("has dashes for a broken run, and does not call an unknown cost 0", () => {
    expect(tableRow(record([init()]), null, ["run.json"])).toBe(
      "| sample-incident, run 2 | broken | – | – | – | – | – | – | not reported | [record of sample-incident, run 2](runs/sample-incident-2/run.json) |",
    );
  });
});
