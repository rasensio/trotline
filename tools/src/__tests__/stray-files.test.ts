import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { withoutStrayFiles } from "./stray-files.js";

describe("files that a test skips when it lists a folder", () => {
  it("leaves out .DS_Store, also in a subfolder (20261229-stray-files-in-tests/AC-1, 20261229-stray-files-in-tests/AC-2, 20261229-stray-files-in-tests/AC-3)", () => {
    expect(withoutStrayFiles([".DS_Store", "a.json", join("demo-incident", ".DS_Store")])).toEqual(["a.json"]);
  });

  it("keeps every other file, in the same order (20261229-stray-files-in-tests/AC-4)", () => {
    const others = [
      "a.DS_Store",
      ".DS_Store.md",
      ".ds_store",
      ".hidden",
      "Thumbs.db",
      "other-adapter/start.sh",
      "demo-incident/dns_search/leftover.json",
    ];
    expect(withoutStrayFiles(others)).toEqual(others);
  });
});
