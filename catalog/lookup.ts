/**
 * Answers questions about techniques: by ID, by recorded event and by tactic.
 *
 * `catalog_lookup` and `npm run catalog:list` both use this, so they always agree. A revoked ID is
 * never returned as current: its replacement is, with `idChanged`. An AWS-only entry is returned as it
 * is in ttc.json, with its events from the mapping packs and a label that it is not official, so its
 * `parentId` can be a revoked ID.
 */

import { eventKey, loadCatalog } from "./load.js";
import type { AttackTechniqueAnswer, CatalogTechnique, EventAnswer, ExtensionAnswer, OtherEvents, TacticAnswer, Technique, TechniqueAnswer } from "./types.js";

const cleanId = (id: string) => id.trim().toUpperCase();

/** The source whose events have the field `cloudtrailEvents`. Those of every other source are in `otherEvents`. */
const CLOUDTRAIL = "cloudTrail";

/** The events that the packs link to a technique. */
function eventsOf(id: string): { cloudtrailEvents: string[]; otherEvents?: OtherEvents[] } {
  const bySource = loadCatalog().eventsByTechnique.get(id) ?? new Map<string, string[]>();
  const others = [...bySource].filter(([source]) => source !== CLOUDTRAIL).map(([source, events]) => ({ source, events }));
  return { cloudtrailEvents: bySource.get(CLOUDTRAIL) ?? [], ...(others.length > 0 && { otherEvents: others }) };
}

/** The label of the techniques that are not in ATT&CK, although their IDs look official. */
const EXTENSION = "Extension to ATT&CK, not an official ATT&CK technique. Do not cite this ID as MITRE's.";

const NO_MAPPING =
  "No mapping pack links this event to a technique. This does not mean that the event is harmless: judge it by the evidence.";

const changedId = (from: string, to: string) => `${from} was revoked in ATT&CK and replaced by ${to}. Use ${to}.`;

/** An active technique, with the AWS guidance and events when there are any. */
function activeTechnique(id: string, idChanged?: string): AttackTechniqueAnswer {
  const { attack, active, awsByCurrentId } = loadCatalog();
  const { name, tactics, parentId, description, url } = active.get(id)!;
  const aws = awsByCurrentId.get(id);
  const { cloudtrailEvents, otherEvents } = eventsOf(id);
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
    ...((aws || cloudtrailEvents.length > 0) && { cloudtrailEvents }),
    ...(otherEvents && { otherEvents }),
    // Left out without an AWS entry: an empty `detection` could be read as "cannot be detected".
    ...(aws && {
      awsServices: aws.awsServices,
      detection: aws.detection,
      mitigation: aws.mitigation,
      ttcUrl: aws.ttcUrl,
      // In ttc.json, "mitre" marks the entries whose guidance a person wrote. See README.md.
      guidanceSource: aws.source === "mitre" ? "hand-written" : aws.source,
    }),
  };
}

/** An AWS-only technique with its label, and with its events where they were before they moved to the packs. */
function extensionTechnique({ id, name, tactics, parentId, ...rest }: Technique): ExtensionAnswer {
  return { id, name, extension: EXTENSION, tactics, parentId, ...eventsOf(id), ...rest };
}

/** The ID that replaces this one when it is revoked, else the same ID. Letter case and blanks around it do not matter. */
export function currentId(id: string): string {
  const wanted = cleanId(id);
  return loadCatalog().revoked.get(wanted)?.replacedBy ?? wanted;
}

/** The technique that is current for this ID, or undefined when there is none. */
function currentTechnique(id: string): CatalogTechnique | undefined {
  const { active, revoked, awsOnly } = loadCatalog();
  if (active.has(id)) return activeTechnique(id);
  const replacedBy = revoked.get(id)?.replacedBy;
  if (replacedBy) return activeTechnique(replacedBy, changedId(id, replacedBy));
  const extension = awsOnly.get(id);
  return extension && extensionTechnique(extension);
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

/**
 * Look up the techniques that are linked to a recorded event: "iam:CreateUser" for CloudTrail, and
 * "user.session.start" or "Okta:user.session.start" for Okta.
 */
export function lookUpEvent(event: string): EventAnswer {
  const { active, linksByEvent } = loadCatalog();
  const links = linksByEvent.get(eventKey(event)) ?? [];
  const techniques = links.flatMap(({ technique, formerTechnique }) => {
    if (formerTechnique && active.has(technique)) return activeTechnique(technique, changedId(formerTechnique, technique));
    return currentTechnique(technique) ?? [];
  });
  return { techniques, ...(techniques.length === 0 && { noMapping: NO_MAPPING }) };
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
      ...[...awsOnly.values()].filter(({ tactics }) => tactics.some((t) => t.id === wanted)).map(({ id, name, source }) => ({ id, name, extension: EXTENSION, source })),
    ],
    note: "Each entry has only its ID and name. Look up a techniqueId for the rest.",
  };
}
