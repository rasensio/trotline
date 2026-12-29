/**
 * Checks that the time of a search grows in step with its text. Time is processor time, so
 * other work on the machine hardly changes it, and only the ratio of two times counts.
 */

import { expect } from "vitest";

const STEP = 16;
/** In the middle between steady growth (16 times the time) and quadratic growth (256 times). */
const MOST_GROWTH = 64;
/** Shorter times count as this: they are too noisy for a ratio. */
const LEAST_MS = 5;
const MOST_MS = 2000;

function measure<T>(search: (text: string) => T, text: string): { result: T; ms: number } {
  const start = process.cpuUsage();
  const result = search(text);
  const { user, system } = process.cpuUsage(start);
  return { result, ms: (user + system) / 1000 };
}

function expectGrowth(ms: number, before: number, length: number) {
  const most = MOST_GROWTH * Math.max(before, LEAST_MS);
  expect(ms, `processor time in ms for a length of ${length}, after ${before} ms for ${length / STEP}`).toBeLessThanOrEqual(most);
}

/** Searches texts of growing length, fails when the time grows too fast, and returns the result for the full length. */
export function expectSteadySearch<T>(search: (text: string) => T, textOf: (length: number) => string, length = 1_000_000): T {
  const times = (text: string, count: number) => Array.from({ length: count }, () => measure(search, text).ms);

  const short = Math.min(...times(textOf(length / STEP ** 2), 3));
  // A quadratic search fails here, after a second or two. The full length would take minutes.
  const middleText = textOf(length / STEP);
  const first = measure(search, middleText).ms;
  expectGrowth(first, short, length / STEP);

  const middle = Math.min(first, ...times(middleText, 2));
  const { result, ms } = measure(search, textOf(length));
  expectGrowth(ms, middle, length);
  expect(ms, `processor time in ms for a length of ${length}`).toBeLessThan(MOST_MS);
  return result;
}
