import { describe, expect, it } from "vitest";
import { reachedFrom, read } from "./imports.js";
import { storedSchema } from "./ocsf/validate.js";

describe("the running server (20261227-ocsf-types-and-validation/AC-18, 20261227-normalizer-interface/AC-16, 20261227-bundle-manifest/AC-25)", () => {
  it("loads neither the validator nor the schema copy", () => {
    const { files } = reachedFrom("tools/src/index.ts");
    // Guards against passing because no import was followed.
    expect(files).toEqual(expect.arrayContaining(["tools/src/tools.ts", "tools/src/backends/local-bundle.ts", "tools/src/ocsf/events.ts", "tools/src/backends/ocsf-shape.ts", "catalog/load.ts"]));
    expect(files.filter((file) => /__tests__|third_party/.test(file))).toEqual([]);
    // The generated types name the schema copy in their first comment, which loads nothing.
    const code = (file: string) => (file === "tools/src/ocsf/types.ts" ? read(file).replace(/^\/\*[\s\S]*?\*\//, "") : read(file));
    expect(files.filter((file) => /third_party|ocsf\/schema|okta-system-log/.test(code(file)))).toEqual([]);
  });

  it("uses the AWS normalizers, and reaches no network through them (20261227-aws-normalizers/AC-15)", () => {
    const { files, packages } = reachedFrom("tools/src/index.ts");
    const normalizers = ["cloudtrail", "dns", "fields", "flow-logs", "guardduty", "iam-calls", "s3-access"].map((name) => `tools/src/aws/${name}.ts`);
    const backend = ["aws-records", "aws-shape", "event-values"].map((name) => `tools/src/backends/${name}.ts`);
    expect(files).toEqual(expect.arrayContaining(["tools/src/normalizer.ts", ...normalizers, ...backend]));
    // node:crypto makes the ID of a record, and node:net is used to recognize an address. Nothing opens a connection.
    expect(packages.filter((name) => name.startsWith("node:"))).toEqual(["node:crypto", "node:fs", "node:net", "node:path", "node:url"]);
    expect(files.filter((file) => /from "node:net"/.test(read(file)))).toEqual(["tools/src/aws/fields.ts"]);
    expect(read("tools/src/aws/fields.ts")).toContain('import { isIP } from "node:net";');
    for (const file of files) expect(read(file), file).not.toMatch(/\bfetch\s*\(|WebSocket|EventSource\s*\(/);
  });

  it("answers from the catalog and cannot rebuild it (20261227-attack-catalog/AC-23)", () => {
    const { files } = reachedFrom("tools/src/index.ts");
    expect(files.filter((file) => file.startsWith("catalog/"))).toEqual(["catalog/load.ts", "catalog/lookup.ts", "catalog/packs.ts", "catalog/types.ts"]);
    // The command that downloads is started by hand only.
    const { scripts } = JSON.parse(read("package.json")) as { scripts: Record<string, string> };
    expect(Object.keys(scripts).filter((name) => /catalog[:/]update/.test(scripts[name]))).toEqual(["catalog:update"]);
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

describe("the architecture document (20261227-aws-normalizers/AC-17)", () => {
  it("says that the server uses the normalizers, and what Stage 2 removes", () => {
    const text = read("docs/ARCHITECTURE.md").replace(/\s+/g, " ");
    expect(text).toContain("The server converts every AWS record it loads to OCSF");
    expect(text).toContain("but still answer in the AWS shape");
    expect(text).toContain("`tools/src/backends/aws-shape.ts` writes the events to return back in the AWS shape. It is temporary: Stage 2 removes it");
    expect(text).not.toContain("does not use it yet");
  });
});
