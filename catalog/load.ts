/**
 * Loads the two files of the catalog and joins them by technique ID.
 *
 * attack.json holds the official ATT&CK techniques, and ttc.json the AWS events and guidance.
 * lookup.ts answers questions from what this returns.
 */

import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { AttackData, AttackTechnique, Catalog, DeprecatedTechnique, RevokedTechnique, Technique } from "./types.js";

const HERE = dirname(fileURLToPath(import.meta.url));

function readData(name: string): unknown {
  // Compiled location is dist/catalog/; the data files live in the repo catalog/.
  const candidates = [
    join(HERE, name),
    join(HERE, "..", "..", "catalog", name),
    join(process.cwd(), "catalog", name),
  ];
  for (const c of candidates) if (existsSync(c)) return JSON.parse(readFileSync(c, "utf-8"));
  throw new Error(`catalog/${name} not found. It ships with the repository; restore it from a fresh clone.`);
}

export interface LoadedCatalog {
  attack: AttackData;
  /** ttc.json as it is. */
  aws: Catalog;
  active: Map<string, AttackTechnique>;
  revoked: Map<string, RevokedTechnique>;
  deprecated: Map<string, DeprecatedTechnique>;
  /** AWS entries whose ID was never in ATT&CK. */
  awsOnly: Map<string, Technique>;
  /** The other AWS entries, by the ID that is active today: T1685.002 -> the entry T1562.008. */
  awsByCurrentId: Map<string, Technique>;
  /** By event in lower case, in the order of ttc.json. */
  awsByEvent: Map<string, Technique[]>;
}

const byId = <T extends { id: string }>(items: T[]) => new Map(items.map((item) => [item.id, item]));

let cached: LoadedCatalog | null = null;

export function loadCatalog(): LoadedCatalog {
  if (cached) return cached;
  const attack = readData("attack.json") as AttackData;
  const aws = readData("ttc.json") as Catalog;

  const active = byId(attack.techniques);
  const revoked = byId(attack.revoked);
  const deprecated = byId(attack.deprecated);
  const awsOnly = new Map<string, Technique>();
  const awsByCurrentId = new Map<string, Technique>();
  const awsByEvent = new Map<string, Technique[]>();

  for (const t of aws.techniques) {
    const currentId = revoked.get(t.id)?.replacedBy ?? t.id;
    if (active.has(currentId)) awsByCurrentId.set(currentId, t);
    else if (!deprecated.has(t.id)) awsOnly.set(t.id, t);
    for (const ev of t.cloudtrailEvents) {
      const key = ev.toLowerCase();
      (awsByEvent.get(key) ?? awsByEvent.set(key, []).get(key)!).push(t);
    }
  }

  cached = { attack, aws, active, revoked, deprecated, awsOnly, awsByCurrentId, awsByEvent };
  return cached;
}
