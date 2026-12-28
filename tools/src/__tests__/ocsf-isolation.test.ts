import { describe, expect, it } from "vitest";
import { reachedFrom, read } from "./imports.js";
import { storedSchema } from "./ocsf/validate.js";

describe("the running server (20261227-ocsf-types-and-validation/AC-18, 20261227-normalizer-interface/AC-16)", () => {
  it("loads neither the validator nor the schema copy", () => {
    const { files } = reachedFrom("tools/src/index.ts");
    // Guards against passing because no import was followed.
    expect(files).toEqual(expect.arrayContaining(["tools/src/tools.ts", "tools/src/backends/local-bundle.ts", "catalog/load.ts"]));
    expect(files.filter((file) => /__tests__|third_party/.test(file))).toEqual([]);
    expect(files.filter((file) => /third_party|ocsf\/schema|okta-system-log/.test(read(file)))).toEqual([]);
  });

  it("needs no new package", () => {
    expect(Object.keys(JSON.parse(read("package.json")).dependencies)).toEqual(["@modelcontextprotocol/sdk"]);
  });
});

describe("the validator (20261227-ocsf-types-and-validation/AC-8)", () => {
  it("has no way to reach the network", () => {
    const { files, packages } = reachedFrom("tools/src/__tests__/ocsf/validate.ts");
    expect(files).toContain("tools/src/__tests__/ocsf/build-schema.ts");
    expect(packages).toEqual(["node:fs", "node:path", "node:url"]);
    for (const file of files) expect(read(file), file).not.toMatch(/\bfetch\s*\(|WebSocket|EventSource/);
  });
});

describe("the OCSF licence (20261227-ocsf-types-and-validation/AC-16)", () => {
  it("is attributed in NOTICE", () => {
    const notice = read("NOTICE");
    const { source } = storedSchema();
    for (const text of [
      source.repository,
      source.commit,
      "Copyright © OCSF a Series of LF Projects, LLC",
      "This project includes the ICD Schema developed by Symantec, a division of Broadcom.",
      "Apache License, Version 2.0",
      "third_party/ocsf/LICENSE",
      "third_party/ocsf/schema.json",
      "tools/src/ocsf/types.ts",
      "They were changed from the original",
    ]) {
      expect(notice).toContain(text);
    }
  });

  it("comes with a statement of which names were kept (20261228-ocsf-value-names/AC-5)", () => {
    // Line breaks may move.
    const flat = (file: string) => read(file).replace(/\s+/g, " ");
    expect(flat("NOTICE")).toContain(
      "The names (captions) of enumeration values, classes and categories are kept, and the names of event types " +
        "are put together from them. Other captions and all descriptions are removed.",
    );
    const readme = flat("third_party/ocsf/README.md");
    expect(readme).toContain("The names (captions) of enumeration values, classes and categories are kept");
    expect(readme).toContain("The names of `type_uid` are put together by the build script");
    expect(readme).toContain("All other captions, and all descriptions, references and deprecation notes, are removed.");
    expect(readme).toContain("Those other than 0 and 99 have no name in the copy.");
  });

  it("is in the repository and in the Docker image", () => {
    const licence = read("third_party/ocsf/LICENSE");
    expect(licence).toContain("Apache License");
    expect(licence).toContain("END OF TERMS AND CONDITIONS");
    expect(read("Dockerfile")).toContain("COPY third_party/ocsf/LICENSE ");
    expect(read(".dockerignore").split("\n")).toContain("!third_party/ocsf/LICENSE");
  });
});
