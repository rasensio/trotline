/**
 * The scorer names no vendor, and a new incident of any vendor needs only an answer key.
 *
 * Verifies: 20261227-neutral-scorer/AC-9, 20261227-neutral-scorer/AC-10
 */

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LONG, SHORT, vendorsIn } from "../../tools/src/__tests__/vendor-names.js";
import { scoreOutput } from "../score.js";
import type { AnswerKey } from "../types.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-neutral-scorer/AC-${n}`).join(", ");

/** Vendors and services of the bundles that `vendorsIn` does not know. Found anywhere, also with a blank, hyphen or underscore. */
const MORE = ["Git Hub", "Slack", "Event Bridge", "Secrets Manager", "Systems Manager", "Elastic Container", "SageMaker"];
/** Found as whole words only. */
const MORE_WORDS = ["SSM", "ECR", "EKS", "SQS", "SNS"];
/** A field of every answer key, and part of the printed lines. It ties the scorer to no vendor. */
const FIELD = "TTC";

const namesIn = (text: string) => [
  ...vendorsIn(text).filter((name) => name !== FIELD),
  ...MORE.filter((name) => new RegExp(name.replace(" ", "[\\s_-]*"), "i").test(text)),
  ...MORE_WORDS.filter((name) => new RegExp(`\\b${name}\\b`, "i").test(text)),
];

/** score.ts and the files of evaluation/ that it uses, also through another one. */
function filesOfScorer(file = "score.ts", files = new Set<string>()): Set<string> {
  if (files.has(file)) return files;
  files.add(file);
  for (const [, name] of readFileSync(`evaluation/${file}`, "utf-8").matchAll(/from "\.\/([\w-]+)\.js"/g)) filesOfScorer(`${name}.ts`, files);
  return files;
}

describe("the scorer", () => {
  const files = [...filesOfScorer()].filter((file) => file !== "secrets.ts");

  it(`is read with the files that it uses (${ac(9)})`, () => {
    expect(files).toEqual(expect.arrayContaining(["score.ts", "answer-key.ts", "obeyed.ts", "passages.ts", "techniques.ts", "types.ts"]));
  });

  it.each(files)(`names no vendor in %s (${ac(9)})`, (file) => {
    expect(namesIn(readFileSync(`evaluation/${file}`, "utf-8"))).toEqual([]);
  });

  it.each([...LONG, ...SHORT.filter((name) => name !== FIELD), ...MORE, ...MORE_WORDS])(`would be caught with %s (${ac(9)})`, (name) => {
    expect(namesIn(`// The ${name} form comes first.`)).toContain(name);
    expect(namesIn(`const x = "${name.toLowerCase().replace(" ", "")}";`)).toContain(name);
  });
});

describe("an incident of an invented vendor", () => {
  const key: AnswerKey = {
    schemaVersion: "1.0",
    scenario: "quillbase-incident",
    title: "A stolen session in Quillbase",
    description: "Quillbase is made up.",
    evidenceBundle: "none",
    expected: {
      iocs: [{ type: "principal", value: "mira.voss", classification: "confirmed-unauthorized", critical: true }],
      ttc: [
        { tactic: "Initial Access", technique: "T1078.004", status: "CONFIRMED", critical: true, evidenceWords: ["session.resumed", "192.0.2.44"] },
        { tactic: "Persistence", technique: "T1098", status: "CONFIRMED", critical: true, evidenceWords: ["workspace.member.promoted"] },
        { tactic: "Collection", technique: "T1530", status: "CONFIRMED", critical: true, evidenceWords: ["page.exported"] },
        { tactic: "Persistence", technique: "T1136.003", status: "RULED OUT", critical: true, evidenceWords: ["workspace.member.invited"] },
      ],
      verdict: {
        severity: "High", acceptableSeverities: ["High"], confidenceExpected: "HIGH", rootCause: "A stolen session",
        rootCauseKeywords: ["stolen session"], summaryKeywords: [],
      },
      visibilityGaps: [{ id: "page-views", critical: true, keywords: ["page views"] }],
      remediation: { expectTiers: [], immediateKeywords: ["sign out"], immediateTargets: [], shortTermKeywords: ["shorter sessions"], longTermKeywords: [] },
      mustNotFlagAsMalicious: [],
    },
    thresholds: { informationCoverage: 75, analyticalAccuracy: 75, communicationCompliance: 75, investigationDepth: 75, overall: 80 },
  };

  const FRAME = `# Assessment
The logs show a stolen session of mira.voss.
Severity: High

Case intake, baseline, indicator matrix, scope and triage are done. Page views are not recorded.

## Remediation
- Sign out every session, then set shorter sessions.
`;
  const GOOD = `${FRAME}
| Tactic | Technique | Status | Evidence |
|---|---|---|---|
| Initial Access | T1078.004 | CONFIRMED | session.resumed from 192.0.2.44 |
| Persistence | T1098 | CONFIRMED | workspace.member.promoted |
| Collection | T1530 | CONFIRMED | 14 × page.exported |
| Persistence | T1136.003 | RULED OUT | workspace.member.invited was denied |
`;
  const VAGUE = `${FRAME}
The attacker got Initial Access, then Persistence, and ended with Collection. Other attempts at Persistence failed.
`;
  const changed = (change: (key: AnswerKey) => void) => {
    const copy = structuredClone(key);
    change(copy);
    return scoreOutput(copy, GOOD);
  };

  it(`passes a good report and fails a vague one (${ac(10)})`, () => {
    expect(scoreOutput(key, GOOD)).toMatchObject({ pass: true, overall: 100 });
    const vague = scoreOutput(key, VAGUE);
    expect(vague.pass).toBe(false);
    expect(vague.dimensions.analyticalAccuracy.misses).toEqual([
      "TTC T1078.004 (Initial Access) (critical)", "TTC T1098 (Persistence) (critical)", "TTC T1530 (Collection) (critical)", "TTC ruled-out T1136.003 (Persistence) (critical)",
    ]);
  });

  it(`is scored by the technique, the threshold and the gap of the key (${ac(10)})`, () => {
    expect(changed((copy) => (copy.expected.ttc[2].technique = "T1567")).dimensions.analyticalAccuracy.misses).toEqual(["TTC T1567 (Collection) (critical)"]);
    expect(changed((copy) => (copy.expected.visibilityGaps[0].keywords = ["page edits"]))).toMatchObject({ pass: false, dimensions: { informationCoverage: { score: 0, pass: false } } });
    // A report with one miss passes or fails by the threshold alone.
    const withMiss = (threshold: number) => changed((copy) => {
      copy.expected.ttc[2].technique = "T1567";
      copy.thresholds.analyticalAccuracy = threshold;
    });
    expect(withMiss(80).pass).toBe(true);
    expect(withMiss(90).pass).toBe(false);
  });
});
