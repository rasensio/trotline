/** Runs an AWS normalizer on one record. Only tests use this. */

import { expect } from "vitest";
import { normalizeRecord, type Normalizer, type NormalizedRecord, type SourceContext } from "../normalizer.js";
import { read } from "./imports.js";
import { namesIn } from "./ocsf/names.js";
import { validateEvent } from "./ocsf/validate.js";

export type Json = Record<string, any>;

export const NOT_PROVIDED = "not provided by source";
const CONTEXT: SourceContext = { scope: "unknown" };

export interface Converted {
  /** Typed loosely, because tests compare it with values written by hand. */
  event: Json;
  /** What the numbers in the event mean, from the schema copy. Tests write the expected names by hand. */
  names: Record<string, string>;
  missing: string[];
  scope: NormalizedRecord["scope"];
}

/** The one event of a record that has to convert. Every event is checked against the schema. */
export function convertOne(normalizer: Normalizer, original: unknown, context = CONTEXT): Converted {
  const result = normalizeRecord(normalizer, original, context);
  if (result.outcome !== "converted") throw new Error(`${result.outcome}: ${result.reason}`);
  expect(result.events).toHaveLength(1);
  const [{ event, missing }] = result.events;
  // Soft: an invalid event fails the test, but the test goes on and also shows a wrong name.
  expect.soft(validateEvent(event)).toEqual([]);
  expect(new Set(missing).size).toBe(missing.length);
  return { event, names: namesIn(event), missing: [...missing].sort(), scope: result.scope };
}

/** As `convertOne`, for a source that stores one record per line. */
export const convertLine = (normalizer: Normalizer, record: Json, context = CONTEXT): Converted =>
  convertOne(normalizer, JSON.stringify(record), context);

/** The reason why a record gives no event. */
export function reasonOf(normalizer: Normalizer, original: unknown): string {
  const result = normalizeRecord(normalizer, original, CONTEXT);
  return result.outcome === "unparsed" ? result.reason : `unexpected outcome: ${result.outcome}`;
}

/** The records of the fixture for records with gaps. */
export const fixtureLines = (file: string): Json[] =>
  read(`tools/src/__tests__/fixtures/incomplete-bundle/${file}`)
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));

/** A copy without some fields. */
export function without(record: Json, ...names: string[]): Json {
  return Object.fromEntries(Object.entries(record).filter(([name]) => !names.includes(name)));
}
