/**
 * What catalog/attack.json holds, its licence, and that the AWS entries are as they were.
 *
 * Verifies:
 *   20261227-attack-catalog/AC-1, 20261227-attack-catalog/AC-5, 20261227-attack-catalog/AC-6,
 *   20261227-attack-catalog/AC-7, 20261227-attack-catalog/AC-19, 20261227-attack-catalog/AC-20,
 *   20261227-attack-catalog/AC-21, 20261227-attack-catalog/AC-24
 */

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ATTACK_SOURCE } from "../../../catalog/attack-source.js";
import type { AttackData } from "../../../catalog/types.js";
import { read } from "./imports.js";

const ROOT = fileURLToPath(new URL("../../..", import.meta.url));
const ac = (...numbers: number[]) => numbers.map((n) => `20261227-attack-catalog/AC-${n}`).join(", ");
const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");

const text = read("catalog/attack.json");
const attack = JSON.parse(text) as AttackData;

describe("the generated catalog", () => {
  it(`holds every technique of ATT&CK Enterprise 20.2 (${ac(5)})`, () => {
    expect(attack.source).toEqual({ name: "MITRE ATT&CK Enterprise", version: "20.2", url: ATTACK_SOURCE.url, sha256: ATTACK_SOURCE.sha256 });
    expect(attack.techniques).toHaveLength(706);
    expect(attack.techniques.filter(({ parentId }) => parentId !== null)).toHaveLength(479);
    expect(attack.revoked).toHaveLength(149);
    expect(attack.deprecated).toHaveLength(12);
    expect(attack.tactics).toHaveLength(15);
    const ids = [...attack.techniques, ...attack.revoked, ...attack.deprecated].map(({ id }) => id);
    expect(new Set(ids).size).toBe(706 + 149 + 12);
  });

  it(`names only active techniques and known tactics (${ac(5)})`, () => {
    const active = new Set(attack.techniques.map(({ id }) => id));
    const tactics = new Set(attack.tactics.map(({ id }) => id));
    const named = [
      ...attack.techniques.flatMap(({ parentId }) => parentId ?? []),
      ...attack.revoked.map(({ replacedBy }) => replacedBy),
      ...attack.deprecated.flatMap(({ suggestions }) => suggestions),
    ];
    expect(named.filter((id) => !active.has(id))).toEqual([]);
    expect(attack.techniques.flatMap((t) => t.tactics).filter((id) => !tactics.has(id))).toEqual([]);
  });

  it(`has only the fields that the tools use, and is small (${ac(6)})`, () => {
    for (const technique of attack.techniques) {
      expect(Object.keys(technique), technique.id).toEqual(["id", "name", "tactics", "parentId", "url", "description"]);
      expect(technique.tactics.length, technique.id).toBeGreaterThan(0);
      expect(technique.url, technique.id).toBe(`https://attack.mitre.org/techniques/${technique.id.replace(".", "/")}`);
    }
    expect(Buffer.byteLength(text)).toBeLessThan(1_000_000);
  });

  it(`has short descriptions without markup or citations (${ac(6)})`, () => {
    const marked = attack.techniques.filter(({ description }) => /\(Citation|\]\(|<\/?(?:code|b|br)\b|`|\*\*|&(?:lt|gt|amp);|\n/.test(description));
    expect(marked.map(({ id }) => id)).toEqual([]);
    const lengths = attack.techniques.map(({ description }) => description.length);
    expect(Math.min(...lengths)).toBeGreaterThan(20);
    expect(Math.max(...lengths)).toBeLessThan(1_100);
  });

  it(`is there without the source file (${ac(7)})`, () => {
    const { stdout } = spawnSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { cwd: ROOT, encoding: "utf8" });
    const files = stdout.split("\n");
    expect(files).toContain("catalog/attack.json");
    expect(files.filter((file) => /enterprise-attack/.test(file))).toEqual([]);
  });
});

describe("the licence of MITRE", () => {
  it(`is in the catalog word for word, and the data names it (${ac(19)})`, () => {
    const licence = read("catalog/ATTACK-LICENSE.txt");
    // LICENSE.txt of mitre-attack/attack-stix-data at the tag v20.2.
    expect(sha256(licence)).toBe("738144f7fb054722a4ef9d3367c51710341dc12fc574c6ac3a41daaaecd8bf5e");
    expect(attack.licenseFile).toBe("catalog/ATTACK-LICENSE.txt");
    expect(attack.copyright).toBe(ATTACK_SOURCE.copyright);
    expect(licence).toContain(attack.copyright);
  });

  it(`is attributed in NOTICE, with each file that holds MITRE's material (${ac(20)})`, () => {
    const mitre = read("NOTICE").split(/^MITRE ATT&CK\(R\)$/m)[1].split(/^Open Cybersecurity Schema Framework \(OCSF\)$/m)[0];
    for (const part of ["catalog/attack.json", "catalog/ttc.json", "catalog/ATTACK-LICENSE.txt", "ATT&CK Enterprise 20.2", "was changed from the original", "© 2026 The MITRE Corporation."]) {
      expect(mitre).toContain(part);
    }
  });
});

describe("the documents", () => {
  const flat = (file: string) => read(file).replace(/\s+/g, " ");

  it(`name the command, and which licence covers what (${ac(1, 20)})`, () => {
    const readme = flat("catalog/README.md");
    for (const part of [
      "npm run catalog:update",
      "ATT&CK Enterprise 20.2",
      "The version, the address and the checksum are in [`attack-source.ts`]",
      "**Code and AWS entries:** MIT-0",
      "**MITRE's material:** MITRE's own licence, not MIT-0.",
      "(./ATTACK-LICENSE.txt)",
    ]) {
      expect(readme).toContain(part);
    }
    expect(readme).not.toContain("This catalog is distributed under **MIT-0**");
  });

  it.each(["catalog/README.md", "README.md", "docs/ARCHITECTURE.md", "workflow/README.md"])(`say in %s where the techniques and the AWS links are (${ac(21)})`, (file) => {
    expect(flat(file)).toMatch(/ATT&CK (?:Enterprise )?20\.2/);
    expect(flat(file)).toMatch(/ttc\.json/);
  });

  it("draw the catalog with its present size in docs/product/architecture.html", () => {
    const page = read("docs/product/architecture.html");
    expect(page).toContain("706 ATT&amp;CK + 32 AWS");
    expect(page).not.toContain("85 techniques");
  });
});

describe("the AWS entries", () => {
  it(`are byte for byte as they were (${ac(24)})`, () => {
    expect(sha256(read("catalog/ttc.json"))).toBe("1a96446a35fb5853c0f80435f1a1a3b613f9e4a2d1c3f74e4f952e31b80df99e");
  });
});
