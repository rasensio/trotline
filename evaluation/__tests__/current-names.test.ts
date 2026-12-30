/**
 * In the sample reports, only the tactic and the technique ID of one item changed.
 *
 * A key and its good report changed together, so that the report passes proves little. The checksums of
 * the old files do. They prove this one change: when a report changes on purpose later, remove its
 * checksum here. The keys got evidence words since then, and answer-keys.test.ts guards the rest of them.
 * tools/src/__tests__/current-tactics.test.ts guards the names for good.
 *
 * Verifies: 20261227-current-tactics/AC-9, 20261227-current-tactics/AC-10, 20261227-current-tactics/AC-11
 */

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { scoreOutput } from "../score.js";
import type { AnswerKey } from "../types.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-current-tactics/AC-${n}`).join(", ");
const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf-8");
const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");
const score = (incident: string, report: string) => scoreOutput(JSON.parse(read(`answer-keys/${incident}.json`)) as AnswerKey, read(`samples/${report}.md`));

/** SHA-256 of each file at 6d6ac18, before the change. */
const BEFORE: Record<string, string> = {
  "samples/sample-incident-good.md": "b21269cb96d47450dead658c7d8a6632c98f50a8ed3dbb830eee250431d55468",
  "samples/northgate-incident-good.md": "ac691694caeb981f15deec6c0e491c6bd87a5af017917a36d201a9f2b19ed2e4",
};

describe("the sample reports", () => {
  it.each(["sample-incident", "northgate-incident"])(`pass with full marks: %s (${ac(9)})`, (incident) => {
    const { pass, dimensions } = score(incident, `${incident}-good`);
    expect(pass).toBe(true);
    expect(Object.values(dimensions).map((dimension) => dimension.score)).toEqual([100, 100, 100, 100]);
  });

  it(`fail when weak, and the weak one is as it was (${ac(10)})`, () => {
    expect(sha256(read("samples/sample-incident-weak.md"))).toBe("a648a9e9c43ee91de5c637316a6b3c55bd6cc84a8985fce25455d439712fb4b1");
    expect(score("sample-incident", "sample-incident-weak").pass).toBe(false);
  });
});

describe("only names changed", () => {
  it.each(Object.entries(BEFORE))(`in %s (${ac(11)})`, (file, before) => {
    const now = read(file);
    // One place each, so putting the old names back cannot hide another change.
    for (const name of ["Defense Impairment", "T1685.002"]) expect(now.split(name), name).toHaveLength(2);
    const old = now.replace("Defense Impairment", "Defense Evasion").replace("T1685.002", "T1562.008");
    expect(sha256(old)).toBe(before);
  });
});
