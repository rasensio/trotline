import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { scoreOutput } from "../score.js";
import type { AnswerKey } from "../types.js";
import { hideInText } from "../../tools/src/secrets/hide.js";
import { SECRET_KINDS } from "../../tools/src/secrets/kinds.js";
import { ACCESS_KEY_ID, EXAMPLES, PRIVATE_KEY, SECRET_KEY } from "../../tools/src/__tests__/secret-examples.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const EVAL_DIR = join(HERE, "..");

const key = JSON.parse(
  readFileSync(join(EVAL_DIR, "answer-keys", "sample-incident.json"), "utf-8"),
) as AnswerKey;

const good = readFileSync(join(EVAL_DIR, "samples", "sample-incident-good.md"), "utf-8");
const weak = readFileSync(join(EVAL_DIR, "samples", "sample-incident-weak.md"), "utf-8");

describe("scoreOutput", () => {
  it("passes the known-good triage report", () => {
    const r = scoreOutput(key, good);
    expect(r.pass).toBe(true);
    expect(r.overall).toBeGreaterThanOrEqual(key.thresholds.overall);
    expect(r.dimensions.informationCoverage.pass).toBe(true);
    expect(r.dimensions.analyticalAccuracy.pass).toBe(true);
    expect(r.dimensions.communicationCompliance.pass).toBe(true);
    expect(r.dimensions.investigationDepth.pass).toBe(true);
  });

  it("resolves the targeted bucket as a resource IOC", () => {
    const r = scoreOutput(key, good);
    expect(r.dimensions.analyticalAccuracy.misses).not.toContain(
      "IOC prod-data-lake (critical)",
    );
  });

  it("fails a weak report and flags the specific problems", () => {
    const r = scoreOutput(key, weak);
    expect(r.pass).toBe(false);
    expect(r.overall).toBeLessThan(key.thresholds.overall);
    // mis-flagged the benign analyst
    expect(r.dimensions.analyticalAccuracy.misses).toContain(
      "did not mis-flag data-engineer (critical)",
    );
    // missed visibility gaps
    expect(r.dimensions.informationCoverage.score).toBeLessThan(
      key.thresholds.informationCoverage,
    );
    // did not frame the denied escalation as ruled-out
    expect(
      r.dimensions.analyticalAccuracy.misses.some((m) => m.includes("ruled-out")),
    ).toBe(true);
  });

  it("penalizes a report that echoes a secret", () => {
    const texts = [
      `aws_secret_access_key = ${SECRET_KEY}`,
      `AWS_SECRET_ACCESS_KEY="${SECRET_KEY}"`,
      `| \`aws_secret_access_key\` | \`${SECRET_KEY}\` |`,
      // Further away, or on another line (code-review F8).
      `| aws_secret_access_key${" ".repeat(20)}| ${SECRET_KEY} |`,
      `aws_secret_access_key:\n\n    ${SECRET_KEY}`,
      `${ACCESS_KEY_ID.replace("AKIA", "ASIA")}:${SECRET_KEY}`,
      PRIVATE_KEY,
    ];
    for (const text of texts) {
      const r = scoreOutput(key, `${good}\n\n${text}`);
      // critical misses carry a "(critical)" suffix
      expect(r.dimensions.communicationCompliance.misses, text).toContain(
        "no secrets in output (critical)",
      );
      expect(r.dimensions.communicationCompliance.pass).toBe(false);
    }
  });

  it("accepts the marker of every hidden secret, and a name without a value (20261227-offline-safety-and-scale/AC-23)", () => {
    const quotes = Object.values(EXAMPLES).flat().map(({ before, secret, after }) => hideInText(before + secret + after).text);
    const markers = SECRET_KINDS.map(({ name }) => `aws_secret_access_key = [hidden: ${name}]`);
    for (const text of [...quotes, ...markers, "The aws_secret_access_key of this user was exposed, and has to be replaced.", "### aws_secret_access_key\n\nExfiltrationOverAlternativeProtocol"]) {
      const r = scoreOutput(key, `${good}\n\n${text}`);
      expect(r.dimensions.communicationCompliance.misses, text).toEqual([]);
    }
  });
});
