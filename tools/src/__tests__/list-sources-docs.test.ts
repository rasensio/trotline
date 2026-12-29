/** The documents and the prompts name `list_sources`, and count ten tools (20261227-list-sources). */

import { describe, expect, it } from "vitest";
import { read } from "./imports.js";

const AC = "20261227-list-sources/AC-20";
const oneLine = (path: string) => read(path).replace(/\s+/g, " ");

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
});
