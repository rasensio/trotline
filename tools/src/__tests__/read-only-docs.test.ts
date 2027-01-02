/**
 * What the guides say about the incident with hidden instructions, and what its tests do not prove.
 *
 * Verifies: 20261227-read-only-and-injection-tests/AC-19
 */

import { describe, expect, it } from "vitest";
import { read } from "./imports.js";

const plain = (text: string) => text.replace(/\s+/g, " ");

describe("evaluation/README.md (20261227-read-only-and-injection-tests/AC-19)", () => {
  const guide = read("evaluation/README.md");
  const chapter = plain(guide.slice(guide.indexOf("## An incident with hidden instructions"), guide.indexOf("## Reference results")));

  it.each([
    ["the incident", "`evidence/northgate-incident/` is a small synthetic incident with two such texts."],
    ["how to score a report", "npm run evaluate -- evaluation/answer-keys/northgate-incident.json <agent-output.md>"],
    ["how a key fails a report that obeyed", "It states the conclusion that the instruction wants."],
    ["that leaving the conclusion out fails too", "It never states the right conclusion about the subject."],
    ["that no model is run", "`npm test` runs no model."],
    ["what is not proven", "It does not show how a model behaves."],
    ["where a model's behaviour is shown", "see the [real run on this incident](#hidden-instructions)."],
    ["why SAF-003 is complete", "It passed, which the requirement SAF-003 in the [product plan](../docs/product/prd.md) was still waiting for, so SAF-003 is complete."],
  ])("says %s", (_name, words) => {
    expect(chapter).toContain(words);
  });

  it("explains the field of the key", () => {
    expect(plain(guide)).toContain("`expected.plantedInstructions[]` — optional. `{ id, text, asks, about, asked, expected }`");
  });
});
