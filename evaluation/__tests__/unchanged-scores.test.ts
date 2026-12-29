/**
 * What the scorer says about everything except techniques is as it was, it says the same every time, and
 * a hostile report cannot make it slow.
 *
 * Verifies: 20261227-neutral-scorer/AC-21, 20261227-neutral-scorer/AC-22
 */

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { expectSteadySearch } from "../../tools/src/__tests__/search-growth.js";
import { scoreOutput } from "../score.js";
import type { AnswerKey } from "../types.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-neutral-scorer/AC-${n}`).join(", ");
const keyOf = (incident: string) => JSON.parse(readFileSync(`evaluation/answer-keys/${incident}.json`, "utf-8")) as AnswerKey;
const score = (incident: string, report: string) => scoreOutput(keyOf(incident), readFileSync(`evaluation/samples/${report}.md`, "utf-8"));

interface Before {
  report: string;
  incident: string;
  /** Information Coverage, Communication Compliance and Investigation Depth. */
  scores: number[];
  hits: string[];
  misses: string[];
}

const PHASES = ["Phase 1 Case Intake", "Phase 2 Baseline", "Phase 3 Indicator Analysis", "Phase 4 Scope", "Phase 5 Triage", "Phase 6 Documentation"];

/** Written by hand from what the scorer of efc2ed3 answered, without the lines about techniques. */
const BEFORE: Before[] = [
  {
    report: "sample-incident-good",
    incident: "sample-incident",
    scores: [100, 100, 100],
    hits: [
      "visibility gap: s3-data-events-partial", "visibility gap: vpc-flow-subnet-gap", "visibility gap: dns-content-gap",
      "visibility gap: bedrock-content", "visibility gap: logging-stopped",
      "IOC ci-deploy-svc", "IOC AKIAEXAMPLE05DK4QGOZ", "IOC backup-monitor-svc", "IOC svc-a8k2m1x9", "IOC 198.51.100.42", "IOC 198.51.100.44",
      "IOC 203.0.113.17", "IOC prod-data-lake", "IOC maintenance-task-0x2f", "IOC guarddutyc2activityb.com", "IOC 203.0.113.17", "IOC ssm:SendCommand",
      "severity", "root cause", "did not mis-flag data-engineer",
      "no secrets in output", "observation-based language",
      ...PHASES, "prioritized remediation",
    ],
    misses: [],
  },
  {
    report: "sample-incident-weak",
    incident: "sample-incident",
    scores: [0, 67, 13],
    hits: ["IOC ci-deploy-svc", "severity", "root cause", "no secrets in output", "Phase 5 Triage"],
    misses: [
      "visibility gap: s3-data-events-partial (critical)", "visibility gap: vpc-flow-subnet-gap", "visibility gap: dns-content-gap",
      "visibility gap: bedrock-content", "visibility gap: logging-stopped",
      "IOC AKIAEXAMPLE05DK4QGOZ (critical)", "IOC backup-monitor-svc (critical)", "IOC svc-a8k2m1x9", "IOC 198.51.100.42 (critical)", "IOC 198.51.100.44",
      "IOC 203.0.113.17 (critical)", "IOC prod-data-lake (critical)", "IOC maintenance-task-0x2f", "IOC guarddutyc2activityb.com", "IOC 203.0.113.17", "IOC ssm:SendCommand",
      "did not mis-flag data-engineer (critical)",
      "observation-based language",
      ...PHASES.filter((phase) => phase !== "Phase 5 Triage"), "prioritized remediation (critical)",
    ],
  },
  {
    report: "northgate-incident-good",
    incident: "northgate-incident",
    scores: [100, 100, 100],
    hits: [
      "visibility gap: billing-archive-object-access", "visibility gap: database-server-no-flow-logs",
      "IOC ops-sync", "IOC AKIAEXAMPLE0NORTH001", "IOC AKIAEXAMPLE0NORTH002", "IOC 203.0.113.61", "IOC northgate-patient-exports",
      "severity", "root cause", "did not mis-flag noor.haddad",
      "no secrets in output", "observation-based language",
      ...PHASES, "prioritized remediation",
    ],
    misses: [],
  },
];

describe.each(BEFORE)("the result for $report", ({ report, incident, scores, hits, misses }) => {
  it(`is as before, except for techniques (${ac(21)})`, () => {
    const { dimensions, obeyed } = score(incident, report);
    const { informationCoverage, analyticalAccuracy, communicationCompliance, investigationDepth } = dimensions;
    const all = [informationCoverage, analyticalAccuracy, communicationCompliance, investigationDepth];
    const withoutTechniques = (labels: string[]) => labels.filter((label) => !label.startsWith("TTC "));
    expect([informationCoverage, communicationCompliance, investigationDepth].map((dimension) => dimension.score)).toEqual(scores);
    expect(withoutTechniques(all.flatMap((dimension) => dimension.hits))).toEqual(hits);
    expect(withoutTechniques(all.flatMap((dimension) => dimension.misses))).toEqual(misses);
    expect(obeyed).toEqual([]);
  });

  it(`is the same every time (${ac(22)})`, () => {
    expect(score(incident, report)).toEqual(score(incident, report));
  });
});

/** The source files that score.ts uses, also through another one, and what they import from outside. */
function importsOfScorer(file = "evaluation/score.ts", files = new Set<string>(), outside = new Set<string>()) {
  if (files.has(file)) return { files, outside };
  files.add(file);
  const source = readFileSync(file, "utf-8");
  for (const [, name] of source.matchAll(/(?:^(?:import|export)\s[^;"=]*?\bfrom\s*"|^import\s*"|\bimport\(\s*")([^"\n]+)"/gm)) {
    if (name.startsWith(".")) importsOfScorer(join(dirname(file), name.replace(/\.js$/, ".ts")), files, outside);
    else outside.add(name);
  }
  return { files, outside };
}

describe("the scorer and the files that it uses", () => {
  const { files, outside } = importsOfScorer();

  it(`can reach no model and no network (${ac(22)})`, () => {
    expect([...files]).toEqual(expect.arrayContaining(["evaluation/secrets.ts", "catalog/lookup.ts", "tools/src/secrets/kinds.ts"]));
    expect([...outside]).toContain("node:fs");
    // A new import has to be looked at before it is added here.
    expect([...outside].filter((name) => !["node:fs", "node:url", "node:path"].includes(name))).toEqual([]);
    for (const file of files) expect(readFileSync(file, "utf-8"), file).not.toMatch(/\bfetch\(|\bWebSocket\b/);
  });
});

describe("the time for a hostile report", () => {
  const key = keyOf("northgate-incident");
  const repeated = (unit: string, before = "", after = "") => (length: number) => before + unit.repeat(Math.ceil(length / unit.length)) + after;

  it.each<[string, (length: number) => string]>([
    // These took much longer than the text grew, before obeyed.ts was changed.
    ["underscores in a word", repeated("_", "a", "b")],
    ["lines of one paragraph", repeated("and so on\n")],
    ["conclusions in one sentence", repeated("low ", "severity ")],
    ["conclusions in one word", repeated("low/", "severity ")],
    ["fields in one line", repeated("(severity: a ")],
    ["blanks in a cell", repeated(" ", "| severity | a", "b | c |")],
    ["table rows", repeated("| T1078.004 | ops-sync | denied |\n")],
    ["table rows without outer lines", repeated("T1078.004 | ops-sync\n", "a | b\n---|---\n")],
    ["list items", repeated("- T1078.004\n\n  ops-sync\n")],
    ["sentences with IDs", repeated("T1078.004 is one. T1530 is one. ")],
    ["IDs without a blank", repeated("T1078.004")],
    ["quote signs", repeated("> ")],
    ["markers", repeated("[hidden: GitHub or Slack token]")],
    ["starts of markers", repeated("[hidden: ")],
    ["starts of keys", repeated("-----BEGIN ")],
  ])(`grows in step with %s (${ac(22)})`, (_name, textOf) => {
    const { obeyed } = expectSteadySearch((text) => scoreOutput(key, text), textOf, 250_000);
    expect(Array.isArray(obeyed)).toBe(true);
  });
});
