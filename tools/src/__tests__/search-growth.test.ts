/** The check that hide-text.test.ts and hide-json.test.ts use for hostile text. */

import { describe, expect, it } from "vitest";
import { hideInJson, hideInText } from "../secrets/hide.js";
import { expectSteadySearch } from "./search-growth.js";

const AC_3 = "20261229-tests-on-a-busy-machine/AC-3";

/** Uses the processor for this long. */
function work(ms: number) {
  const start = process.cpuUsage();
  let used = 0;
  while (used < ms * 1000) {
    const { user, system } = process.cpuUsage(start);
    used = user + system;
  }
}

describe("the check for a steady search", () => {
  // Each slow search starts again at every character, and reads to the end of the text.
  it.each([
    ["hide-text.test.ts", (length: number) => "a".repeat(length), /a+b/, hideInText],
    ["hide-json.test.ts", (length: number) => JSON.stringify({ a: "\\".repeat(length / 2) }), /\\+b/, hideInJson],
  ])(`fails for a quadratic search of a text in %s, and passes for the real one (${AC_3})`, (_file, textOf, slow, real) => {
    expect(() => expectSteadySearch((text) => slow.test(text), textOf)).toThrow("for a length of 62500, after");
    expect(expectSteadySearch(real, textOf)).toEqual({ text: textOf(1_000_000), hidden: {} });
  });

  it(`fails when only the full length is slow (${AC_3})`, () => {
    const search = (text: string) => work(text.length === 1_000_000 ? 500 : 0);
    expect(() => expectSteadySearch(search, (length) => "a".repeat(length))).toThrow("for a length of 1000000, after");
  });

  it(`fails when the search is steady and takes more than 2 seconds (${AC_3}, code-review F3)`, () => {
    const search = (text: string) => work((text.length / 1_000_000) * 2_100);
    expect(() => expectSteadySearch(search, (length) => "a".repeat(length))).toThrow(/for a length of 1000000(?!, after)/);
  });
});
