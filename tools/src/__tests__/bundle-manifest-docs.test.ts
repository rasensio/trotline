/**
 * docs/bundle-manifest.md says what the code does: its examples load, and its tables are those of the code.
 *
 * Verifies: 20261227-bundle-manifest/AC-22
 */

import { afterAll, describe, expect, it } from "vitest";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { OCSF_TABLES } from "../backends/ocsf-shape.js";
import { MANIFEST_FILE, readManifest } from "../bundle-manifest.js";
import { OCSF_VERSION } from "../ocsf/version.js";
import { readScopePolicy } from "../scope-policy.js";
import { SCOPED_SOURCES } from "../types.js";
import type { Json } from "./aws-convert.js";
import { withServer } from "./ask.js";
import { ROOT, read } from "./imports.js";
import { writeBundle } from "./manifest-evidence.js";
import { validateEvent } from "./ocsf/validate.js";

const AC = "20261227-bundle-manifest/AC-22";
const DOCUMENT = "docs/bundle-manifest.md";
const text = read(DOCUMENT);
const oneLine = text.replace(/\s+/g, " ");
const folders: string[] = [];
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));

const examples = [...text.matchAll(/```json\n([\s\S]*?)```/g)].map(([, json]) => JSON.parse(json) as Json);
/** The cells of the table with this first heading. */
function table(heading: string): string[][] {
  const rows = text.slice(text.indexOf(`\n| ${heading} |`)).split("\n\n")[0].trim().split("\n");
  return rows.slice(2).map((row) => row.split("|").slice(1, -1).map((cell) => cell.trim()));
}
const inCode = (cell: string) => [...cell.matchAll(/`([^`]+)`/g)].map(([, name]) => name);

/** The files of the example, each with one record. */
const FILES: Record<string, string> = {
  "aws/trail.jsonl": readFileSync(join(ROOT, "evidence/sample-incident/cloudtrail-mgmt.jsonl"), "utf8").split("\n")[0],
  "aws/s3-january.jsonl": readFileSync(join(ROOT, "evidence/sample-incident/s3-access.jsonl"), "utf8").split("\n")[0],
  "aws/s3-february.jsonl": readFileSync(join(ROOT, "evidence/sample-incident/s3-access.jsonl"), "utf8").split("\n")[1],
  "sso/events.jsonl": JSON.stringify(examples[1]),
  "sensor/events.jsonl": JSON.stringify({ ...examples[1], metadata: { ...examples[1].metadata, tenant_uid: undefined } }),
};

describe(`the document about the manifest (${AC})`, () => {
  it("has an example that loads as it says", async () => {
    const folder = writeBundle(FILES, examples[0]);
    folders.push(folder);
    expect(readManifest(folder)).toHaveLength(5);
    const policy = readScopePolicy("tenant:example-org,account:111122223333");
    const [listed, found] = await withServer(
      new LocalBundleBackend(folder),
      async (send) => [JSON.parse(await send("list_sources", {})), JSON.parse(await send("evidence_search", {}))] as Json[],
      policy,
    );
    const states = Object.fromEntries(listed.sources.map(({ source, state, events }: Json) => [source, [state, events]]));
    expect(states).toMatchObject({ cloudTrail: ["available", 1], s3Access: ["available", 2], ocsf: ["available", 2] });
    const scopes = found.events.map(({ source, scopeStatus }: Json) => `${source} ${scopeStatus}`).sort();
    expect(scopes).toEqual(["cloudTrail inScope", "ocsf blocked", "ocsf inScope", "s3Access inScope", "s3Access inScope"]);
  });

  it("has an example of an event that is valid", () => {
    expect(validateEvent({ ...examples[1], metadata: { profiles: [], ...examples[1].metadata } })).toEqual([]);
    expect(examples).toHaveLength(2);
    expect(oneLine).toContain(`Only version ${OCSF_VERSION} is accepted.`);
  });

  it("names every source and no other", () => {
    expect(table("Source").map(([name]) => inCode(name)[0]).sort()).toEqual([...SCOPED_SOURCES].sort());
  });

  it("gives the places of every returned field, in their order", () => {
    const inCodeTables = OCSF_TABLES.flatMap(({ classes, fields }) =>
      Object.entries(fields).flatMap(([name, { from }]) => classes.map((number) => `${number} ${name}: ${from.map((path) => path.join(".")).join(", ")}`)),
    );
    const inDocument = table("Returned fields").flatMap(([names, classes, places]) =>
      inCode(names).flatMap((name) => classes.split(", ").map((number) => `${number} ${name}: ${inCode(places).join(", ")}`)),
    );
    expect(inDocument.length).toBeGreaterThan(50);
    expect([...new Set(inDocument)].sort()).toEqual([...new Set(inCodeTables)].sort());
    expect(table("Number").map(([number]) => Number(number)).sort()).toEqual([...new Set(OCSF_TABLES.flatMap(({ classes }) => classes))].sort());
  });

  it("shows a message that the server gives", () => {
    const wrong = structuredClone(examples[0]);
    wrong.files[3].source = "noSuchSource";
    const folder = writeBundle({}, wrong);
    folders.push(folder);
    const shown = /```text\n(.*?) …\n```/.exec(text)![1];
    expect(() => readManifest(folder)).toThrow(shown);
  });

  it.each(["absentFiles", "notListedFiles", "scopeFromManifest", "notLoaded", "notParsed", "unknownKind", "noUsableTime"])("explains %s", (name) => {
    expect(text).toContain(`\`${name}\``);
  });

  it("is linked from the README, and every link in it leads somewhere", () => {
    for (const file of ["README.md", "docs/ARCHITECTURE.md", "workflow/README.md", "adapters/claude-code/README.md"]) {
      expect(read(file), file).toMatch(/\]\([^)]*bundle-manifest\.md[^)]*\)/);
    }
    expect(read("README.md")).toContain(MANIFEST_FILE);
    for (const [, link] of text.matchAll(/\]\(([^)#]+)[^)]*\)/g)) expect(existsSync(join(ROOT, dirname(DOCUMENT), link)), link).toBe(true);
  });

  it("is matched by the prompt that the agent gets", () => {
    for (const file of ["workflow/system-prompt.md", "adapters/claude-code/prompt.md"]) {
      for (const name of ["notLoaded", "notListedFiles", "scopeFromManifest"]) expect(read(file), `${file}: ${name}`).toContain(`\`${name}\``);
    }
  });
});
