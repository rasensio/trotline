/** Readers for parsed records of any source. Record content is untrusted, so every value is checked before use. */

export type Fields = Record<string, unknown>;

export const isFields = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** The name in a path for the first item of a list. */
export const FIRST = "[0]";

/** Own names only, so that "constructor" is not found on every object. */
export function get(value: unknown, ...path: string[]): unknown {
  return path.reduce<unknown>((inner, name) => {
    if (Array.isArray(inner)) return name === FIRST ? inner[0] : undefined;
    return isFields(inner) && Object.hasOwn(inner, name) ? inner[name] : undefined;
  }, value);
}

/**
 * Whether something stands in this place that is no text, or stands where an object on the way to
 * it should be. For a value that a reader did not find: it is then there and cannot be read.
 */
export function isUnreadable(value: unknown, ...path: string[]): boolean {
  let inner = value;
  for (const name of path) {
    if (inner === undefined || inner === null || inner === "") return false;
    if (!isFields(inner)) return true;
    inner = get(inner, name);
  }
  return inner !== undefined && inner !== null && typeof inner !== "string";
}

/** A number or true/false becomes text. Null, empty text, a list and an object count as missing. */
export function text(value: unknown): string | undefined {
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return typeof value === "string" && value !== "" ? value : undefined;
}
