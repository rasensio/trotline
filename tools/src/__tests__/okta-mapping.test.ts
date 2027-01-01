/**
 * docs/ocsf-okta-mapping.md says what the code does, and its paths are those of the OCSF schema.
 *
 * Verifies: 20261227-okta-source/AC-15, 20261227-okta-source/AC-16, 20261227-okta-source/AC-17
 */

import { afterAll, describe, expect, it } from "vitest";
import { existsSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { OKTA_FIELDS } from "../backends/okta-shape.js";
import { normalizeRecord } from "../normalizer.js";
import { EVENT_TYPES } from "../okta/event-types.js";
import { oktaSystemLog } from "../okta/system-log.js";
import { withServer } from "./ask.js";
import type { Json } from "./aws-convert.js";
import { ROOT, reachedFrom, read } from "./imports.js";
import { writeBundle } from "./manifest-evidence.js";
import { storedSchema } from "./ocsf/validate.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-okta-source/AC-${n}`).join(", ");
const DOCUMENT = "docs/ocsf-okta-mapping.md";
const text = read(DOCUMENT);
const oneLine = text.replace(/\s+/g, " ");
const schema = storedSchema();
const CLASSES = ["3002", "3007", "3008", "6003"];
const events = read("tools/src/__tests__/fixtures/okta-system-log/events.jsonl").trimEnd().split("\n").map((line) => JSON.parse(line) as Json);

const folders: string[] = [];
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));

/** The rows of the one table with these headings. */
function table(...headings: string[]): string[][] {
  const header = `\n| ${headings.join(" | ")} |\n`;
  expect(text.split(header), headings.join()).toHaveLength(2);
  const rows = text.slice(text.indexOf(header)).split("\n\n")[0].trim().split("\n");
  return rows.slice(2).map((row) => row.split("|").slice(1, -1).map((cell) => cell.trim()));
}
const codes = (cell: string) => [...cell.matchAll(/`([^`]+)`/g)].map(([, name]) => name);
const classesOf = (cell: string) => (cell === "All" ? CLASSES : cell.split(", ").filter(Boolean));

const fields = table("Okta field", "OCSF path", "Classes", "Notes").map(([name, paths, classes, notes]) => ({
  name: codes(name)[0], paths: paths === "None" ? [] : codes(paths), isNone: paths === "None", classes: classesOf(classes), notes,
}));
const fixed = table("OCSF path", "Classes", "Value").map(([paths, classes]) => ({ paths: codes(paths), classes: classesOf(classes) }));
const expected = table("Path", "Classes", "When").map(([paths, classes, when]) => ({ paths: codes(paths), classes: classesOf(classes), when }));

/** Whether the schema has this path in the class, with [] exactly where there is a list. */
function isInSchema(classUid: string, path: string): boolean {
  let shape: { attributes: Record<string, { type: string; is_array?: boolean }> } | undefined = schema.classes[classUid];
  return path.split(".").every((part) => {
    const attribute = shape?.attributes[part.replace("[]", "")];
    shape = attribute && schema.objects[attribute.type];
    return attribute !== undefined && Boolean(attribute.is_array) === part.endsWith("[]");
  });
}

/** The paths of all values, with [] for a list. Null is a value too: the record has the field. */
function pathsIn(value: unknown, path = ""): string[] {
  if (Array.isArray(value)) return value.length === 0 ? [path] : value.flatMap((item) => pathsIn(item, `${path}[]`));
  if (typeof value !== "object" || value === null) return [path];
  return Object.entries(value).flatMap(([name, inner]) => pathsIn(inner, path ? `${path}.${name}` : name));
}

const convert = (record: Json) => {
  const result = normalizeRecord(oktaSystemLog, JSON.stringify(record), { scope: { type: "tenant", id: "example-org" } });
  if (result.outcome !== "converted") throw new Error(result.reason);
  return result.events[0];
};

describe("the event types", () => {
  const names = (classUid: number) => schema.classes[String(classUid)].attributes.activity_id.names!;
  const CAPTIONS: Record<string, string> = { "3002": "Authentication", "3007": "User Management", "3008": "Role Management", "6003": "API Activity" };

  it(`are those of the code, with their class and activity (${ac(2, 15)})`, () => {
    const inDocument = table("Event type", "OCSF class", "Activity").flatMap(([types, eventClass, activity]) => codes(types).map((type) => `${type}: ${eventClass}, ${activity}`));
    const inCode = [...EVENT_TYPES].map(([type, { class_uid, activity_id, activity_name }]) => {
      const own = activity_name ? `: ${activity_name}` : "";
      return `${type}: ${CAPTIONS[class_uid]} (${class_uid}), ${names(class_uid)[activity_id]} (${activity_id})${own}`;
    });
    expect(inDocument.sort()).toEqual(inCode.sort());
  });
});

describe("the fields", () => {
  it(`have only paths that the schema has for the class (${ac(15)})`, () => {
    expect(["user.nope", "resources.uid", "user[].uid"].map((path) => isInSchema("3007", path))).toEqual([false, false, false]);
    const named = [...fields, ...fixed, ...expected].flatMap(({ paths, classes }) => paths.flatMap((path) => classes.map((classUid) => ({ classUid, path }))));
    expect(named.length).toBeGreaterThan(100);
    expect(named.filter(({ classUid, path }) => !isInSchema(classUid, path))).toEqual([]);
  });

  it(`have a path, or a reason for having none (${ac(15)})`, () => {
    for (const { name, paths, isNone, classes, notes } of fields) {
      if (isNone) expect(notes.length, name).toBeGreaterThan(10);
      else expect([paths.length > 0, classes.length > 0], name).toEqual([true, true]);
    }
  });

  /** A row covers all that is inside its field. Null can stand where an object would be. */
  const isCovered = (path: string) =>
    fields.some(({ name }) => path === name || path.startsWith(`${name}.`) || path.startsWith(`${name}[`) || name.startsWith(`${path}.`) || name.startsWith(`${path}[`));

  it(`have a row for each field of the test records, and for no other (${ac(15)})`, () => {
    expect(isCovered("client.nope")).toBe(false);
    const inRecords = [...new Set(events.flatMap((event) => pathsIn(event)))];
    expect(inRecords.filter((path) => !isCovered(path))).toEqual([]);
    // One record has every field that Okta documents.
    const unused = fields.filter(({ name }) => !inRecords.some((path) => path === name || path.startsWith(`${name}.`) || path.startsWith(`${name}[`)));
    expect(unused.map(({ name }) => name)).toEqual([]);
    expect([...new Set(fields.map(({ name }) => name.split(/[.[]/)[0]))].sort()).toEqual(OKTA_FIELDS.split(" "));
  });

  it(`go where the code puts them, and nowhere else (${ac(2, 15)})`, () => {
    const full = events.find(({ debugContext }) => debugContext)!;
    const more = [
      { type: "AppInstance", id: "example-app-1", displayName: "Example Payroll" }, { type: "CUSTOM_ROLE", id: "example-role-1", displayName: "Example Role" },
    ];
    for (const classUid of CLASSES) {
      const found = new Set<string>();
      for (const [eventType, kind] of EVENT_TYPES) {
        if (String(kind.class_uid) !== classUid) continue;
        for (const change of [{}, { severity: "WARN", outcome: { result: "CHALLENGE", reason: "x" }, authenticationContext: { externalSessionId: "s", credentialType: "IWA" } }]) {
          for (const path of pathsIn(convert({ ...full, target: [...full.target, ...more], ...change, eventType }).event)) found.add(path);
        }
      }
      const documented = new Set([...fields, ...fixed].filter(({ classes }) => classes.includes(classUid)).flatMap(({ paths }) => paths));
      expect([...found].sort(), classUid).toEqual([...documented].sort());
    }
  });

  it(`that are expected are listed as missing in an empty record (${ac(5, 15)})`, () => {
    for (const [eventType, { class_uid }] of EVENT_TYPES) {
      const result = normalizeRecord(oktaSystemLog, JSON.stringify({ eventType, published: "2026-01-15T10:00:00Z" }), { scope: "unknown" });
      if (result.outcome !== "converted") throw new Error(result.reason);
      const documented = expected
        .filter(({ classes, when }) => classes.includes(String(class_uid)) && (codes(when).length === 0 || codes(when).includes(eventType)))
        .flatMap(({ paths }) => paths);
      expect([...result.events[0].missing].sort(), eventType).toEqual(documented.sort());
    }
  });
});

describe("the results", () => {
  it(`are those of the code (${ac(3, 15)})`, () => {
    const numbers: Record<string, number> = {};
    for (const [results, status] of table("Okta `outcome.result`", "OCSF `status_id`")) for (const result of codes(results)) numbers[result] = Number(/\((\d+)\)/.exec(status)![1]);
    expect(Object.keys(numbers)).toHaveLength(7);
    for (const [result, number] of Object.entries(numbers)) expect(convert({ ...events[0], outcome: { result } }).event.status_id, result).toBe(number);
  });
});

describe("what the document says about a file", () => {
  it(`has an example that loads one record per line (${ac(7, 16)})`, async () => {
    const manifest = JSON.parse(/```json\n([\s\S]*?)```/.exec(text)![1]);
    const [{ path }] = manifest.files;
    const ask = async (content: string) => {
      const folder = writeBundle({ [path]: content }, manifest);
      folders.push(folder);
      const { sources } = await withServer(new LocalBundleBackend(folder), async (send) => JSON.parse(await send("list_sources")) as Json);
      return sources.find(({ source }: Json) => source === "okta");
    };
    expect(await ask(events.map((event) => JSON.stringify(event)).join("\n"))).toMatchObject({ state: "available", events: events.length, notParsed: 0 });
    // As an export is before it is turned into lines.
    for (const list of [JSON.stringify(events), JSON.stringify(events, null, 2)]) expect(await ask(list)).toMatchObject({ events: 0, notParsed: expect.any(Number) });
    expect(text).toContain("jq -c '.[]'");
  });

  it(`says what the rules follow, and that no real export was tried (${ac(16)})`, () => {
    expect(oneLine).toContain("**No real export was tried.** The rules follow Okta's public documentation");
    expect(oneLine).toContain("A token in a format of Okta's own is not recognized.");
  });

  it("names every returned field", async () => {
    const folder = writeBundle({ "o.jsonl": JSON.stringify(events[0]) }, { version: 1, files: [{ path: "o.jsonl", source: "okta", scope: "unknown" }] });
    folders.push(folder);
    const { events: [event] } = await withServer(new LocalBundleBackend(folder), async (send) => JSON.parse(await send("evidence_search")) as Json);
    const shared = ["scope", "scopeStatus", "class", "source", "original", "notProvided", "notReadable", "notShown", "notShownMore", "secretsNotShown"];
    const returned = Object.keys(event).filter((name) => !shared.includes(name));
    expect(table("Returned field", "Okta field", "Notes").map(([name]) => codes(name)[0]).sort()).toEqual(returned.sort());
  });

  it("has only links that lead somewhere", () => {
    const links = [...text.matchAll(/\]\((\.[^)#]+)[^)]*\)/g)].map(([, link]) => link);
    expect(links.length).toBeGreaterThan(1);
    for (const link of links) expect(existsSync(join(ROOT, dirname(DOCUMENT), link)), link).toBe(true);
  });
});

describe("the design faults", () => {
  /** Written by hand. The testing phase compares it with the files that the branch changed. */
  const FILES = [
    "README.md",
    "catalog/README.md",
    "docs/ARCHITECTURE.md",
    "docs/bundle-manifest.md",
    "evaluation/README.md",
    "evaluation/__tests__/before-bundle-manifest.test.ts",
    "evaluation/reference-results/demo-incident/list_sources/all.json",
    "evaluation/reference-results/sample-incident/list_sources/all.json",
    "tools/src/__tests__/bundle-manifest-docs.test.ts",
    "tools/src/__tests__/bundle-manifest.test.ts",
    "tools/src/__tests__/filter-values.test.ts",
    "tools/src/__tests__/guidance-for-sources.test.ts",
    "tools/src/__tests__/hide-answers.test.ts",
    "tools/src/__tests__/list-sources.test.ts",
    "tools/src/__tests__/manifest-loading.test.ts",
    "tools/src/__tests__/start-server.test.ts",
  ];

  it(`name each file that is not the source's own, with why and what (${ac(17)})`, () => {
    const rows = table("File", "Why it had to change", "What changed");
    expect(rows.map(([file]) => codes(file)[0]).sort()).toEqual(FILES);
    for (const [file, why, what] of rows) {
      expect(existsSync(join(ROOT, codes(file)[0])), file).toBe(true);
      expect(Math.min(why.length, what.length), file).toBeGreaterThan(10);
    }
  });

  it("are followed by the AWS files that the code for Okta loads (code-review F2, F8)", () => {
    const ties = text.split("### Ties that needed no change")[1].split("\n- ").find((tie) => tie.includes("`gaps.ts`"))!;
    const loaded = reachedFrom("tools/src/backends/okta-shape.ts").files.filter((file) => file.startsWith("tools/src/aws/"));
    const named = codes(ties).filter((name) => name.endsWith(".ts") && !["event-values.ts", "gaps.ts"].includes(name));
    expect(named.map((name) => `tools/src/aws/${name}`).sort()).toEqual(loaded);
  });
});
