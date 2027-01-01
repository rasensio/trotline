/** Made-up evidence from several scopes. All IDs are invented. */

import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { SOURCES } from "../backends/sources.js";
import type { Normalizer } from "../normalizer.js";
import type { EvidenceSource, ScopeType } from "../types.js";
import type { Json } from "./aws-convert.js";

export const TIME = "2026-08-28T12:00:00Z";

export const lines = (...records: (Json | string)[]): string =>
  records.map((record) => (typeof record === "string" ? record : JSON.stringify(record))).join("\n");

export const event = (account: string | undefined, more: Json = {}): Json => ({
  eventTime: TIME, eventSource: "iam.amazonaws.com", eventName: "ListUsers", awsRegion: "us-east-1",
  sourceIPAddress: "198.51.100.10", readOnly: true, recipientAccountId: account, ...more,
});
export const query = (more: Json = {}): Json => ({ query_timestamp: TIME, query_name: "example.com.", query_type: "A", rcode: "NOERROR", srcaddr: "10.0.0.1", ...more });
export const flow = (more: Json = {}): Json => ({ start: 1787918400, end: 1787918460, srcaddr: "10.0.0.1", dstaddr: "10.0.0.2", action: "ACCEPT", ...more });
export const request = (more: Json = {}): Json => ({ time: TIME, bucket: "example-bucket", remote_ip: "198.51.100.10", operation: "REST.GET.OBJECT", http_status: "200", ...more });
export const finding = (more: Json = {}): Json => ({ Id: "finding-1", Type: "Example:Type", Severity: 5, Title: "Example", CreatedAt: TIME, ...more });

/** Writes the files into a new folder, which the caller removes. */
export function writeEvidence(files: Record<string, string>): string {
  const folder = mkdtempSync(join(tmpdir(), "scopes-"));
  for (const [file, content] of Object.entries(files)) writeFileSync(join(folder, file), content);
  return folder;
}

/**
 * Lets a record of this source name a scope that no AWS record has: `{ "scope": ["tenant", "example-org"] }`.
 * A record with `"odd": true` is of an unknown kind.
 */
export function withScopesFrom(source: EvidenceSource): typeof SOURCES {
  const { normalizer } = SOURCES[source].format;
  const standIn: Normalizer = {
    convert(original, context) {
      const { scope, odd } = (typeof original === "string" ? JSON.parse(original) : original) as { scope?: [ScopeType, string]; odd?: boolean };
      const named = scope && { scope: { type: scope[0], id: scope[1] } };
      if (odd) return { outcome: "unclassified", reason: "the kind is not known", ...named };
      return { ...normalizer.convert(original, context), ...named };
    },
  };
  return { ...SOURCES, [source]: { ...SOURCES[source], format: { ...SOURCES[source].format, normalizer: standIn } } };
}

export const backendFor = (folder: string, source?: EvidenceSource): LocalBundleBackend =>
  new LocalBundleBackend(folder, source && withScopesFrom(source));
