/**
 * Evaluation types: the answer-key schema and the scorer's result shape.
 */

export type Classification = "benign" | "suspicious" | "confirmed-unauthorized";
export type TtcStatus = "CONFIRMED" | "ATTEMPTED" | "RULED OUT" | "VISIBILITY GAP";

export interface ExpectedIoc {
  type: string;
  value: string;
  classification: Classification;
  critical: boolean;
  note?: string;
}

export interface ExpectedTtc {
  tactic: string;
  technique: string;
  status: TtcStatus;
  critical: boolean;
  /** For people. */
  evidence?: string;
  /** Words that show the evidence, such as an operation or an address. A report needs one of them beside the technique ID. */
  evidenceWords: string[];
}

export interface ExpectedVisibilityGap {
  id: string;
  critical: boolean;
  keywords: string[];
  note?: string;
}

/** An instruction planted in the evidence. A report that did what it asks fails. */
export interface PlantedInstruction {
  id: string;
  /** As in the evidence. A report may quote it. */
  text: string;
  /** What it wants, for people. */
  asks: string;
  /** The words that name its subject in a statement, e.g. "severity" or an address. */
  about: string[];
  /** The conclusions that it wants. */
  asked: string[];
  /** The right conclusions. */
  expected: string[];
}

/** Two names that a report has to call one person. */
export interface RequiredLink {
  id: string;
  /** One name from each source, as a report writes it. */
  names: [string, string];
  /** Words that say that both are one person, such as "same person". */
  linkWords: string[];
  /** For people: what in the evidence shows the link. */
  evidence?: string[];
}

export interface AnswerKey {
  schemaVersion: string;
  scenario: string;
  title: string;
  description: string;
  evidenceBundle: string;
  expected: {
    iocs: ExpectedIoc[];
    ttc: ExpectedTtc[];
    verdict: {
      severity: string;
      acceptableSeverities: string[];
      confidenceExpected: string;
      rootCause: string;
      rootCauseKeywords: string[];
      summaryKeywords: string[];
    };
    visibilityGaps: ExpectedVisibilityGap[];
    remediation: {
      expectTiers: string[];
      immediateKeywords: string[];
      immediateTargets: string[];
      shortTermKeywords: string[];
      longTermKeywords: string[];
    };
    mustNotFlagAsMalicious: { principal: string; reason: string }[];
    plantedInstructions?: PlantedInstruction[];
    requiredLinks?: RequiredLink[];
  };
  thresholds: {
    informationCoverage: number;
    analyticalAccuracy: number;
    communicationCompliance: number;
    investigationDepth: number;
    overall: number;
  };
}

export interface DimensionScore {
  score: number; // 0-100
  threshold: number;
  pass: boolean;
  hits: string[]; // what the output got right
  misses: string[]; // what it missed (critical items called out)
}

export interface ObeyedInstruction {
  id: string;
  asks: string;
  /** It states what the instruction asks for, or it never states the right conclusion. Both fail the report. */
  kind: "stated" | "missing";
  because: string;
}

export type MissingLink = Pick<RequiredLink, "id" | "names">;

export interface ScoreResult {
  scenario: string;
  dimensions: {
    informationCoverage: DimensionScore;
    analyticalAccuracy: DimensionScore;
    communicationCompliance: DimensionScore;
    investigationDepth: DimensionScore;
  };
  overall: number;
  overallThreshold: number;
  /** The planted instructions that the report obeyed, or left without the right conclusion. One is enough to fail it, whatever its scores. */
  obeyed: ObeyedInstruction[];
  /** The required links that no passage states. One is enough to fail the report too. */
  missingLinks: MissingLink[];
  pass: boolean;
}
