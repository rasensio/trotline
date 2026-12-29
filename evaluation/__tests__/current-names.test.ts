/**
 * In the answer keys and the sample reports, only the tactic and the technique ID of one item changed.
 *
 * A key and its good report changed together, so that the report passes proves little. The checksums of
 * the old files do. They prove this one change: when a key or a report changes on purpose later, remove
 * its checksum here. tools/src/__tests__/current-tactics.test.ts guards the names for good.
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

/** The end of the evidence in the demo key, and the sentence that was removed after it. */
const DEMO_EVIDENCE = '"StopLogging was denied.';
const REMOVED = " Current ATT&CK uses T1685.002; the bundled catalog still uses this ID.";

/** SHA-256 of each file at 6d6ac18, before the change. */
const BEFORE: Record<string, string> = {
  "answer-keys/sample-incident.json": "7af5a7f1151c6f66063bc0dece64ab530cfbc1fa88da64534e9e5787be15a983",
  "answer-keys/demo-incident.json": "bc0bba75c84ad654c697525d6487b4a41a471f1dcf282f0709101cd577b45e28",
  "answer-keys/northgate-incident.json": "a150d76cf1a7992798b2a4a66d836002e2e8838c89ce04fbd6ea989d7e602fe5",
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
    let old = now.replace("Defense Impairment", "Defense Evasion").replace("T1685.002", "T1562.008");
    if (file === "answer-keys/demo-incident.json") {
      expect(old.split(DEMO_EVIDENCE)).toHaveLength(2);
      old = old.replace(DEMO_EVIDENCE, () => DEMO_EVIDENCE + REMOVED);
    }
    expect(sha256(old)).toBe(before);
  });
});
