/**
 * Public Threat Technique Catalog (TTC) types.
 *
 * The catalog maps AWS CloudTrail event names to threat techniques and tactics,
 * with detection and mitigation guidance. Two sources feed it:
 *   - "aws-ttc": Threat Technique Catalog for AWS enrichment (public, TLP:CLEAR only)
 *   - "mitre":   public MITRE ATT&CK skeleton for techniques the TTC does not
 *                publish AWS-specific content for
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
  /** CloudTrail event names in "service:ApiCall" form (may be empty) */
  cloudtrailEvents: string[];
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
      withCloudtrailEvents: number;
    };
  };
  techniques: Technique[];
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
