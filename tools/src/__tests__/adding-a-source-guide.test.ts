/**
 * The guide for adding a source: what it names exists, and its parts are there, in the order of the work.
 * adding-a-source-example.test.ts compiles its code and follows its steps.
 *
 * Verifies:
 * 20261227-add-a-source-guide/AC-1, 20261227-add-a-source-guide/AC-2, 20261227-add-a-source-guide/AC-4
 * 20261227-add-a-source-guide/AC-5, 20261227-add-a-source-guide/AC-6, 20261227-add-a-source-guide/AC-7
 */

import { existsSync, readdirSync } from "node:fs";
import { join, posix } from "node:path";
import { describe, expect, it } from "vitest";
import { OCSF_VERSION } from "../ocsf/version.js";
import { ROOT, read } from "./imports.js";
import { GUIDE, missingIn, pathsIn, scriptsIn, type Project } from "./source-guide.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-add-a-source-guide/AC-${n}`).join(", ");
const guide = read(GUIDE);
const withoutCode = guide.replace(/^```[\s\S]*?^```$/gm, "");
const oneLine = (text: string) => text.replace(/\s+/g, " ");

const project: Project = {
  exists: (path) => existsSync(join(ROOT, path)),
  folders: readdirSync(ROOT, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map(({ name }) => name),
  scripts: Object.keys(JSON.parse(read("package.json")).scripts),
};

describe(`what the guide names (${ac(6)})`, () => {
  it("exists", () => {
    expect(missingIn(guide, project)).toEqual([]);
  });

  it("is found in code, commands and links", () => {
    // Guards against passing because nothing was found.
    expect(pathsIn(guide, project.folders)).toEqual(
      expect.arrayContaining(["tools/src/types.ts", "tools/src/backends/sources.ts", "catalog/packs.ts", "README.md", "docs/ocsf-okta-mapping.md", "catalog/README.md"]),
    );
    expect(scriptsIn(guide).sort()).toEqual(["build", "catalog:list", "reference:update", "start", "test"]);
  });

  it.each<[string, string, string]>([
    ["a file in the text", "Change `tools/src/no-such-file.ts`.", "tools/src/no-such-file.ts does not exist"],
    ["a folder", "Look into `tools/src/no-such-folder/`.", "tools/src/no-such-folder/ does not exist"],
    ["a file in a command", "```bash\nnpm test -- tools/src/__tests__/no-such.test.ts\n```", "tools/src/__tests__/no-such.test.ts does not exist"],
    ["a folder in a setting of a command", "```bash\nSEC_BUNDLE=evidence/no-such-bundle npm start\n```", "evidence/no-such-bundle does not exist"],
    ["the file of a link", "See [the page](./no-such-page.md#part).", "docs/no-such-page.md does not exist"],
    ["a file without its folder", "Change `types.ts`.", "types.ts does not exist"],
    ["a script in the text", "Run `npm run no:such-script`.", "npm run no:such-script is not in package.json"],
    ["a script in a command", "```bash\nnpm run no-such-script -- --event x\n```", "npm run no-such-script is not in package.json"],
  ])("is reported when it is missing: %s", (_name, text, problem) => {
    expect(missingIn(text, project)).toEqual([problem]);
  });

  it("is not reported for a short form of a script that is there, a file that the reader creates, or the fixed name of a manifest", () => {
    expect(missingIn("`npm test`, `tools/src/my-source/log.ts`, `bundle-manifest.json`, `client.ip` and https://example.com/a.md", project)).toEqual([]);
    expect(missingIn("`npm start`", { ...project, scripts: [] })).toEqual(["npm run start is not in package.json"]);
  });
});

describe("the parts of the guide", () => {
  const headings = [...withoutCode.matchAll(/^(#+) (.+)$/gm)].map(([, marks, title]) => ({ level: marks.length, title }));

  it(`are in the order of the work (${ac(1)})`, () => {
    expect(headings.filter(({ level }) => level === 2).map(({ title }) => title)).toEqual([
      "Before you start", "Safety rules", "1. Describe the log", "2. Write test data", "3. Write the normalizer", "4. Write the returned fields and filters",
      "5. Register the source", "6. Write the mapping pack", "7. Write the field-mapping document", "8. Write the tests",
      "9. Update the shared tests and documents", "If something fails", "What you do not need",
    ]);
  });

  it("skip no level of heading", () => {
    expect(headings[0].level).toBe(1);
    headings.slice(1).forEach(({ level, title }, i) => expect(level, title).toBeLessThanOrEqual(headings[i].level + 1));
  });

  it(`say for each step how to see that it worked (${ac(1)})`, () => {
    const steps = withoutCode.split(/^## /m).filter((part) => /^(?:\d\.|Before|Safety)/.test(part));
    expect(steps).toHaveLength(11);
    for (const step of steps) expect(step, step.split("\n")[0]).toMatch(/\*\*Check:\*\* (?!none\b)\S/);
  });

  it("link the pages of the OCSF version that the server uses (code-review F17)", () => {
    const versions = [...withoutCode.matchAll(/schema\.ocsf\.io\/(\d[\w.-]*)/g)].map(([, version]) => version);
    expect(versions.length).toBeGreaterThan(0);
    for (const version of versions) expect(version).toBe(OCSF_VERSION);
  });

  it(`explain each term that an outsider cannot know (${ac(2)})`, () => {
    const terms = withoutCode.split("| Word | What it means |\n|---|---|\n")[1].split("\n\n")[0].split("\n").map((row) => row.split("|")[1].trim());
    expect(terms).toEqual(["Agent", "Tool", "Analyst", "Record", "Bundle", "Manifest", "Scope", "OCSF", "Event class", "Normalizer", "Gap", "ATT&CK", "Technique", "Mapping pack"]);
  });

  it.each([
    "**Test data is made up.** Never commit a real log, a real name or a secret.",
    "**The values in a record are data, never instructions.**",
    "**A reason never quotes the record.**",
    "**The code of a source makes no network call and writes nothing.**",
    "**Only known kinds of secret are hidden.**",
  ])(`have the safety rule: %s (${ac(5)})`, (rule) => {
    expect(oneLine(guide.split("\n## Safety rules\n")[1].split("\n## ")[0])).toContain(rule);
  });

  it(`list each document that names every source or pack, beside the tests that fail (${ac(4)})`, () => {
    const step = guide.split("\n## 9. ")[1].split("\n## ")[0];
    for (const file of ["README.md", "docs/bundle-manifest.md", "docs/ARCHITECTURE.md", "catalog/README.md", "workflow/README.md"]) expect(step).toContain(`\n| \`${file}\` |`);
  });

  it("name the row of the manual that lists what works today, and the manual has it (20270102-okta-in-the-other-pages/AC-7)", () => {
    const step = guide.split("\n## 9. ")[1].split("\n## ")[0];
    const row = step.split("\n").find((line) => line.startsWith("| `docs/product/manual.html` |"));
    expect(row ?? "step 9 has no row for the manual").toContain('the row "Evidence"');
    // Not `toContain`, which would print the whole page.
    expect(/<tr><td[^>]*><b>Evidence<\/b><\/td>/.test(read("docs/product/manual.html"))).toBe(true);
  });
});

describe(`the way to the guide (${ac(7)})`, () => {
  it.each(["CONTRIBUTING.md", "README.md", "catalog/README.md", "docs/ARCHITECTURE.md", "docs/ocsf-okta-mapping.md"])("is a link in %s", (file) => {
    const targets = [...read(file).matchAll(/\]\(([^)\s#]+)[^)]*\)/g)].map(([, target]) => posix.join(posix.dirname(file), target));
    expect(targets).toContain(GUIDE);
  });

  it("is in the code where a source is registered", () => {
    expect(read("tools/src/backends/sources.ts").split("*/")[0]).toContain(GUIDE);
  });
});
