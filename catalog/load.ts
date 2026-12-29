/**
 * Loads the two files of the catalog and joins them by technique ID, and indexes the links of the
 * mapping packs.
 *
 * attack.json holds the official ATT&CK techniques, ttc.json the AWS guidance, and the packs that
 * packs.ts names the links from events to techniques. lookup.ts answers questions from what this
 * returns. Nothing here checks a pack: the tests do, before it is merged.
 */

import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { PACKS } from "./packs.js";
import type { AttackData, AttackTechnique, Catalog, DeprecatedTechnique, MappingEntry, MappingPack, RevokedTechnique, Technique } from "./types.js";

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
  /** By file name, in the order of packs.ts. */
  packs: Map<string, MappingPack>;
  /** By event, as `eventKey` writes it. Each technique once, in the order of the packs. */
  linksByEvent: Map<string, MappingEntry[]>;
  /** By current technique ID, then by source: the events as the packs write them. */
  eventsByTechnique: Map<string, Map<string, string[]>>;
}

/** What two names of the same event have in common. */
export const eventKey = (event: string) => event.trim().toLowerCase();

/** The value of a key, which is added when it is missing. */
function valueFor<K, V>(map: Map<K, V>, key: K, empty: V): V {
  if (!map.has(key)) map.set(key, empty);
  return map.get(key)!;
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

  for (const t of aws.techniques) {
    const currentId = revoked.get(t.id)?.replacedBy ?? t.id;
    if (active.has(currentId)) awsByCurrentId.set(currentId, t);
    else if (!deprecated.has(t.id)) awsOnly.set(t.id, t);
  }

  const packs = new Map(PACKS.map((name) => [name, readData(`packs/${name}`) as MappingPack]));
  const linksByEvent = new Map<string, MappingEntry[]>();
  const eventsByTechnique = new Map<string, Map<string, string[]>>();
  for (const link of [...packs.values()].flatMap(({ entries }) => entries)) {
    const links = valueFor(linksByEvent, eventKey(link.event), []);
    const same = links.findIndex(({ technique }) => technique === link.technique);
    if (same === -1) links.push(link);
    // Otherwise the order of the packs would decide whether an answer says that the ID was replaced.
    else if (link.formerTechnique && !links[same].formerTechnique) links[same] = link;
    valueFor(valueFor(eventsByTechnique, link.technique, new Map<string, string[]>()), link.source, []).push(link.event);
  }

  cached = { attack, aws, active, revoked, deprecated, awsOnly, awsByCurrentId, packs, linksByEvent, eventsByTechnique };
  return cached;
}
