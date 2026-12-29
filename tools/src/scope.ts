/**
 * Where a piece of evidence comes from.
 *
 * This file names no vendor and imports nothing, because the normalizer interface uses it.
 */

/** The kinds of boundary that evidence can come from. */
export const SCOPE_TYPES = ["account", "subscription", "project", "tenant", "domain"] as const;
export type ScopeType = (typeof SCOPE_TYPES)[number];

/**
 * The kind of boundary, and the identifier of that one. It is "unknown" when nothing says where
 * the evidence comes from. A known scope is always an object, so an identifier that is the word
 * "unknown" is something else.
 */
export type EvidenceScope = { type: ScopeType; id: string } | "unknown";

/** How many records have a scope. */
export interface ScopeCount {
  scope: EvidenceScope;
  records: number;
}

/**
 * The same text for equal scopes, and only for those: the type is the same, and so is the
 * identifier, except for letter case and for spaces and tabs at its ends.
 */
export function scopeKey(scope: EvidenceScope): string {
  // A known scope always gives a colon, so it is never the word "unknown".
  return scope === "unknown" ? scope : `${scope.type}:${withoutCase(withoutBlanks(scope.id))}`;
}

/** `trim()` also removes characters that nobody sees, such as a zero-width one. A log can plant those. */
function withoutBlanks(id: string): string {
  const isBlank = (i: number) => id[i] === " " || id[i] === "\t";
  let [start, end] = [0, id.length];
  while (start < end && isBlank(start)) start++;
  while (end > start && isBlank(end - 1)) end--;
  return id.slice(start, end);
}

/** Some letters only look like another one, such as the Kelvin sign, and `toLowerCase()` turns them into it. */
function withoutCase(id: string): string {
  return id.replace(/\p{Lu}/gu, (letter) => {
    const small = letter.toLowerCase();
    return small.toUpperCase() === letter ? small : letter;
  });
}
