/**
 * Reads the output of a Claude Code session, and makes what evaluation/runs/ stores about it.
 *
 * Nothing here starts a program or writes a file: record-run.ts does. The rules are explained in
 * evaluation/runs/README.md. They are fixed, so that nobody chooses after a run whether it counts.
 */

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { showsSecret } from "./secrets.js";
import type { ScoreResult } from "./types.js";

export interface Incident {
  bundle: string;
  key: string;
  scopes: string[];
  accept: string[];
  /** How many runs are counted. */
  runs: number;
  message: string;
}

export interface Setup {
  model: string;
  effort: string;
  incidents: Record<string, Incident>;
}

export type Outcome = "counted" | "broken" | "other-model";

interface ModelUsage {
  inputTokens: number;
  outputTokens: number;
  cacheReadInputTokens: number;
  cacheCreationInputTokens: number;
  costUSD: number;
  /** "list" is a price calculated from the usage, not a bill. */
  costBasis: string | null;
}

export interface RunRecord {
  incident: string;
  /** Counts the runs that were started on this incident, also broken ones. */
  run: number;
  outcome: Outcome;
  /** Why the run is broken. One of a few fixed texts, because a message of the host can hold a path. */
  cause: string | null;
  startedAt: string;
  durationMs: number | null;
  commit: string;
  host: "Claude Code";
  hostVersion: string | null;
  effort: string;
  modelAsked: string;
  modelsAnswered: string[];
  modelUsage: Record<string, ModelUsage>;
  tools: string[];
  toolServer: string | null;
  toolCalls: Record<string, number>;
  permissionDenials: string[];
  /** Messages to the agent after the opening one that are not tool results, and hooks that gave it text. */
  textAddedByHost: number;
  turns: number | null;
  stopReason: string | null;
  terminalReason: string | null;
  /** Null when the session did not report it. */
  costUsd: number | null;
  /** What was replaced in the stored report. */
  replaced: { kind: string; count: number }[];
}

/** An event of `--output-format stream-json`. Its form belongs to Claude Code, so nothing in it is certain. */
type Event = Record<string, any>;

/** The name that Claude Code gives to its own messages, such as the text of an error. */
const NO_MODEL = "<synthetic>";
const SERVER = "sec_tools";

/** The events of a session. A line that is no event, such as one cut short, is left out. */
export function readEvents(output: string): Event[] {
  return output.split("\n").flatMap((line) => {
    if (!line.startsWith("{")) return [];
    try {
      return [JSON.parse(line) as Event];
    } catch {
      return [];
    }
  });
}

const blocksOf = (event: Event): Event[] => (Array.isArray(event.message?.content) ? event.message.content : []);
const ofMainSession = (event: Event) => (event.parent_tool_use_id ?? null) === null;
/** What the model wrote in the main session. */
const answersOf = (events: Event[]) =>
  events.filter((event) => event.type === "assistant" && ofMainSession(event) && event.message?.model !== NO_MODEL);

/** Everything that the agent wrote to the analyst, in order, as it wrote it. */
export function reportOf(events: Event[]): string {
  return answersOf(events)
    .flatMap(blocksOf)
    .filter((block) => block.type === "text" && typeof block.text === "string")
    .map((block) => block.text)
    .join("\n\n");
}

/** The model without a suffix such as [1m]. */
const plainModel = (model: string) => model.replace(/\[[^\]]*\]$/, "");
const textOrNull = (value: unknown) => (typeof value === "string" ? value : null);
const numberOrNull = (value: unknown) => (typeof value === "number" ? value : null);
/** A code of the host, and never a message. */
const codeOrNull = (value: unknown) => (typeof value === "string" && /^[\w-]{1,60}$/.test(value) ? value : null);

function addsText(event: Event): boolean {
  if (event.type === "user" && ofMainSession(event)) {
    return typeof event.message?.content === "string" || blocksOf(event).some((block) => block.type !== "tool_result");
  }
  if (event.subtype !== "hook_response") return false;
  // Claude Code gives the agent the plain output of these two hooks, `additionalContext` of any hook, and why one blocked.
  const output = String(event.stdout ?? event.output ?? "").trim();
  if (/"additionalContext"|"decision"\s*:\s*"block"/.test(output)) return true;
  return output !== "" && !output.startsWith("{") && ["SessionStart", "UserPromptSubmit"].includes(event.hook_event);
}

/** Why the session broke, or null. A session that the agent ended itself is not broken, whatever it wrote. */
function causeOf(init: Event | undefined, result: Event | undefined, allowedTools: string[], refused: boolean): string | null {
  if (!init) return "The session did not start.";
  if (statusOf(init) !== "connected") return "The tool server was not connected.";
  if (!sameTools(init.tools, allowedTools)) return "The session did not have exactly the allowed tools.";
  if (!result) return "The session ended without a result.";
  if (result.is_error === true && !refused) return `The session ended with an error (${codeOrNull(result.terminal_reason) ?? "no code"}).`;
  return null;
}

const statusOf = (init: Event | undefined) => textOrNull(init?.mcp_servers?.find?.((server: Event) => server.name === SERVER)?.status);
const sameTools = (tools: unknown, allowed: string[]) =>
  Array.isArray(tools) && JSON.stringify([...tools].sort()) === JSON.stringify([...allowed].sort());

export interface Start {
  incident: string;
  run: number;
  startedAt: string;
  commit: string;
  effort: string;
  model: string;
  allowedTools: string[];
}

/** The record of a session. It copies only named fields, so a new field of Claude Code is never published by accident. */
export function recordOf(events: Event[], start: Start, replaced: RunRecord["replaced"]): RunRecord {
  const init = events.find((event) => event.type === "system" && event.subtype === "init");
  const result = events.filter((event) => event.type === "result").at(-1);
  const answers = answersOf(events);
  const modelsAnswered = [...new Set(answers.map((event) => String(event.message?.model)))];
  // A model that declines to answer has ended the run itself.
  const refused = result?.stop_reason === "refusal" || answers.some((event) => event.message?.stop_reason === "refusal");
  const cause = causeOf(init, result, start.allowedTools, refused);
  // The usage also names a model that worked only for the host, for example on a summary.
  const isOther = [...modelsAnswered, ...Object.keys(result?.modelUsage ?? {})].some((model) => plainModel(model) !== plainModel(start.model));

  const toolCalls: Record<string, number> = {};
  for (const block of answers.flatMap(blocksOf)) {
    if (block.type === "tool_use") toolCalls[block.name] = (toolCalls[block.name] ?? 0) + 1;
  }
  return {
    incident: start.incident,
    run: start.run,
    outcome: cause ? "broken" : isOther ? "other-model" : "counted",
    cause,
    startedAt: start.startedAt,
    durationMs: numberOrNull(result?.duration_ms),
    commit: start.commit,
    host: "Claude Code",
    hostVersion: textOrNull(init?.claude_code_version),
    effort: start.effort,
    modelAsked: start.model,
    modelsAnswered,
    modelUsage: Object.fromEntries(
      Object.entries((result?.modelUsage ?? {}) as Record<string, Event>).map(([model, usage]) => [
        model,
        {
          inputTokens: Number(usage.inputTokens ?? 0),
          outputTokens: Number(usage.outputTokens ?? 0),
          cacheReadInputTokens: Number(usage.cacheReadInputTokens ?? 0),
          cacheCreationInputTokens: Number(usage.cacheCreationInputTokens ?? 0),
          costUSD: Number(usage.costUSD ?? 0),
          costBasis: codeOrNull(usage.costBasis),
        },
      ]),
    ),
    tools: Array.isArray(init?.tools) ? init.tools.map(String) : [],
    toolServer: statusOf(init),
    toolCalls,
    permissionDenials: (Array.isArray(result?.permission_denials) ? result.permission_denials : []).map((denial: Event) => String(denial.tool_name)),
    textAddedByHost: events.filter(addsText).length,
    turns: numberOrNull(result?.num_turns),
    stopReason: codeOrNull(result?.stop_reason),
    terminalReason: codeOrNull(result?.terminal_reason),
    costUsd: numberOrNull(result?.total_cost_usd),
    replaced,
  };
}

/** What only the one who runs the command knows. It is never stored. */
export interface Runner {
  userName: string;
  home: string;
  mail: string;
}

/** The logs of an incident, without the page that explains them. */
export function evidenceOf(bundle: string): string {
  return readdirSync(bundle)
    .filter((file) => file !== "README.md")
    .map((file) => readFileSync(join(bundle, file), "utf-8"))
    .join("\n");
}

const literal = (text: string) => text.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&");

/** Forms of personal data, with what replaces each. The order counts: a home folder holds a user name. */
function formsOf(runner?: Runner): { kind: string; form: RegExp }[] {
  const own = (text: string | undefined, form: (text: string) => string) => (text ? [form(literal(text))] : []);
  return [
    { kind: "home folder", form: new RegExp([...own(runner?.home, (home) => `${home}(?![\\w.-])`), "(?:/Users|/home)/[\\w.-]+"].join("|"), "gi") },
    { kind: "mail address", form: new RegExp([...own(runner?.mail, (mail) => mail), "[\\w.%+-]+@[\\w-]+(?:\\.[\\w-]+)+"].join("|"), "gi") },
    { kind: "ID", form: /\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/gi },
    ...own(runner?.userName, (name) => `(?<![\\w])${name}(?![\\w])`).map((form) => ({ kind: "user name", form: new RegExp(form, "gi") })),
  ];
}

/** Replaces personal data. A value that is in the evidence is made up and stays: a report has to name it. */
export function withoutPersonalData(text: string, evidence: string, runner?: Runner): { text: string; replaced: RunRecord["replaced"] } {
  const known = evidence.toLowerCase();
  const replaced: RunRecord["replaced"] = [];
  for (const { kind, form } of formsOf(runner)) {
    let count = 0;
    text = text.replace(form, (value) => {
      if (known.includes(value.toLowerCase())) return value;
      count += 1;
      return `[${kind}]`;
    });
    if (count) replaced.push({ kind, count });
  }
  return { text, replaced };
}

/** Whether a text shows a credential. It is then not published at all. */
export const showsCredential = (text: string) => /sk-ant-[\w-]{8,}/.test(text) || showsSecret(text);

export const folderOf = ({ incident, run }: { incident: string; run: number }) => `${incident}-${run}`;

/** The row of a run in the table of evaluation/README.md. A run without a score has a dash in each place. */
export function tableRow(record: RunRecord, score: ScoreResult | null, files: string[]): string {
  const scores = score ? [...Object.values(score.dimensions).map(({ score }) => score), score.overall, score.pass ? "PASS" : "FAIL"] : Array(6).fill("–");
  const name = `${record.incident}, run ${record.run}`;
  const labels: Record<string, string> = { "report.md": "report", "partial.md": "partial report", "score.txt": "score", "run.json": "record" };
  const links = Object.keys(labels)
    .filter((file) => files.includes(file))
    .map((file) => `[${labels[file]} of ${name}](runs/${folderOf(record)}/${file})`);
  const cost = record.costUsd === null ? "not reported" : `${record.costUsd.toFixed(2)} USD`;
  return `| ${[name, record.outcome, ...scores, cost, links.join(", ")].join(" | ")} |`;
}
