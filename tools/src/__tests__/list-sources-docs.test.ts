/** The documents and the prompts name `list_sources`, and count ten tools (20261227-list-sources). */

import { describe, expect, it } from "vitest";
import { read } from "./imports.js";

const AC = "20261227-list-sources/AC-20";
const oneLine = (path: string) => read(path).replace(/\s+/g, " ");

/** The guides also say that no `coverage` means that all was read, which these four do not prove.
 * `get_original` can have `coverage`, for files that were not loaded (20261227-bundle-manifest). */
const FOUR_WITHOUT =
  "Four tools never give these counts in `coverage`: `list_sources` gives them in the entry of each source instead, " +
  "and `get_original`, `inventory_search` and `catalog_lookup` do not give them.";

describe("the documents and prompts", () => {
  it.each([
    "README.md",
    "docs/ARCHITECTURE.md",
    "docs/ocsf-aws-mapping.md",
    "workflow/README.md",
    "workflow/system-prompt.md",
    "adapters/claude-code/README.md",
    "adapters/claude-code/prompt-preamble.md",
    "adapters/claude-code/prompt.md",
    "docs/product/manual.html",
  ])(`%s names the tool where it lists the tools (${AC})`, (file) => {
    // The guide of the adapter has no list of the tools. It only counts them.
    if (file === "adapters/claude-code/README.md") return expect(oneLine(file)).toContain("`sec_tools` with ten tools");
    expect(read(file)).toContain("list_sources");
  });

  it.each([
    ["README.md", "ten read-only tools"],
    ["docs/ARCHITECTURE.md", "ten read-only tools"],
    ["docs/ocsf-aws-mapping.md", "the ten tools"],
    ["docs/product/architecture.html", "ten tools"],
    ["docs/product/architecture.html", "10 read-only tools"],
  ])(`%s counts ten: "%s" (${AC})`, (file, count) => {
    expect(oneLine(file)).toContain(count);
  });

  // The name alone proves nothing here: the manual held it before, as a tool still to come.
  it(`the manual lists the tool as available today (${AC}, code-review F2)`, () => {
    const manual = read("docs/product/manual.html");
    expect(manual).toContain('<td data-l="Tool today"><code>list_sources</code></td>');
    expect(manual).not.toContain('<td data-l="Tool today">Not available</td>');
  });

  it.each([
    ["README.md", FOUR_WITHOUT],
    ["workflow/README.md", FOUR_WITHOUT],
    ["docs/ocsf-aws-mapping.md", FOUR_WITHOUT],
    ["docs/ARCHITECTURE.md", "`list_sources` never has `coverage`: it gives these counts in the entry of each source instead."],
    ["workflow/system-prompt.md", "It has no `coverage`: each entry gives the counts of records that could not be read or have no usable time."],
    ["adapters/claude-code/prompt.md", "It has no `coverage`: each entry gives the counts of records that could not be read or have no usable time."],
  ])("%s says where the counts are, as this tool has no `coverage` (code-review F4)", (file, text) => {
    expect(oneLine(file)).toContain(text);
  });

  it.each(["README.md", "workflow/README.md", "docs/ocsf-aws-mapping.md"])(
    "%s does not say that only this tool has no `coverage` (code-review F11)",
    (file) => {
      expect(oneLine(file)).toContain(FOUR_WITHOUT);
      expect(oneLine(file)).not.toMatch(/only `list_sources` never has/i);
    },
  );
});
