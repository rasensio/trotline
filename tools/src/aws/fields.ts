/**
 * Readers that all AWS normalizers share. docs/ocsf-aws-mapping.md gives the rules.
 *
 * Record content is untrusted: every value is checked before use, and no reason quotes it.
 */

import { isIP } from "node:net";
import { isFields, isUnreadable, text, type Fields } from "../fields.js";
import { NOT_PROVIDED } from "../gap-words.js";
import type { Conversion, SourceContext } from "../normalizer.js";
import type { Cloud, Metadata, NetworkEndpoint } from "../ocsf/types.js";
import { OCSF_VERSION } from "../ocsf/version.js";

/** Stands for missing text that names someone or something. A log can hold it too: look in `missing`. */
export { NOT_PROVIDED };
export { get, isFields, text, type Fields } from "../fields.js";

export const NO_USABLE_TIME = { outcome: "unparsed", reason: "the record has no usable time" } satisfies Conversion;
export const NOT_AN_OBJECT = { outcome: "unparsed", reason: "the record is not a JSON object" } satisfies Conversion;
const NOT_JSON = { outcome: "unparsed", reason: "the record is not valid JSON" } satisfies Conversion;

/** As `text`, for the logs that write "-" for a missing value. */
export function logText(value: unknown): string | undefined {
  const found = text(value);
  return found === "-" ? undefined : found;
}

/** A number, or text that holds one. */
export function number(value: unknown): number | undefined {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return undefined;
  const found = Number(value);
  return Number.isFinite(found) ? found : undefined;
}

export function wholeNumber(value: unknown): number | undefined {
  const found = number(value);
  return Number.isInteger(found) ? found : undefined;
}

/** A whole number written in the usual form, so that turning it back into text changes nothing. */
export function plainNumber(value: unknown): number | undefined {
  const found = wholeNumber(value);
  return String(found) === text(value) ? found : undefined;
}

export function port(value: unknown): number | undefined {
  const found = wholeNumber(value);
  return found !== undefined && found >= 0 && found <= 65535 ? found : undefined;
}

/** Milliseconds since 1970. It reads what the time filters of the tools can read, and no less. */
export function readDate(value: string | undefined): number | undefined {
  const time = value === undefined ? NaN : Date.parse(value);
  return Number.isNaN(time) ? undefined : time;
}

/** An IPv6 zone is free text, and means nothing outside the machine that wrote it. */
export const isAddress = (value: string): boolean => isIP(value) > 0 && !value.includes("%");

/** `path` is where the endpoint goes in the event. */
export function readEndpoint(address: string | undefined, path: string, missing: string[]): NetworkEndpoint {
  if (address === undefined) {
    missing.push(`${path}.ip`);
    return { name: NOT_PROVIDED };
  }
  return isAddress(address) ? { ip: address } : { name: address };
}

/** The JSON object in a line of a log, or why there is none. */
export function readLine(original: unknown): { record: Fields; line: string } | { problem: Conversion } {
  if (typeof original !== "string") return { problem: NOT_JSON };
  let record: unknown;
  try {
    record = JSON.parse(original);
  } catch {
    return { problem: NOT_JSON };
  }
  return isFields(record) ? { record, line: original } : { problem: NOT_AN_OBJECT };
}

export function metadata(product: string, original_time: string | undefined, ...profiles: string[]): Metadata {
  return {
    version: OCSF_VERSION,
    product: { name: product, vendor_name: "AWS" },
    profiles: ["cloud", ...profiles],
    ...(original_time !== undefined && { original_time }),
  };
}

export function cloud(account: string | undefined, region?: string): Cloud {
  return { provider: "AWS", ...(account && { account: { uid: account } }), ...(region && { region }) };
}

/** `names` are the fields of the record that can hold the account. */
export function accountScope(account: string | undefined, record: Fields, names: string[], context: SourceContext): Conversion["scope"] {
  if (account) return { type: "account", id: account };
  return names.some((name) => isUnreadable(record, name)) ? "unreadable" : context.scope;
}
