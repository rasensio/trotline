import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { OCSF_VERSION } from "../ocsf/version.js";
import { buildSchema, type OcsfSchema } from "./ocsf/build-schema.js";
import { updateOcsf } from "./ocsf/update.js";

type Json = Record<string, unknown>;

const THIRD_PARTY = fileURLToPath(new URL("../../../third_party/ocsf/", import.meta.url));
const COMMIT = "0123456789012345678901234567890123456789";

/** Class name -> category and number within it. */
const CLASSES: Record<string, [string, number]> = {
  api_activity: ["application", 3],
  authentication: ["iam", 2],
  user_management: ["iam", 7],
  role_management: ["iam", 8],
  detection_finding: ["findings", 4],
  dns_activity: ["network", 3],
  network_activity: ["network", 1],
  datastore_activity: ["application", 5],
};

/** A small made-up OCSF source: file path -> content. */
function madeUpSource(): Record<string, Json> {
  const files: Record<string, Json> = {
    "version.json": { version: OCSF_VERSION },
    "categories.json": {
      attributes: {
        iam: { uid: 3, caption: "Identity" },
        application: { uid: 6, caption: "Application" },
        findings: { uid: 2, caption: "Findings" },
        network: { uid: 4, caption: "Network" },
      },
    },
    "dictionary.json": {
      attributes: {
        activity_id: { type: "integer_t", enum: { "0": { caption: "Unknown" }, "99": { caption: "Other" } } },
        category_uid: { type: "integer_t" },
        class_uid: { type: "integer_t" },
        type_uid: { type: "long_t" },
        actor: { type: "actor" },
        color: { type: "string_t", enum: { red: { caption: "Red" } } },
        observables: { type: "observable", is_array: true },
        port: { type: "port_t", observable: 12 },
        time: { type: "timestamp_t" },
        type_id: { type: "integer_t", enum: { "0": { caption: "Unknown" } } },
        unused: { type: "url_t" },
      },
      types: {
        attributes: {
          datetime_t: { type: "string_t", regex: "^\\d{4}" },
          integer_t: {},
          long_t: {},
          port_t: { type: "integer_t", range: [0, 65535], observable: 11 },
          string_t: {},
          timestamp_t: { type: "long_t" },
          url_t: { type: "string_t", observable: 6 },
        },
      },
    },
    "profiles/host.json": {
      name: "host",
      meta: "profile",
      attributes: { actor: { requirement: "optional" }, port: { requirement: "required" } },
    },
    "events/base_event.json": {
      name: "base_event",
      category: "other",
      attributes: {
        $include: ["profiles/host.json"],
        activity_id: { requirement: "required", enum: { "1": { caption: "Base" } } },
        category_uid: { requirement: "required" },
        class_uid: { requirement: "required" },
        type_uid: { requirement: "required" },
        time: { requirement: "required", description: "Not copied" },
      },
      constraints: { at_least_one: ["actor", "port"] },
    },
    "objects/actor.json": { name: "actor", observable: 21, attributes: { color: {}, actor: {} } },
    "objects/observable.json": { name: "observable", attributes: { type_id: { requirement: "required" } } },
    "objects/unused.json": { name: "unused", attributes: { unused: { observable: 30 } } },
  };
  for (const [name, [category, uid]] of Object.entries(CLASSES)) {
    files[`events/${category}/${name}.json`] = {
      name, category, uid, caption: `Caption of ${name}`, extends: "base_event", attributes: {},
    };
  }
  files["events/application/api_activity.json"] = {
    name: "api_activity",
    category: "application",
    uid: 3,
    caption: "API Activity",
    extends: "base_event",
    attributes: {
      activity_id: { enum: { "2": { caption: "Read" } } },
      actor: { requirement: "required", profile: null },
      observables: { requirement: "recommended" },
    },
    constraints: { just_one: ["actor", "time"] },
  };
  return files;
}

/** Write the made-up source to a folder, after a change to it. */
function writeSource(folder: string, change: (files: Record<string, any>) => void = () => {}): void {
  const files = madeUpSource();
  change(files);
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    writeFileSync(join(folder, path), JSON.stringify(content));
  }
}

describe("buildSchema (20261227-ocsf-types-and-validation/AC-8)", () => {
  let folder: string;
  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "ocsf-source-"));
  });
  afterEach(() => rmSync(folder, { recursive: true, force: true }));

  const API = "events/application/api_activity.json";

  function build(change?: (files: Record<string, any>) => void): OcsfSchema {
    writeSource(folder, change);
    return buildSchema(folder, COMMIT);
  }

  it("keeps the eight classes and only the objects and data types they reach", () => {
    const schema = build();
    expect(Object.values(schema.classes).map((c) => c.name).sort()).toEqual(Object.keys(CLASSES).sort());
    expect(Object.keys(schema.objects)).toEqual(["actor", "observable"]);
    expect(Object.keys(schema.types)).toEqual([
      "datetime_t", "integer_t", "long_t", "port_t", "string_t", "timestamp_t",
    ]);
    expect(schema.source).toEqual({ repository: "https://github.com/ocsf/ocsf-schema", commit: COMMIT });
    expect(schema.version).toBe(OCSF_VERSION);
  });

  it("applies inheritance, and lets a class change what it inherits", () => {
    const { classes } = build();
    expect(classes[3002].attributes.time).toEqual({ type: "timestamp_t", requirement: "required" });
    expect(classes[3002].constraints).toEqual({ at_least_one: ["actor", "port"] });
    expect(classes[6003].constraints).toEqual({ just_one: ["actor", "time"] });
  });

  it("marks the fields of a profile, unless the class takes the field out of it", () => {
    const { classes } = build();
    expect(classes[3002].attributes.actor).toEqual({ type: "actor", requirement: "optional", profile: "host" });
    expect(classes[3002].attributes.port).toEqual({ type: "port_t", requirement: "required", profile: "host" });
    expect(classes[6003].attributes.actor).toEqual({ type: "actor", requirement: "required" });
  });

  it("combines enumerations from the dictionary, the parent and the class", () => {
    const { classes, objects } = build();
    expect(classes[3002].attributes.activity_id.enum).toEqual([0, 1, 99]);
    expect(classes[6003].attributes.activity_id.enum).toEqual([0, 1, 2, 99]);
    expect(objects.actor.attributes.color.enum).toEqual(["red"]);
  });

  it("fixes the class, category and type numbers of each class", () => {
    const { attributes, category_uid } = build().classes[6003];
    expect(category_uid).toBe(6);
    expect(attributes.class_uid.enum).toEqual([6003]);
    expect(attributes.category_uid.enum).toEqual([6]);
    expect(attributes.type_uid.enum).toEqual([600300, 600301, 600302, 600399]);
  });

  it("adds a text field beside every timestamp, under the datetime profile", () => {
    expect(build().classes[6003].attributes.time_dt).toEqual({
      type: "datetime_t",
      requirement: "optional",
      profile: "datetime",
    });
  });

  it("collects the observable types from data types, attributes and objects", () => {
    expect(build().objects.observable.attributes.type_id.enum).toEqual([0, 6, 11, 12, 21, 30]);
  });

  it("names each value from the dictionary, the parent and the class (20261228-ocsf-value-names/AC-1)", () => {
    const { classes, objects } = build();
    expect(classes[3002].attributes.activity_id.names).toEqual({ 0: "Unknown", 1: "Base", 99: "Other" });
    expect(classes[6003].attributes.activity_id.names).toEqual({ 0: "Unknown", 1: "Base", 2: "Read", 99: "Other" });
    expect(objects.actor.attributes.color.names).toEqual({ red: "Red" });
    expect(classes[6003].attributes.time).not.toHaveProperty("names");
  });

  it("takes the name of the class when the class changes an inherited one (20261228-ocsf-value-names/AC-1)", () => {
    const { classes } = build((f) => (f[API].attributes.activity_id.enum["1"] = { caption: "Create" }));
    expect(classes[6003].attributes.activity_id.names).toMatchObject({ 1: "Create" });
    expect(classes[3002].attributes.activity_id.names).toMatchObject({ 1: "Base" });
  });

  it("names the class, category and type numbers (20261228-ocsf-value-names/AC-2)", () => {
    const { attributes } = build().classes[6003];
    expect(attributes.class_uid.names).toEqual({ 6003: "API Activity" });
    expect(attributes.category_uid.names).toEqual({ 6: "Application" });
    expect(attributes.type_uid.names).toEqual({
      600300: "API Activity: Unknown",
      600301: "API Activity: Base",
      600302: "API Activity: Read",
      600399: "API Activity: Other",
    });
  });

  it("gives the collected observable types no name (20261228-ocsf-value-names/AC-1)", () => {
    expect(build().objects.observable.attributes.type_id.names).toEqual({ 0: "Unknown" });
  });

  it("gives the same text for the same source", () => {
    expect(JSON.stringify(build())).toBe(JSON.stringify(build()));
  });

  it.each<[string, (files: Record<string, any>) => void, string]>([
    ["a field missing from the dictionary", (f) => (f[API].attributes.novel = {}), '"novel" is not in the dictionary'],
    ["an unknown type", (f) => (f["dictionary.json"].attributes.actor.type = "novel_t"), 'unknown type "novel_t"'],
    ["an unknown rule on a field", (f) => (f[API].attributes.actor.novel = 1), 'unknown key "novel"'],
    ["an unknown rule on a class", (f) => (f[API].novel = 1), 'unknown key "novel"'],
    ["an unknown rule on a data type", (f) => (f["dictionary.json"].types.attributes.port_t.novel = 1), 'unknown key "novel"'],
    ["an unknown kind of constraint", (f) => (f[API].constraints = { novel: ["actor"] }), 'unknown key "novel"'],
    ["a constraint on an unknown field", (f) => (f[API].constraints = { just_one: ["novel"] }), 'unknown field "novel"'],
    ["an unknown requirement", (f) => (f[API].attributes.actor.requirement = "novel"), 'unknown requirement "novel"'],
    ["an unknown kind of observable", (f) => (f["objects/actor.json"].observable = { color: 1 }), "unknown observable"],
    // code-review F1
    ["a profile outside the source", (f) => (f["events/base_event.json"].attributes.$include = ["../host.json"]), '"../host.json" is outside the source'],
    ["a field name that is no plain name", (f) => {
      f["dictionary.json"].attributes["a: 1 }"] = { type: "string_t" };
      f[API].attributes["a: 1 }"] = {};
    }, '"a: 1 }" is not a plain name'],
    ["an object name that is no plain name", (f) => {
      f["dictionary.json"].attributes.actor.type = "actor {}";
      f["objects/actor.json"].name = "actor {}";
    }, '"actor {}" is not a plain name'],
    ["a missing class", (f) => delete f[API], '"api_activity" is not defined'],
    // 20261228-ocsf-value-names/AC-4
    ["a value without a caption", (f) => (f[API].attributes.activity_id.enum["6"] = {}), "api_activity.activity_id: the value 6 has no caption"],
    ["a value with a blank caption", (f) => (f[API].attributes.activity_id.enum["6"] = { caption: " " }), "api_activity.activity_id: the value 6 has no caption"],
    ["a value whose caption is no text", (f) => (f[API].attributes.activity_id.enum["6"] = { caption: 6 }), "api_activity.activity_id: the value 6 has no caption"],
    ["a text value without a caption", (f) => (f["dictionary.json"].attributes.color.enum.red = {}), "actor.color: the value red has no caption"],
    ["a class without a caption", (f) => delete f[API].caption, "api_activity has no caption"],
    ["a category without a caption", (f) => delete f["categories.json"].attributes.iam.caption, "category iam has no caption"],
  ])("stops on %s", (_name, change, message) => {
    expect(() => build(change)).toThrow(message);
  });
});

describe("the update command (20261227-ocsf-types-and-validation/AC-8)", () => {
  let base: string;
  let source: string;
  let root: string;
  beforeEach(() => {
    base = mkdtempSync(join(tmpdir(), "ocsf-update-"));
    source = join(base, "source");
    root = join(base, "root");
    mkdirSync(join(root, "third_party/ocsf"), { recursive: true });
    mkdirSync(join(root, "tools/src/ocsf"), { recursive: true });
  });
  afterEach(() => rmSync(base, { recursive: true, force: true }));

  function git(...args: string[]): string {
    const settings = ["-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false"];
    return execFileSync("git", ["-C", source, ...settings, ...args], { encoding: "utf8" }).trim();
  }

  function commitSource(change?: (files: Record<string, any>) => void): void {
    writeSource(source, change);
    git("init", "--quiet");
    git("add", "--all");
    git("commit", "--quiet", "--message", "source");
  }

  const written = () =>
    readdirSync(root, { recursive: true, encoding: "utf8" }).filter((path) => /\.\w+$/.test(path)).sort();

  it("writes both files, with the commit of the source", () => {
    commitSource();
    updateOcsf(source, root);
    expect(written()).toEqual(["third_party/ocsf/schema.json", "tools/src/ocsf/types.ts"]);
    const schema = JSON.parse(readFileSync(join(root, "third_party/ocsf/schema.json"), "utf8")) as OcsfSchema;
    expect(schema.source.commit).toBe(git("rev-parse", "HEAD"));
  });

  it.each<[string, () => void, string]>([
    ["another version", () => commitSource((f) => (f["version.json"].version = "9.9.9")), "holds OCSF 9.9.9"],
    // 20261228-ocsf-value-names/AC-4
    ["a value without a caption", () => commitSource((f) => (f["dictionary.json"].attributes.color.enum.red = {})), "actor.color: the value red has no caption"],
    ["changes that are not committed", () => (commitSource(), writeFileSync(join(source, "extra.json"), "{}")), "not committed"],
    ["no git checkout", () => writeSource(source), "is not a git checkout"],
    ["a folder inside another checkout", () => {
      commitSource();
      source = join(source, "events");
    }, "is not the top folder"],
  ])("refuses %s and writes nothing", (_name, prepare, message) => {
    prepare();
    expect(() => updateOcsf(source, root)).toThrow(message);
    expect(written()).toEqual([]);
  });
});

describe("the stored schema copy", () => {
  const schema = JSON.parse(readFileSync(join(THIRD_PARTY, "schema.json"), "utf8")) as OcsfSchema;

  it("holds the eight classes (20261227-ocsf-types-and-validation/AC-1)", () => {
    expect(Object.keys(schema.classes)).toEqual(["2004", "3002", "3007", "3008", "4001", "4003", "6003", "6005"]);
  });

  it("names every allowed value, except the collected observable types (20261228-ocsf-value-names/AC-1)", () => {
    const unnamed: string[] = [];
    for (const [owner, { attributes }] of [...Object.entries(schema.classes), ...Object.entries(schema.objects)]) {
      for (const [field, { enum: values = [], names = {} }] of Object.entries(attributes)) {
        const missing = values.filter((value) => !names[String(value)]?.trim());
        if (missing.length) unnamed.push(`${owner}.${field}`);
        // No name stands beside a value that is not allowed.
        expect(Object.keys(names).filter((value) => !values.map(String).includes(value)), `${owner}.${field}`).toEqual([]);
      }
    }
    expect(unnamed).toEqual(["observable.type_id"]);
    expect(schema.objects.observable.attributes.type_id.names).toEqual({ 0: "Unknown", 99: "Other" });
  });

  // Written by hand from the OCSF source.
  it.each([
    ["6003", "activity_id", 2, "Read"],
    ["6005", "activity_id", 2, "Update"],
    ["3007", "activity_id", 6, "Lock"],
    ["4003", "rcode_id", 0, "NoError"],
    ["3002", "class_uid", 3002, "Authentication"],
    ["3002", "category_uid", 3, "Identity & Access Management"],
    ["3002", "type_uid", 300201, "Authentication: Logon"],
    ["2004", "type_uid", 200401, "Detection Finding: Create"],
  ])("in class %s, says that %s %i is %s (20261228-ocsf-value-names/AC-1, 20261228-ocsf-value-names/AC-2)", (classUid, field, value, name) => {
    expect(schema.classes[classUid].attributes[field].names?.[value]).toBe(name);
  });

  it("records its commit, and the README says how to rebuild from it (20261227-ocsf-types-and-validation/AC-8)", () => {
    const readme = readFileSync(join(THIRD_PARTY, "README.md"), "utf8");
    expect(schema.source.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(readme).toContain(`checkout ${schema.source.commit}`);
    expect(readme).toContain("npm run ocsf:update -- ");
  });
});
