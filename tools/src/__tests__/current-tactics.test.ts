/**
 * Every file that names a tactic uses the current ones: the 15 in catalog/attack.json.
 *
 * Files are read from their folders, so a new report format or answer key is checked without a change here.
 *
 * Verifies:
 *   20261227-current-tactics/AC-1, 20261227-current-tactics/AC-2, 20261227-current-tactics/AC-4,
 *   20261227-current-tactics/AC-5, 20261227-current-tactics/AC-6, 20261227-current-tactics/AC-12
 */

import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadCatalog } from "../../../catalog/load.js";
import type { TacticAnswer, TechniqueAnswer } from "../../../catalog/types.js";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { withServer } from "./ask.js";
import { read } from "./imports.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-current-tactics/AC-${n}`).join(", ");
const flat = (file: string) => read(file).replace(/\s+/g, " ");

const { attack, active, revoked, aws, awsOnly } = loadCatalog();
/** The old name in any letter case, also with a hyphen or across a line break. */
const OLD_NAME = /defen[sc]e[\s_-]+evasion/i;

/** Each entry of ttc.json that had the old tactic, with the one that it has now. Written by hand. */
const REPLACED_TACTIC: Record<string, string[]> = {
  TA0005: ["T1070", "T1070.A001", "T1078", "T1078.004", "T1078.A001", "T1078.A002", "T1535"],
  TA0112: [
    "T1484", "T1484.002", "T1562", "T1562.007", "T1562.008", "T1562.A001", "T1578", "T1578.001", "T1578.002", "T1578.003",
    "T1578.005", "T1666", "T1666.A001", "T1666.A002",
  ],
};
/** The tactics of the AWS-only entries among them. Written by hand. */
const AWS_ONLY: Record<string, string[]> = {
  "T1070.A001": ["Stealth"],
  "T1078.A001": ["Stealth", "Persistence", "Privilege Escalation", "Initial Access"],
  "T1078.A002": ["Stealth", "Persistence", "Privilege Escalation", "Initial Access"],
  "T1562.A001": ["Defense Impairment"],
  "T1666.A001": ["Persistence", "Defense Impairment", "Lateral Movement"],
  "T1666.A002": ["Defense Impairment"],
};

const lookUp = async <T>(args: Record<string, string>): Promise<T> =>
  withServer(new LocalBundleBackend(fileURLToPath(new URL("../../../evidence/sample-incident", import.meta.url))), async (ask) => JSON.parse(await ask("catalog_lookup", args)) as T);

describe("the current tactics", () => {
  it(`are 15, with Stealth and Defense Impairment (${ac(1)})`, () => {
    expect(attack.tactics).toHaveLength(15);
    expect(attack.tactics).toContainEqual(expect.objectContaining({ id: "TA0005", name: "Stealth" }));
    expect(attack.tactics).toContainEqual(expect.objectContaining({ id: "TA0112", name: "Defense Impairment" }));
  });
});

describe("the AWS part of the catalog", () => {
  it(`has only current tactics, each with its own ID and short name (${ac(1, 2)})`, () => {
    const current = attack.tactics.map(({ shortName, name, id }) => ({ shortName, name, id }));
    for (const { id, tactics } of aws.techniques) {
      expect(tactics.length, id).toBeGreaterThan(0);
      for (const tactic of tactics) expect(current, id).toContainEqual(tactic);
    }
    expect(JSON.stringify([attack.tactics.map(({ shortName, name }) => [shortName, name]), aws.techniques.map(({ tactics }) => tactics)])).not.toMatch(OLD_NAME);
  });

  it(`gives each replaced tactic as ATT&CK does for the current technique or parent (${ac(4)})`, () => {
    const replaced = Object.entries(REPLACED_TACTIC).flatMap(([tactic, ids]) => ids.map((id) => ({ tactic, id })));
    expect(replaced).toHaveLength(21);
    for (const { tactic, id } of replaced) {
      const entry = aws.techniques.find((technique) => technique.id === id)!;
      const either = (ids: string[]) => ids.filter((one) => one in REPLACED_TACTIC);
      expect(either(entry.tactics.map((one) => one.id)), id).toEqual([tactic]);
      const official = awsOnly.has(id) ? entry.parentId! : id;
      expect(either(active.get(revoked.get(official)?.replacedBy ?? official)!.tactics), id).toEqual([tactic]);
    }
    // No other entry has one of the two.
    const having = aws.techniques.filter(({ tactics }) => tactics.some(({ id }) => id in REPLACED_TACTIC)).map(({ id }) => id);
    expect(having.sort()).toEqual(replaced.map(({ id }) => id).sort());
  });

  it.each(Object.entries(AWS_ONLY))(`gives %s its tactics in an answer (${ac(5)})`, async (techniqueId, names) => {
    const { technique } = await lookUp<TechniqueAnswer>({ techniqueId });
    expect(technique!.id).toBe(techniqueId);
    expect(technique!.tactics.map(({ name }) => name)).toEqual(names);
  });

  it.each([["TA0005", "Stealth"], ["TA0112", "Defense Impairment"]])(`lists the right AWS-only techniques under %s, %s (${ac(6)})`, async (tacticId, name) => {
    const answer = await lookUp<TacticAnswer>({ tacticId });
    expect(answer.tactic).toEqual({ id: tacticId, name });
    const listed = answer.techniques.map(({ id }) => id).filter((id) => id in AWS_ONLY);
    expect(listed.sort()).toEqual(Object.keys(AWS_ONLY).filter((id) => AWS_ONLY[id].includes(name)).sort());
  });
});

describe("the documents", () => {
  it(`say that the tactics of the AWS part were updated (${ac(12)})`, () => {
    expect(flat("catalog/README.md")).toContain("The tactics in `ttc.json` were updated to the names of ATT&CK 20.2: Stealth or Defense Impairment replaced Defense Evasion.");
    expect(flat("docs/ARCHITECTURE.md")).toContain("they are returned as they are in `ttc.json`, so the parent ID of one can be out of date.");
  });
});
