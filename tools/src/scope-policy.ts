/**
 * Compares the scope of evidence with the scopes that the person who starts the server declared.
 *
 * This is the only place that decides whether evidence belongs to the case. The policy is made
 * once, from the server configuration, before the first tool call. No tool call can change it.
 */

import { SCOPED_SOURCES, SCOPE_TYPES, scopeKey, type EvidenceScope, type ScopedSource } from "./types.js";

/**
 * - `inScope`: equal to a declared scope.
 * - `outOfScope`: known, and equal to no declared scope.
 * - `notCompared`: known, but no scopes are declared.
 * - `blocked`: unknown, and the configuration does not accept this source.
 * - `accepted`: unknown, and the configuration accepts this source. It is never in scope.
 */
export type ScopeStatus = "inScope" | "outOfScope" | "notCompared" | "blocked" | "accepted";

export interface ScopePolicy {
  /** As in the setting, such as "tenant:example-org, account:111122223333". Undefined when none are declared. */
  readonly declared: string | undefined;
  statusOf(source: ScopedSource, scope: EvidenceScope): ScopeStatus;
}

/** The names of the two settings. */
export const SCOPES_SETTING = "SEC_SCOPES";
export const ACCEPT_SETTING = "SEC_ACCEPT_UNKNOWN_SCOPE";

/**
 * Reads the two settings: scopes such as "tenant:example-org,account:111122223333", and sources
 * such as "s3Access,accountState". Throws with a message for the person who set them. Without
 * settings, nothing is declared and nothing is accepted.
 */
export function readScopePolicy(scopes?: string, accepted?: string): ScopePolicy {
  const declared = entriesOf(SCOPES_SETTING, scopes, readScope);
  const keys = new Set(declared.map(scopeKey));
  const sources = new Set(entriesOf(ACCEPT_SETTING, accepted, readSource));
  return {
    declared: declared.length > 0 ? declared.map(({ type, id }) => `${type}:${id}`).join(", ") : undefined,
    statusOf(source, scope) {
      if (scope === "unknown") return sources.has(source) ? "accepted" : "blocked";
      if (keys.size === 0) return "notCompared";
      return keys.has(scopeKey(scope)) ? "inScope" : "outOfScope";
    },
  };
}

/** The entries between the commas. A setting that is absent or blank has none. */
function entriesOf<T>(setting: string, value: string | undefined, read: (entry: string, fail: (why: string) => never) => T): T[] {
  if (!value?.trim()) return [];
  return value.split(",").map((part, i) => {
    const entry = part.trim();
    return read(entry, (why) => {
      throw new Error(`${setting}, entry ${i + 1} (${JSON.stringify(entry)}): ${why}`);
    });
  });
}

function readScope(entry: string, fail: (why: string) => never): Exclude<EvidenceScope, "unknown"> {
  // Only the first colon counts, so an ID can hold one.
  const colon = entry.indexOf(":");
  const written = (colon < 0 ? entry : entry.slice(0, colon)).trim().toLowerCase();
  const type = SCOPE_TYPES.find((known) => known === written);
  const form = "Write each scope as type:id.";
  if (!type) return fail(`the type must be one of ${SCOPE_TYPES.join(", ")}. ${form}`);
  const id = colon < 0 ? "" : entry.slice(colon + 1).trim();
  if (!id) return fail(`the ID is missing. The type is one of ${SCOPE_TYPES.join(", ")}. ${form}`);
  return { type, id };
}

function readSource(entry: string, fail: (why: string) => never): ScopedSource {
  const source = SCOPED_SOURCES.find((known) => known.toLowerCase() === entry.toLowerCase());
  return source ?? fail(`the source must be one of ${SCOPED_SOURCES.join(", ")}.`);
}
