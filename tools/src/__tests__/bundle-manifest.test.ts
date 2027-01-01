/**
 * What a manifest may say, and where its paths may lead.
 *
 * Verifies: 20261227-bundle-manifest/AC-1, 20261227-bundle-manifest/AC-4, 20261227-bundle-manifest/AC-5
 */

import { afterAll, describe, expect, it } from "vitest";
import { chmodSync, linkSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EvidenceError } from "../backends/load-errors.js";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { MANIFEST_FILE, placeInside, readManifest } from "../bundle-manifest.js";
import { SCOPED_SOURCES, SCOPE_TYPES } from "../types.js";
import { listed, manifestOf, writeBundle } from "./manifest-evidence.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-bundle-manifest/AC-${n}`).join(", ");
const isRoot = process.getuid?.() === 0;

const folders: string[] = [];
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));
const folderWith = (...args: Parameters<typeof writeBundle>): string => {
  const folder = writeBundle(...args);
  folders.push(folder);
  return folder;
};
const outside = mkdtempSync(join(tmpdir(), "outside-"));
folders.push(outside);
writeFileSync(join(outside, "secret.jsonl"), "{}");

/** The message for a manifest, which must be an EvidenceError and never hold the folder. */
function problemIn(folder: string): string {
  try {
    readManifest(folder);
  } catch (error) {
    expect(error).toBeInstanceOf(EvidenceError);
    const { message } = error as Error;
    for (const path of [folder, realpathSync(folder), outside]) expect(message).not.toContain(path);
    return message;
  }
  throw new Error("The manifest was accepted.");
}
const problemOf = (manifest: unknown, files: Record<string, string> = {}) => problemIn(folderWith(files, manifest));
const A = listed("a.jsonl", "dns");

describe("a manifest", () => {
  it(`is read as it is written (${ac(1)})`, () => {
    const files = [
      listed("aws/trail.jsonl", "cloudTrail", { type: "account", id: "111122223333" }),
      listed("sso/Events of May.log", "dns", { type: "tenant", id: "example-org" }),
      listed("s3", "s3Access"),
    ];
    expect(readManifest(folderWith({}, manifestOf(...files)))).toEqual(files);
    // A byte order mark, as some editors write it.
    expect(readManifest(folderWith({}, `\uFEFF${JSON.stringify(manifestOf(A))}\n`))).toEqual([A]);
  });

  it(`can have every source name and every type of scope (${ac(1)})`, () => {
    const files = SCOPED_SOURCES.map((source, i) => listed(`${i}`, source));
    expect(readManifest(folderWith({}, manifestOf(...files)))).toEqual(files);
    const scopes = SCOPE_TYPES.map((type) => listed(type, "dns", { type, id: "x" }));
    expect(readManifest(folderWith({}, manifestOf(...scopes)))).toEqual(scopes);
  });

  it(`is not there in a folder without one (${ac(1)})`, () => {
    expect(readManifest(folderWith({ "manifest.json": "{" }))).toBeUndefined();
  });

  it(`stops the backend when it is wrong, also when the fixed names are there (${ac(4)})`, () => {
    const folder = folderWith({ "cloudtrail-mgmt.jsonl": "{}" }, "{");
    expect(() => new LocalBundleBackend(folder)).toThrow(`${MANIFEST_FILE}: this is not valid JSON.`);
  });
});

describe("a manifest that is refused", () => {
  const entry = (more: object) => manifestOf(A, { ...listed("b.jsonl", "dns"), ...more });
  const B = `${MANIFEST_FILE}, files[1] ("b.jsonl"): `;
  const SCOPE_ID = "the ID of the scope must be text of 1 to 256 characters, without blanks at its ends.";

  it.each<[string, unknown, string]>([
    ["no JSON", "{", "this is not valid JSON."],
    ["empty text", "", "this is not valid JSON."],
    ["a list", [], "this is not a JSON object."],
    ["null", "null", "this is not a JSON object."],
    ["no version", { files: [A] }, '"version" must be 1.'],
    ["a later version with other fields", { version: 2, sources: [] }, '"version" must be 1.'],
    ["a version as text", { version: "1", files: [A] }, '"version" must be 1.'],
    ["no files", { version: 1 }, 'the field "files" is missing.'],
    ["another field", { version: 1, files: [A], notes: "x" }, 'the field "notes" is not known.'],
    ["a field with a long name", { version: 1, files: [A], ["n".repeat(65)]: 1 }, "a field is not known."],
    ["files that are no list", { version: 1, files: {} }, '"files" must be a list of 1 to 500 files.'],
    ["an empty list", manifestOf(), '"files" must be a list of 1 to 500 files.'],
    ["too many files", manifestOf(...Array.from({ length: 501 }, (_, i) => listed(`${i}`, "dns"))), '"files" must be a list of 1 to 500 files.'],
    ["a version that is written twice", '{"version":2,"version":1,"files":[]}', "a field is written twice."],
    ["a field that every object has", '{"version":1,"files":[],"__proto__":{}}', 'the field "__proto__" is not known.'],
    ["files that are written twice", '{"version":1,"files":[],"files":[]}', "a field is written twice."],
  ])(`with %s (${ac(4)})`, (_what, manifest, message) => {
    expect(problemOf(manifest)).toContain(`${MANIFEST_FILE}: ${message}`);
  });

  it.each<[string, unknown, string]>([
    ["an entry that is no object", manifestOf(A, "b.jsonl"), `${MANIFEST_FILE}, files[1]: the entry must be an object.`],
    ["no path", manifestOf(A, { source: "dns", scope: "unknown" }), `${MANIFEST_FILE}, files[1]: the field "path" is missing.`],
    ["no source", manifestOf(A, { path: "b.jsonl", scope: "unknown" }), `${B}the field "source" is missing.`],
    ["no scope", manifestOf(A, { path: "b.jsonl", source: "dns" }), `${B}the field "scope" is missing.`],
    ["a misspelled field", entry({ scopes: "unknown" }), `${B}the field "scopes" is not known. The fields are "path", "source", "scope".`],
    ["an unknown source", entry({ source: "noSuchSource" }), `${B}the source must be one of ${SCOPED_SOURCES.join(", ")}.`],
    ["a source in another letter case", entry({ source: "DNS" }), `${B}the source must be one of`],
    ["a source that every object has", entry({ source: "constructor" }), `${B}the source must be one of`],
    ["a scope that is null", entry({ scope: null }), `${B}the scope must be "unknown", or an object with a type and an ID.`],
    ["a scope as in the settings", entry({ scope: "account:1" }), `${B}the scope must be "unknown"`],
    ["a scope without an ID", entry({ scope: { type: "account" } }), `${B}in the scope, the field "id" is missing.`],
    ["a scope with another field", entry({ scope: { type: "account", id: "1", name: "x" } }), `${B}in the scope, the field "name" is not known.`],
    ["an unknown type of scope", entry({ scope: { type: "region", id: "1" } }), `${B}the type of the scope must be one of ${SCOPE_TYPES.join(", ")}.`],
    ["an ID that is a number", entry({ scope: { type: "account", id: 1 } }), `${B}${SCOPE_ID}`],
    ["an empty ID", entry({ scope: { type: "account", id: "" } }), `${B}${SCOPE_ID}`],
    ["an ID with a blank at its end", entry({ scope: { type: "account", id: "1 " } }), `${B}${SCOPE_ID}`],
    ["an ID with a line break (code-review F2)", entry({ scope: { type: "account", id: "1\n2" } }), `${B}the ID of the scope holds a character that is not shown, such as a line break.`],
    ["an ID that is too long", entry({ scope: { type: "account", id: "1".repeat(257) } }), `${B}${SCOPE_ID}`],
    ["a field written twice in an entry", `{"version":1,"files":[${JSON.stringify(A)},{"path":"b","path":"c","source":"dns","scope":"unknown"}]}`, `${MANIFEST_FILE}, files[1]: a field is written twice.`],
    ["a field written twice in a scope", '{"version":1,"files":[{"path":"b","source":"dns","scope":{"type":"account","id":"1","id":"2"}}]}', `${MANIFEST_FILE}, files[0]: a field is written twice.`],
  ])(`with an entry that has %s (${ac(4)})`, (_what, manifest, message) => {
    expect(problemOf(manifest)).toContain(message);
  });

  it(`when it is no file, too large, or cannot be read (${ac(4)})`, () => {
    const folder = folderWith({});
    mkdirSync(join(folder, MANIFEST_FILE));
    expect(problemIn(folder)).toBe(`${MANIFEST_FILE} is not a file.`);
    expect(problemOf(`${JSON.stringify(manifestOf(A))}${" ".repeat(1024 * 1024)}`)).toBe(`${MANIFEST_FILE} is larger than 1 MiB.`);
    const link = folderWith({});
    symlinkSync("gone.json", join(link, MANIFEST_FILE));
    expect(problemIn(link)).toBe(`${MANIFEST_FILE} could not be opened or read (ENOENT).`);
    if (isRoot) return;
    const locked = folderWith({}, manifestOf(A));
    chmodSync(join(locked, MANIFEST_FILE), 0o000);
    expect(problemIn(locked)).toBe(`${MANIFEST_FILE} could not be opened or read (EACCES).`);
    // Nothing says whether there is one.
    const closed = folderWith({});
    chmodSync(closed, 0o600);
    try {
      expect(problemIn(closed)).toBe(`${MANIFEST_FILE} could not be opened or read (EACCES).`);
    } finally {
      chmodSync(closed, 0o700);
    }
  });

  it(`when it is a link that leads outside (${ac(5)})`, () => {
    writeFileSync(join(outside, "manifest.json"), JSON.stringify(manifestOf(A)));
    const folder = folderWith({});
    symlinkSync(join(outside, "manifest.json"), join(folder, MANIFEST_FILE));
    expect(problemIn(folder)).toBe(`${MANIFEST_FILE}: the path leads outside the bundle folder.`);
  });
});

describe("a path in the manifest", () => {
  it.each<[string, unknown, string]>([
    ["is a number", 7, "the path must be text of 1 to 255 characters."],
    ["is empty", "", "the path must be text of 1 to 255 characters."],
    ["is too long", "a".repeat(256), "the path must be text of 1 to 255 characters."],
    ["is absolute", "/etc/hosts", "the path must not be absolute."],
    ["leads up", "../a.jsonl", 'the path must not contain "..".'],
    ["leads up later", "a/../../b", 'the path must not contain "..".'],
    ["leads up and back", "a/../b", 'the path must not contain "..".'],
    ["has a backslash", "..\\a", "the path holds a backslash, or a character that is not shown."],
    ["has a control character", "a\nb", "the path holds a backslash, or a character that is not shown."],
    ["has a zero byte", "a\0b", "the path holds a backslash, or a character that is not shown."],
    ["turns the direction of the text (code-review F2)", "a\u202Eb.jsonl", "the path holds a backslash, or a character that is not shown."],
    ["has a line separator (code-review F2)", "a\u2028b.jsonl", "the path holds a backslash, or a character that is not shown."],
    ["has an empty part", "a//b", "the path must not have an empty part"],
    ["ends with a slash", "a/", "the path must not have an empty part"],
    ["has the part .", "./a", "the path must not have an empty part"],
  ])(`is refused, and not repeated, when it %s (${ac(5)})`, (_what, path, message) => {
    const problem = problemOf(manifestOf({ path, source: "dns", scope: "unknown" }));
    expect(problem).toContain(`${MANIFEST_FILE}, files[0]: ${message}`);
    if (typeof path === "string" && path.length > 3) expect(problem).not.toContain(path);
  });

  /** Makes links in a folder: name -> target. */
  const withLinks = (links: Record<string, string>, path: string, files: Record<string, string> = {}): string => {
    const folder = folderWith({ "in/side.jsonl": "{}", ...files }, manifestOf(listed(path, "dns")));
    for (const [name, target] of Object.entries(links)) symlinkSync(target, join(folder, name));
    return folder;
  };

  it.each<[string, Record<string, string>, string]>([
    ["a link to a file outside", { "a.jsonl": join(outside, "secret.jsonl") }, "a.jsonl"],
    ["a link to a folder outside", { out: outside }, "out/secret.jsonl"],
    ["a link to the folder above", { up: ".." }, "up/x"],
    ["a link to nothing outside", { "a.jsonl": join(outside, "gone.jsonl") }, "a.jsonl"],
    ["nothing in a folder outside", { out: outside }, "out/gone/gone.jsonl"],
    ["a chain of links", { a: "b", b: "c", c: outside }, "a/secret.jsonl"],
    ["a chain of links to nothing", { a: "b", b: join(outside, "gone") }, "a"],
    ["a link that leads up through a folder that is not there", { a: "gone/../../x" }, "a"],
    ["a link that leads up from where another one led", { deep: "in", a: "deep/../../x" }, "a"],
    ["the bundle folder itself", { self: "." }, "self"],
  ])(`is refused when it leads outside by %s (${ac(5)})`, (_what, links, path) => {
    expect(problemIn(withLinks(links, path))).toBe(`${MANIFEST_FILE}, files[0] (${JSON.stringify(path)}): the path leads outside the bundle folder.`);
  });

  it.each<[string, Record<string, string>, string, string]>([
    ["a link to a file", { "a.jsonl": "in/side.jsonl" }, "a.jsonl", "in/side.jsonl"],
    ["a link to a folder", { a: "in" }, "a/side.jsonl", "in/side.jsonl"],
    ["a chain of links", { a: "b", b: "in" }, "a/side.jsonl", "in/side.jsonl"],
    ["a link that goes up and back", { a: "in/../in/side.jsonl" }, "a", "in/side.jsonl"],
    ["a link to nothing", { a: "in/gone.jsonl" }, "a", "in/gone.jsonl"],
    ["no link", {}, "in/gone.jsonl", "in/gone.jsonl"],
  ])(`may lead to another place inside by %s (${ac(5)})`, (_what, links, path, place) => {
    const folder = withLinks(links, path);
    expect(readManifest(folder)).toHaveLength(1);
    expect(placeInside(folder, path)).toBe(join(realpathSync(folder), place));
  });

  it(`may be given through a bundle folder that is a link, and an absolute link may lead into it (${ac(5)})`, () => {
    const folder = folderWith({ "in/side.jsonl": "{}" }, manifestOf(listed("a", "dns")));
    symlinkSync(join(folder, "in/side.jsonl"), join(folder, "a"));
    const link = join(outside, "bundle");
    symlinkSync(folder, link);
    expect(placeInside(link, "a")).toBe(realpathSync(join(folder, "in/side.jsonl")));
    expect(readManifest(link)).toHaveLength(1);
  });

  it(`is refused in a folder whose name only starts like that of the bundle (${ac(5)})`, () => {
    const folder = folderWith({}, manifestOf(listed("a", "dns")));
    const twin = `${folder}-twin`;
    folders.push(twin);
    mkdirSync(twin);
    symlinkSync(join(twin, "x"), join(folder, "a"));
    expect(problemIn(folder)).toContain("leads outside the bundle folder");
  });

  it(`does not stop the start when nothing says where it leads (${ac(5)})`, () => {
    const loop = withLinks({ a: "b", b: "a" }, "a");
    expect(readManifest(loop)).toHaveLength(1);
    expect(() => placeInside(loop, "a")).toThrow("too many links");
    expect(readManifest(withLinks({}, "in/side.jsonl/x"))).toHaveLength(1);
  });
});

describe("a file that is listed twice", () => {
  const same = (i: number, path: string, first: string) => `${MANIFEST_FILE}, files[${i}] ("${path}"): this is the same file as files[0] ("${first}").`;

  it(`is refused by its path, also when it is not there (${ac(4)})`, () => {
    for (const files of [{}, { "a.jsonl": "" }] as Record<string, string>[]) {
      expect(problemOf(manifestOf(A, listed("b", "dns"), listed("a.jsonl", "cloudTrail")), files)).toBe(same(2, "a.jsonl", "a.jsonl"));
    }
  });

  it(`is refused by a link, a second name or another letter case (${ac(4)})`, () => {
    const folder = folderWith({ "a.jsonl": "" }, manifestOf(A, listed("b.jsonl", "dns")));
    symlinkSync("a.jsonl", join(folder, "b.jsonl"));
    expect(problemIn(folder)).toBe(same(1, "b.jsonl", "a.jsonl"));
    const second = folderWith({ "a.jsonl": "" }, manifestOf(A, listed("b.jsonl", "dns")));
    linkSync(join(second, "a.jsonl"), join(second, "b.jsonl"));
    expect(problemIn(second)).toBe(same(1, "b.jsonl", "a.jsonl"));
    const missing = folderWith({}, manifestOf(A, listed("b.jsonl", "dns")));
    symlinkSync("a.jsonl", join(missing, "b.jsonl"));
    expect(problemIn(missing)).toBe(same(1, "b.jsonl", "a.jsonl"));
  });

  it(`is no file with the same name in another folder, or with the same content (${ac(4)})`, () => {
    const files = [listed("one/a.jsonl", "dns"), listed("two/a.jsonl", "dns")];
    expect(readManifest(folderWith({ "one/a.jsonl": "{}", "two/a.jsonl": "{}" }, manifestOf(...files)))).toEqual(files);
  });
});
