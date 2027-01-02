/**
 * The one place where the code of a source is registered. To add one, add its name to `SCOPED_SOURCES`
 * in types.ts and its entry here. No tool has to change. docs/adding-a-source.md has every step,
 * also for what a source needs before and after this.
 */

import { KINDS, type Kind } from "../event-classes.js";
import type { EvidenceSource } from "../types.js";
import { CLOUDTRAIL, FLOW_LOGS, GUARDDUTY, RESOLVER_DNS, S3_ACCESS } from "./aws-records.js";
import { OCSF } from "./ocsf-shape.js";
import { OKTA } from "./okta-shape.js";
import { loadLines, loadList, type SourceFormat } from "./records.js";

export interface SourceEntry {
  /** The names of its files in a bundle that has no manifest. Empty for a source that only a manifest can name. */
  fixedFiles: string[];
  load: typeof loadLines | typeof loadList;
  format: SourceFormat;
}
export type Sources = Record<EvidenceSource, SourceEntry>;

/** In the order in which an ID is looked up. A broken findings.json must not hide a line of another file. */
export const SOURCES: Sources = {
  cloudTrail: { fixedFiles: ["cloudtrail-mgmt.jsonl", "cloudtrail-data.jsonl"], load: loadLines, format: CLOUDTRAIL },
  dns: { fixedFiles: ["dns-queries.jsonl"], load: loadLines, format: RESOLVER_DNS },
  flowLogs: { fixedFiles: ["flow-logs.jsonl"], load: loadLines, format: FLOW_LOGS },
  s3Access: { fixedFiles: ["s3-access.jsonl"], load: loadLines, format: S3_ACCESS },
  ocsf: { fixedFiles: [], load: loadLines, format: OCSF },
  okta: { fixedFiles: [], load: loadLines, format: OKTA },
  findings: { fixedFiles: ["findings.json"], load: loadList, format: GUARDDUTY },
};

/** The resource snapshot, in a bundle that has no manifest. */
export const STATE_FILE = "account-state.json";

/** The kinds that a source can hold. */
export const kindsOf = ({ format }: SourceEntry): Kind[] => KINDS.filter((kind) => format.kinds[kind]);

/** Whether only a manifest can name it. Such a source is in no answer of a bundle that has none, except in `list_sources`. */
export const needsManifest = ({ fixedFiles }: SourceEntry): boolean => fixedFiles.length === 0;

/** The sources in the order in which events of the same moment are returned: that of their kinds. Those that need a manifest come last. */
export function inSearchOrder(sources: Sources): EvidenceSource[] {
  const place = (name: EvidenceSource) => (needsManifest(sources[name]) ? KINDS.length : 0) + KINDS.indexOf(kindsOf(sources[name])[0]);
  return (Object.keys(sources) as EvidenceSource[]).sort((a, b) => place(a) - place(b));
}
