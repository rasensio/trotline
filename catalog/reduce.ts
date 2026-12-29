/**
 * Reduces the official ATT&CK data (a STIX bundle) to what the tools use.
 *
 * Only `npm run catalog:update` uses this. The server never loads it.
 */

import type { AttackData, AttackSource, AttackTactic, AttackTechnique } from "./types.js";

/** The fields of a STIX object that are read here. None is certain to be there. */
interface StixObject {
  type?: string;
  id?: string;
  name?: string;
  description?: string;
  revoked?: boolean;
  external_references?: { source_name?: string; external_id?: string; url?: string }[];
  kill_chain_phases?: { kill_chain_name?: string; phase_name?: string }[];
  relationship_type?: string;
  source_ref?: string;
  target_ref?: string;
  x_mitre_deprecated?: boolean;
  x_mitre_shortname?: string;
  x_mitre_version?: string;
}

interface Found {
  id: string;
  name: string;
  url?: string;
  object: StixObject;
}

const TECHNIQUE_ID = /^T\d{4}(?:\.\d{3})?$/;
const TACTIC_ID = /^TA\d{4}$/;
const PAGE = "https://attack.mitre.org/";
const LINK = /\[([^\]]*)\]\(([^)\s]*)\)/g;

/** Compares characters and not letters of a language, so the order is the same on every computer. */
const byId = (a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

const firstParagraph = (text = "") => text.trim().split(/\r?\n/, 1)[0];

/** The first paragraph without citations and markup. Placeholders such as `<PID>` stay. */
export function plainDescription(text: string | undefined): string {
  return firstParagraph(text)
    .replace(/\s*\(Citation:[^)]*\)/g, "")
    .replace(LINK, "$1")
    .replace(/<\/?(?:code|b)>|<br\s*\/?>/gi, "")
    .replace(/`|\*\*/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

/** The ID, name and official page of a technique or tactic. */
function identify(object: StixObject, form: RegExp): Found {
  const reference = object.external_references?.find(({ source_name }) => source_name === "mitre-attack");
  const id = reference?.external_id;
  if (!id || !form.test(id)) throw new Error(`${object.id} has no ATT&CK ID of the expected form`);
  if (!object.name) throw new Error(`${id} has no name`);
  return { id, name: object.name, url: reference.url, object };
}

/** By the internal ID of the source, which its links use. */
function identifyAll(objects: StixObject[], type: string, form: RegExp): Map<string, Found> {
  const found = new Map<string, Found>();
  const ids = new Set<string>();
  for (const object of objects.filter((o) => o.type === type)) {
    const one = identify(object, form);
    if (ids.has(one.id)) throw new Error(`${one.id} is there more than once`);
    ids.add(one.id);
    found.set(object.id!, one);
  }
  return found;
}

/** Pure: the same bundle always gives the same result. Throws an error that names the first problem. */
export function reduce(bundle: unknown, source: AttackSource): AttackData {
  const objects = (bundle as { objects?: StixObject[] } | null)?.objects;
  if (!Array.isArray(objects)) throw new Error("it has no list of objects");
  const version = objects.find(({ type }) => type === "x-mitre-collection")?.x_mitre_version;
  if (version !== source.version) throw new Error(`it is version ${version ?? "unknown"}, not ${source.version}`);

  const tactics: AttackTactic[] = [...identifyAll(objects, "x-mitre-tactic", TACTIC_ID).values()].map(({ id, name, object }) => {
    if (!object.x_mitre_shortname) throw new Error(`${id} has no short name`);
    return { id, name, shortName: object.x_mitre_shortname };
  });
  const tacticIds = new Map(tactics.map(({ id, shortName }) => [shortName, id]));

  const all = identifyAll(objects, "attack-pattern", TECHNIQUE_ID);
  const isActive = ({ object }: Found) => !object.revoked && !object.x_mitre_deprecated;
  const targetsOf = (kind: string, { object }: Found) =>
    objects.filter((o) => o.type === "relationship" && o.relationship_type === kind && o.source_ref === object.id).map((o) => all.get(o.target_ref!));

  function parentOf(one: Found): string | null {
    if (!one.id.includes(".")) return null;
    const [parent, ...others] = targetsOf("subtechnique-of", one);
    if (!parent || others.length || !isActive(parent)) throw new Error(`${one.id} does not have one active parent`);
    return parent.id;
  }

  function active(one: Found): AttackTechnique {
    const phases = (one.object.kill_chain_phases ?? []).filter(({ kill_chain_name }) => kill_chain_name === "mitre-attack");
    if (phases.length === 0) throw new Error(`${one.id} has no tactic`);
    const ids = phases.map(({ phase_name }) => {
      const id = tacticIds.get(phase_name!);
      if (!id) throw new Error(`${one.id} has the tactic ${phase_name}, which is not in the data`);
      return id;
    });
    if (!one.url?.startsWith(PAGE)) throw new Error(`${one.id} has no official page`);
    const description = plainDescription(one.object.description);
    if (!description) throw new Error(`${one.id} has no description`);
    return { id: one.id, name: one.name, tactics: ids.sort(), parentId: parentOf(one), url: one.url, description };
  }

  /** Follows the replacements to the technique that is active today. */
  function replacementOf(one: Found): string {
    const seen = new Set<Found>();
    let current = one;
    while (current.object.revoked) {
      if (seen.has(current)) throw new Error(`the replacements of ${one.id} form a loop`);
      seen.add(current);
      const [next, ...others] = targetsOf("revoked-by", current);
      if (!next || others.length) throw new Error(`${current.id} is revoked and does not have one replacement`);
      current = next;
    }
    if (!isActive(current)) throw new Error(`${one.id} is replaced by ${current.id}, which is not active`);
    return current.id;
  }

  const byTechniqueId = new Map([...all.values()].map((one) => [one.id, one]));

  function suggestionsOf(one: Found): string[] {
    const links = [...firstParagraph(one.object.description).matchAll(LINK)].map(([, , url]) => url);
    const ids = links.filter((url) => url.startsWith(`${PAGE}techniques/`)).map((url) => {
      const id = url.slice(`${PAGE}techniques/`.length).replace(/\/$/, "").replace("/", ".");
      const suggested = byTechniqueId.get(id);
      if (!suggested) throw new Error(`${one.id} suggests ${id}, which is not in the data`);
      return replacementOf(suggested);
    });
    return [...new Set(ids)].sort();
  }

  const techniques = [...all.values()].sort(byId);
  return {
    source: { name: source.name, version: source.version, url: source.url, sha256: source.sha256 },
    copyright: source.copyright,
    licenseFile: source.licenseFile,
    tactics: tactics.sort(byId),
    techniques: techniques.filter(isActive).map(active),
    // `revoked` comes first, so a technique that is both has its replacement.
    revoked: techniques.filter(({ object }) => object.revoked).map((one) => ({ id: one.id, name: one.name, replacedBy: replacementOf(one) })),
    deprecated: techniques
      .filter(({ object }) => !object.revoked && object.x_mitre_deprecated)
      .map((one) => ({ id: one.id, name: one.name, suggestions: suggestionsOf(one) })),
  };
}
