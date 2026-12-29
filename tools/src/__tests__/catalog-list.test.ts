/**
 * `npm run catalog:list` prints what `catalog_lookup` answers.
 *
 * Verifies: 20261227-attack-catalog/AC-18
 */

import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { list } from "../../../catalog/list.js";
import type { AttackTechniqueAnswer, CatalogTechnique, TechniqueAnswer } from "../../../catalog/types.js";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { withServer } from "./ask.js";

const SAMPLE = fileURLToPath(new URL("../../../evidence/sample-incident", import.meta.url));

function printed(...args: string[]): string {
  const lines: string[] = [];
  list(args, (line) => lines.push(line));
  return lines.join("\n");
}
const lookUp = async <T>(args: Record<string, string>): Promise<T> =>
  JSON.parse(await withServer(new LocalBundleBackend(SAMPLE), (ask) => ask("catalog_lookup", args))) as T;

function expectTechnique(text: string, technique: CatalogTechnique): void {
  const { idChanged } = technique as AttackTechniqueAnswer;
  const { id, name, tactics, cloudtrailEvents, ttcUrl, mitreUrl } = technique;
  expect(text).toContain(`${id}  ${name}  [`);
  expect(text).toContain(`tactics: ${tactics.map((t) => t.name).join(", ")}`);
  if (cloudtrailEvents?.length) expect(text).toContain(cloudtrailEvents.join(", "));
  expect(text).toContain(ttcUrl ?? mitreUrl);
  if (idChanged) expect(text).toContain(idChanged);
  else expect(text).not.toContain("was revoked");
}

describe("npm run catalog:list (20261227-attack-catalog/AC-18)", () => {
  it.each(["T1014", "T1098.001", "T1562.008", "t1150", "T1496.A007"])("prints the same technique for %s", async (id) => {
    const text = printed("--id", id);
    const { technique } = await lookUp<TechniqueAnswer>({ techniqueId: id });
    expectTechnique(text, technique!);
    for (const part of [technique!.description, technique!.detection, technique!.mitigation]) if (part) expect(text).toContain(part);
  });

  it.each(["T1108", "T1062", "T0000"])("says the same about %s, which has no current technique", async (id) => {
    const text = printed("--id", id);
    const { note, deprecated } = await lookUp<TechniqueAnswer>({ techniqueId: id });
    expect(text).toContain(note);
    const suggestions = deprecated?.suggestions ?? [];
    expect(text.match(/suggested:/g) ?? []).toHaveLength(suggestions.length);
    for (const suggestion of suggestions) expect(text).toContain(`${suggestion.id}  ${suggestion.name}`);
  });

  it.each(["cloudtrail:StopLogging", "iam:CreateAccessKey", "example:Nothing"])("prints the same techniques for the event %s", async (event) => {
    const text = printed("--event", event);
    const { techniques } = await lookUp<{ techniques: CatalogTechnique[] }>({ event });
    expect(text).toContain(`Techniques for event "${event}": ${techniques.length}`);
    for (const technique of techniques) expect(text).toContain(`${technique.id}  ${technique.name}`);
    if (techniques.length === 1) expectTechnique(text, techniques[0]);
  });

  it("prints a summary and all tactics, and only techniques with events when asked", () => {
    const all = printed();
    for (const part of [
      "MITRE ATT&CK Enterprise 20.2", "706 active, 149 revoked, 12 deprecated", "catalog/ATTACK-LICENSE.txt", "© 2026 The MITRE Corporation",
      "== Stealth (TA0005, ", "== Defense Impairment (TA0112, ", "T1014  Rootkit",
    ]) {
      expect(all).toContain(part);
    }
    const withEvents = printed("--events");
    expect(withEvents).not.toContain("T1014  Rootkit");
    expect(withEvents).toContain("T1685.002  Disable or Modify Cloud Log");
  });

  it.each(["--id", "--event"])("asks for a value after %s", (option) => {
    expect(() => printed(option)).toThrow(`${option} needs a value.`);
  });
});
