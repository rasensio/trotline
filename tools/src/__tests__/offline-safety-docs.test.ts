/** The guides say which secrets are hidden, and which are not (20261227-offline-safety-and-scale). */

import { describe, expect, it } from "vitest";
import { SECRET_KINDS } from "../secrets/kinds.js";
import { read } from "./imports.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-offline-safety-and-scale/AC-${n}`).join(", ");
const oneLine = (path: string) => read(path).replace(/\s+/g, " ");

/** The names in the first column of the table of kinds. */
function kindsIn(path: string): string[] {
  const [, table] = read(path).split("| Kind | What is recognized |\n|---|---|\n");
  return table.split("\n\n")[0].split("\n").map((row) => row.match(/^\| `([^`]+)` \|/)![1]);
}

describe("the guides", () => {
  it.each(["README.md", "docs/ARCHITECTURE.md"])(`%s lists every kind, and no other (${ac(21)})`, (file) => {
    expect(kindsIn(file)).toEqual(SECRET_KINDS.map((kind) => kind.name));
  });

  it.each(["README.md", "docs/ARCHITECTURE.md"])(`%s says what is not found, what is kept, and that files do not change (${ac(21)})`, (file) => {
    for (const text of ["**Other secrets are not found.**", "**Access key IDs and user names are kept,**", "**The files on disk are not changed"]) {
      expect(oneLine(file)).toContain(text);
    }
  });

  it(`the architecture document says how to add a kind, and no longer that secrets are shown (${ac(21)})`, () => {
    expect(oneLine("docs/ARCHITECTURE.md")).not.toMatch(/do not hide them yet/);
    expect(oneLine("docs/ARCHITECTURE.md")).toContain("**To add a kind,** add one entry to `SECRET_KINDS` in `tools/src/secrets/kinds.ts`");
  });

  it.each([
    "README.md", "docs/ARCHITECTURE.md", "docs/ocsf-aws-mapping.md", "tools/src/tools.ts", "tools/src/types.ts",
    "workflow/README.md", "workflow/system-prompt.md", "adapters/claude-code/README.md", "adapters/claude-code/prompt.md",
  ])(`%s promises no unmodified record (${ac(22)})`, (file) => {
    expect(oneLine(file)).not.toMatch(/unmodified/i);
  });

  it.each(["workflow/system-prompt.md", "adapters/claude-code/prompt.md"])(`%s says what a marker means (${ac(22)})`, (file) => {
    const prompt = oneLine(file);
    expect(prompt).toContain("so it is exposed. Report this as a finding");
    expect(prompt).toContain("No marker does not prove that there was no secret");
    expect(prompt).toContain("as it was written except for hidden secrets");
  });
});
