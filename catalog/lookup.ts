/**
 * Answers questions about techniques: by ID, by recorded event and by tactic.
 *
 * `catalog_lookup` and `npm run catalog:list` both use this, so they always agree. A revoked ID is
 * never returned as current: its replacement is, with `idChanged`. An AWS-only entry is returned as it
 * is in ttc.json, so its `parentId` can be a revoked ID.
 */

import { loadCatalog } from "./load.js";
import type { AttackTechniqueAnswer, CatalogTechnique, TacticAnswer, Technique, TechniqueAnswer } from "./types.js";

const cleanId = (id: string) => id.trim().toUpperCase();

/** An active technique, with the AWS guidance and events when there are any. */
function activeTechnique(id: string, idChanged?: string): AttackTechniqueAnswer {
  const { attack, active, awsByCurrentId } = loadCatalog();
  const { name, tactics, parentId, description, url } = active.get(id)!;
  const aws = awsByCurrentId.get(id);
  return {
    id,
    name,
    ...(idChanged !== undefined && { idChanged }),
    tactics: tactics.map((tacticId) => {
      const tactic = attack.tactics.find((t) => t.id === tacticId)!;
      return { shortName: tactic.shortName, name: tactic.name, id: tactic.id };
    }),
    parentId,
    description,
    mitreUrl: url,
    source: "mitre",
    attackVersion: attack.source.version,
    // Left out without an AWS entry: an empty `detection` could be read as "cannot be detected".
    ...(aws && {
      cloudtrailEvents: aws.cloudtrailEvents,
      awsServices: aws.awsServices,
      detection: aws.detection,
      mitigation: aws.mitigation,
      ttcUrl: aws.ttcUrl,
      // In ttc.json, "mitre" marks the entries whose guidance a person wrote. See README.md.
      guidanceSource: aws.source === "mitre" ? "hand-written" : aws.source,
    }),
  };
}

/** The technique that is current for this ID, or undefined when there is none. */
function currentTechnique(id: string): CatalogTechnique | undefined {
  const { active, revoked, awsOnly } = loadCatalog();
  if (active.has(id)) return activeTechnique(id);
  const replacedBy = revoked.get(id)?.replacedBy;
  if (replacedBy) return activeTechnique(replacedBy, `${id} was revoked in ATT&CK and replaced by ${replacedBy}. Use ${replacedBy}.`);
  return awsOnly.get(id);
}

/** Look up a technique by ID, e.g. "T1562.008". Letter case and blanks around it do not matter. */
export function lookUpTechnique(id: string): TechniqueAnswer {
  const wanted = cleanId(id);
  const technique = currentTechnique(wanted);
  if (technique) return { technique };

  const { attack, active, deprecated } = loadCatalog();
  const old = deprecated.get(wanted);
  if (!old) {
    return { technique: null, note: `This ID is not in ${attack.source.name} ${attack.source.version} or in the AWS entries.` };
  }
  const suggestions = old.suggestions.map((suggested) => ({ id: suggested, name: active.get(suggested)!.name }));
  return {
    technique: null,
    deprecated: { id: old.id, name: old.name, suggestions },
    note:
      `${old.id} is deprecated in ATT&CK and has no official replacement.` +
      (suggestions.length > 0 ? " MITRE suggests the techniques in suggestions where they fit." : ""),
  };
}

/** Look up the techniques that are linked to a recorded event ("service:ApiCall"). */
export function lookUpEvent(event: string): { techniques: CatalogTechnique[] } {
  const linked: Technique[] = loadCatalog().awsByEvent.get(event.trim().toLowerCase()) ?? [];
  return { techniques: linked.flatMap(({ id }) => currentTechnique(id) ?? []) };
}

/** List the techniques of a tactic, e.g. "TA0003", by ID and name. */
export function lookUpTactic(id: string): TacticAnswer {
  const { attack, awsOnly } = loadCatalog();
  const wanted = cleanId(id);
  const tactic = attack.tactics.find((t) => t.id === wanted);
  if (!tactic) return { techniques: [], note: `This tactic ID is not in ${attack.source.name} ${attack.source.version}.` };
  return {
    tactic: { id: tactic.id, name: tactic.name },
    techniques: [
      ...attack.techniques.filter(({ tactics }) => tactics.includes(wanted)).map(({ id, name }) => ({ id, name })),
      ...[...awsOnly.values()].filter(({ tactics }) => tactics.some((t) => t.id === wanted)).map(({ id, name, source }) => ({ id, name, source })),
    ],
    note: "Each entry has only its ID and name. Look up a techniqueId for the rest.",
  };
}
