/**
 * Types of the catalog: of its two files, of the mapping packs and of the answers.
 *
 *   - ttc.json:    AWS detection and mitigation guidance for techniques.
 *                  `Technique` and `Catalog`. Two sources feed it:
 *       "aws-ttc": Threat Technique Catalog for AWS (public, TLP:CLEAR only)
 *       "mitre":   techniques the TTC does not publish AWS-specific content for. A person
 *                  wrote their guidance
 *   - attack.json: the official MITRE ATT&CK techniques. `AttackData`
 *   - packs/:      the links from events to techniques, one file per source. `MappingPack`
 */

export type CatalogSource = "aws-ttc" | "mitre";

export interface TechniqueTactic {
  /** Tactic short name, e.g. "persistence" */
  shortName: string;
  /** Tactic display name, e.g. "Persistence" */
  name: string;
  /** MITRE tactic id, e.g. "TA0003" */
  id: string;
}

export interface Technique {
  /** Technique id, e.g. "T1098.001" or AWS sub-technique "T1496.A007" */
  id: string;
  /** Technique display name */
  name: string;
  /** One or more tactics this technique belongs to */
  tactics: TechniqueTactic[];
  /** Parent technique id when this is a sub-technique, else null */
  parentId: string | null;
  /** AWS services referenced (may be empty) */
  awsServices: string[];
  /** Plain-text detection guidance (HTML stripped), may be empty */
  detection: string;
  /** Plain-text mitigation guidance (HTML stripped), may be empty */
  mitigation: string;
  /** Short plain-text description (HTML stripped), may be empty */
  description: string;
  /** Public MITRE ATT&CK URL when available */
  mitreUrl: string | null;
  /** Public TTC page URL when available (aws-ttc source only) */
  ttcUrl: string | null;
  /** Where this entry's content came from */
  source: CatalogSource;
}

export interface Catalog {
  metadata: {
    generatedAt: string;
    /** How the aws-ttc entries were derived */
    provenance: string;
    license: string;
    attribution: string;
    counts: {
      total: number;
      awsTtc: number;
      mitre: number;
      /** Of the snapshot. The events themselves are in packs/aws.json now. */
      withCloudtrailEvents: number;
    };
  };
  techniques: Technique[];
}

/** One link from an event to a technique, in a pack in catalog/packs/. README.md describes the format. */
export interface MappingEntry {
  /** The log that records the event, e.g. "cloudTrail". */
  source: string;
  /**
   * The whole name of the event. Letter case and blanks around it do not matter. For Okta it is the
   * event type alone, and a lookup also finds it with "Okta:" before it.
   */
  event: string;
  /** An active ATT&CK technique, or one of the 32 extensions. */
  technique: string;
  /** What the event does that fits the technique. */
  reason: string;
  /** Where the link comes from. */
  reference: string;
  /** Only when the reference names an ID that ATT&CK replaced by `technique`. */
  formerTechnique?: string;
  /** `false` until a person reviewed the link. Needed only with `sigmaRules`. */
  reviewed?: boolean;
  /** The Sigma rules that the link was suggested from. */
  sigmaRules?: SigmaSource[];
}

/** A Sigma rule that a link was suggested from. What the rule does not state is "not stated". */
export interface SigmaSource {
  id: string;
  title: string;
  author: string;
  license: string;
  /** The address of the rule, or its ID. */
  reference: string;
  /** What the reviewer has to know about how the rule selects the event. */
  notes?: string[];
}

export interface MappingPack {
  description: string;
  license: string;
  entries: MappingEntry[];
}

/** Which ATT&CK release the catalog is built from, and the notice that has to go with it. */
export interface AttackSource {
  name: string;
  version: string;
  url: string;
  /** Of the file at `url`, in lower case. */
  sha256: string;
  copyright: string;
  /** Relative to the root of this repository. */
  licenseFile: string;
}

export interface AttackTactic {
  /** e.g. "TA0003" */
  id: string;
  name: string;
  /** e.g. "persistence" */
  shortName: string;
}

export interface AttackTechnique {
  id: string;
  name: string;
  /** Tactic IDs */
  tactics: string[];
  parentId: string | null;
  /** The official page */
  url: string;
  /** The first paragraph of the official description, as plain text */
  description: string;
}

export interface RevokedTechnique {
  id: string;
  name: string;
  /** The technique that is active today, also when there were steps between. */
  replacedBy: string;
}

export interface DeprecatedTechnique {
  id: string;
  name: string;
  /** Active techniques that MITRE's text names. None is an official replacement. */
  suggestions: string[];
}

/** catalog/attack.json, written only by `npm run catalog:update`. */
export interface AttackData {
  source: Pick<AttackSource, "name" | "version" | "url" | "sha256">;
  copyright: string;
  licenseFile: string;
  tactics: AttackTactic[];
  techniques: AttackTechnique[];
  revoked: RevokedTechnique[];
  deprecated: DeprecatedTechnique[];
}

/** The linked events of a source other than CloudTrail. */
export interface OtherEvents {
  source: string;
  events: string[];
}

/** An active technique as `catalog_lookup` returns it. The fields from `awsServices` on need an AWS entry. */
export interface AttackTechniqueAnswer {
  id: string;
  name: string;
  /** Says which ID was asked for or linked, when that one was revoked. */
  idChanged?: string;
  tactics: TechniqueTactic[];
  parentId: string | null;
  description: string;
  mitreUrl: string;
  source: "mitre";
  attackVersion: string;
  /** Also there, and empty, for a technique with an AWS entry and no event. */
  cloudtrailEvents?: string[];
  otherEvents?: OtherEvents[];
  awsServices?: string[];
  detection?: string;
  mitigation?: string;
  ttcUrl?: string | null;
  /** Who wrote `detection` and `mitigation`: the TTC, or a person of this project. */
  guidanceSource?: "aws-ttc" | "hand-written";
}

/** An AWS-only technique as it is in ttc.json, with its events and its label. */
export interface ExtensionAnswer extends Technique {
  /** Says that this is not an official ATT&CK technique. No official one has it. */
  extension: string;
  cloudtrailEvents: string[];
  otherEvents?: OtherEvents[];
}

export type CatalogTechnique = AttackTechniqueAnswer | ExtensionAnswer;

export interface EventAnswer {
  techniques: CatalogTechnique[];
  /** Only without a technique: says so, and that the event can still be harmful. */
  noMapping?: string;
}

export interface TechniqueAnswer {
  technique: CatalogTechnique | null;
  deprecated?: { id: string; name: string; suggestions: { id: string; name: string }[] };
  /** Why there is no technique. */
  note?: string;
}

export interface TacticAnswer {
  tactic?: { id: string; name: string };
  techniques: { id: string; name: string; extension?: string; source?: CatalogSource }[];
  note: string;
}
