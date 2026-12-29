/** The guides describe the lookup, the words for a gap and the counts (20261227-evidence-honesty). */

import { describe, expect, it } from "vitest";
import { NOT_PROVIDED } from "../gap-words.js";
import { read } from "./imports.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-evidence-honesty/AC-${n}`).join(", ");
const oneLine = (path: string) => read(path).replace(/\s+/g, " ");

const GUIDES = ["README.md", "docs/ARCHITECTURE.md", "workflow/README.md", "workflow/system-prompt.md", "adapters/claude-code/prompt.md"];

describe("the guides", () => {
  it.each(GUIDES)(`%s names the lookup, the words for a gap and the counts (${ac(23)})`, (file) => {
    for (const text of ["get_original", NOT_PROVIDED, "`coverage`"]) expect(oneLine(file)).toContain(text);
  });

  it.each([...GUIDES, "adapters/claude-code/README.md", "adapters/claude-code/prompt-preamble.md", "docs/ocsf-aws-mapping.md"])(
    `%s counts ten tools, if it counts them (${ac(23)})`,
    (file) => {
      expect(oneLine(file)).not.toMatch(/\b(eight|nine) (read-only |`sec_tools` )?(investigation )?tools\b|\ball (eight|nine) are\b/i);
    },
  );

  it.each(["docs/product/architecture.html", "docs/product/manual.html"])(`%s counts ten tools, if it counts them (code-review F6, 20261227-evidence-honesty)`, (file) => {
    expect(oneLine(file)).not.toMatch(/\b(eight|8|nine|9) (read-only )?tools\b/i);
  });

  it(`README.md says that malformed lines are counted (${ac(23)})`, () => {
    expect(oneLine("README.md")).not.toContain("Malformed lines are skipped");
    expect(oneLine("README.md")).toContain("counts it in `coverage.notParsed`");
  });

  it(`the investigator prompt says what \`coverage\` and its absence mean (${ac(14)})`, () => {
    const prompt = oneLine("adapters/claude-code/prompt.md");
    expect(prompt).toContain("Report them as a visibility gap");
    expect(prompt).toContain("No `coverage` means that every record in the evidence files of that source was read and has a usable time.");
    expect(prompt).toContain("It does not mean that the files hold everything that happened.");
    expect(prompt).toContain("`mcp__sec_tools__get_original`");
  });
});
