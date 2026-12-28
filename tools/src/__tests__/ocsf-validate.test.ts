import { describe, expect, it } from "vitest";
import type { OcsfSchema } from "./ocsf/build-schema.js";
import { examples } from "./ocsf/examples.js";
import { storedSchema, validateEvent } from "./ocsf/validate.js";

type Json = Record<string, any>;

const schema = storedSchema();
const classUids = Object.keys(schema.classes);

/** A copy of the valid event of a class, after a change to it. */
function example(classUid: number, change: (event: Json) => void = () => {}): Json {
  const event = structuredClone(examples.find((e) => e.class_uid === classUid)) as Json;
  change(event);
  return event;
}

/** The problems after a change to a valid event, as "path: message". */
function problems(classUid: number, change: (event: Json) => void): string[] {
  return validateEvent(example(classUid, change)).map(({ path, message }) => `${path}: ${message}`);
}

describe("valid events (20261227-ocsf-types-and-validation/AC-4)", () => {
  it("has an example of each class", () => {
    expect(examples.map((e) => String(e.class_uid)).sort()).toEqual(classUids);
  });

  it.each(examples.map((e) => [e.class_uid, e] as const))("accepts the example of class %i", (_uid, event) => {
    expect(validateEvent(event)).toEqual([]);
  });

  it("accepts any content in unmapped", () => {
    expect(problems(6003, (e) => (e.unmapped = { constructor: 1, deep: [{ a: null }] }))).toEqual([]);
  });

  it("treats a field set to undefined as absent", () => {
    expect(problems(6003, (e) => (e.message = undefined))).toEqual([]);
    expect(problems(6003, (e) => (e.api = undefined))).toEqual(["api: is required"]);
  });
});

describe("missing fields (20261227-ocsf-types-and-validation/AC-5)", () => {
  const required = classUids.flatMap((uid) => {
    const { profiles } = example(Number(uid)).metadata;
    return Object.entries(schema.classes[uid].attributes)
      .filter(([name, a]) => a.requirement === "required" && (!a.profile || profiles.includes(a.profile)) && name !== "class_uid")
      .map(([name]) => [Number(uid), name] as const);
  });

  it("covers every class", () => {
    expect(new Set(required.map(([uid]) => String(uid)))).toEqual(new Set(classUids));
    expect(required.length).toBeGreaterThan(classUids.length * 6);
  });

  it.each(required)("class %i without %s is refused, naming the field", (uid, name) => {
    const found = problems(uid, (e) => delete e[name]);
    // Without metadata no profile is listed, so the fields of profiles are refused as well.
    const others = name === "metadata" ? found.filter((text) => text.includes("needs the profile")) : [];
    expect(found.filter((text) => !others.includes(text))).toEqual([`${name}: is required`]);
  });

  it.each(classUids.map(Number))("class %i without class_uid is refused, naming the field", (uid) => {
    expect(validateEvent(example(uid, (e) => delete e.class_uid)).map((p) => p.path)).toEqual(["class_uid"]);
  });

  it.each<[string, number, (event: Json) => void, string]>([
    ["in an object", 6003, (e) => delete e.api.operation, "api.operation: is required"],
    ["in a nested object", 6003, (e) => (e.api.request = {}), "api.request.uid: is required"],
    ["in an object in a list", 6003, (e) => (e.observables = [{ type_id: 2 }, {}]), "observables[1].type_id: is required"],
    ["under a listed profile", 6003, (e) => e.metadata.profiles.push("osint"), "osint: is required"],
  ])("names the path of a field missing %s", (_name, uid, change, expected) => {
    expect(problems(uid, change)).toEqual([expected]);
  });
});

describe("wrong content (20261227-ocsf-types-and-validation/AC-6)", () => {
  it.each<[string, number, (event: Json) => void, string]>([
    ["text for a number", 6003, (e) => (e.time = "2026-01-15"), 'time: "2026-01-15" is not of type timestamp_t'],
    ["a fraction for a whole number", 6003, (e) => (e.count = 1.5), "count: 1.5 is not of type integer_t"],
    ["a number for text", 6003, (e) => (e.message = 5), "message: 5 is not of type string_t"],
    ["text for true or false", 3002, (e) => (e.is_mfa = "No"), 'is_mfa: "No" is not of type boolean_t'],
    ["null", 6003, (e) => (e.message = null), "message: null is not of type string_t"],
    ["text for an object", 6003, (e) => (e.api = "CreateServer"), "api: must be an object (api)"],
    ["a list for an object", 6003, (e) => (e.api = [e.api]), "api: must be an object (api)"],
    ["one object for a list", 6003, (e) => (e.resources = e.resources[0]), "resources: must be a list"],
    ["a wrong type in a list", 2004, (e) => e.finding_info.types.push(7), "finding_info.types[1]: 7 is not of type string_t"],
    ["a wrong type in a nested object", 6003, (e) => (e.actor.user.uid = 7), "actor.user.uid: 7 is not of type string_t"],
    ["a number outside an enumeration", 6003, (e) => (e.severity_id = 42), "severity_id: 42 is not one of: 0, 1, 2, 3, 4, 5, 6, 99"],
    ["an enumeration value in a nested object", 6005, (e) => (e.databucket.type_id = 42), "databucket.type_id: 42 is not one of: 0, 1, 2, 3, 99"],
    ["an unknown field", 6003, (e) => (e.sourceIPAddress = "x"), "sourceIPAddress: is not a field of the schema"],
    ["an unknown field in a list", 6003, (e) => (e.resources[0].arn = "x"), "resources[0].arn: is not a field of the schema"],
    ["an unknown field with the name of a built-in", 6003, (e) => (e.actor.user.constructor = 1), "actor.user.constructor: is not a field of the schema"],
    ["an unknown field called __proto__", 6003, (e) => (e.actor.user = JSON.parse('{"uid":"x","__proto__":1}')), "actor.user.__proto__: is not a field of the schema"],
    ["a field of a profile that is not listed", 6003, (e) => (e.device = { type_id: 0, uid: "x" }), 'device: needs the profile "host", which metadata.profiles does not list'],
    ["an address that is no address", 6003, (e) => (e.src_endpoint.ip = "-"), 'src_endpoint.ip: "-" is not a valid ip_t'],
    ["a number outside its range", 4001, (e) => (e.dst_endpoint.port = 65536), "dst_endpoint.port: 65536 is not between 0 and 65535"],
    ["none of the fields of an event rule", 4001, (e) => { delete e.src_endpoint; delete e.dst_endpoint; }, ": needs at least one of: dst_endpoint, src_endpoint"],
    ["none of the fields of a nested rule", 6005, (e) => delete e.databucket.name, "databucket: needs at least one of: name, uid"],
    ["none of the fields of a rule in a list", 6003, (e) => (e.resources = [{ type: "server" }]), "resources[0]: needs at least one of: name, uid"],
    ["none of a just-one rule", 2004, (e) => (e.vulnerabilities = [{}]), "vulnerabilities[0]: needs exactly one of: advisory, cve, cwe"],
    ["two of a just-one rule", 2004, (e) => (e.vulnerabilities = [{ cve: { uid: "a" }, cwe: { uid: "b" } }]), "vulnerabilities[0]: needs exactly one of: advisory, cve, cwe"],
    ["an unknown profile", 6003, (e) => e.metadata.profiles.push("novel"), 'metadata.profiles[1]: "novel" is not a known profile'],
  ])("refuses %s", (_name, uid, change, expected) => {
    expect(problems(uid, change)).toEqual([expected]);
  });

  it("refuses text over the longest length of its type", () => {
    const address = `fe80::1%${"a".repeat(45)}`;
    expect(problems(6003, (e) => (e.src_endpoint.ip = address))).toEqual(["src_endpoint.ip: is longer than 45 characters"]);
  });

  it("reports every problem", () => {
    const found = problems(6003, (e) => {
      delete e.time;
      e.novel = 1;
      e.api.operation = 5;
    });
    expect(found.map((text) => text.split(":")[0]).sort()).toEqual(["api.operation", "novel", "time"]);
  });
});

describe("class, version and type numbers (20261227-ocsf-types-and-validation/AC-7)", () => {
  it.each([3001, 3005, 9999, "6003", null])("refuses class %j, and reports only that", (classUid) => {
    const found = problems(6003, (e) => {
      e.class_uid = classUid;
      e.novel = 1;
    });
    expect(found).toEqual([`class_uid: ${JSON.stringify(classUid)} is not one of the classes ${classUids.join(", ")}`]);
  });

  // Both parse from JSON, and neither can be turned into text.
  it.each(['{"toString":1,"valueOf":1}', '[{"toString":1}]'])("refuses the class number %s without throwing", (text) => {
    const found = validateEvent(example(6003, (e) => (e.class_uid = JSON.parse(text))));
    expect(found.map((p) => p.path)).toEqual(["class_uid"]);
  });

  it.each([null, "text", [], 5])("refuses %j, which is no event", (value) => {
    expect(validateEvent(value)).toEqual([{ path: "", message: "an event must be an object" }]);
  });

  it("refuses another OCSF version", () => {
    expect(problems(6003, (e) => (e.metadata.version = "1.0.0"))).toEqual([
      `metadata.version: "1.0.0" is not the pinned version ${schema.version}`,
    ]);
  });

  it.each(classUids.map(Number))("refuses a wrong category or type number for class %i", (uid) => {
    const { activity_id } = example(uid);
    const category = Math.floor(uid / 1000);
    expect(problems(uid, (e) => (e.category_uid = 1))).toEqual([
      `category_uid: 1 is not ${category}, the category of class ${uid}`,
    ]);
    expect(problems(uid, (e) => (e.type_uid = uid * 100))).toEqual([
      `type_uid: ${uid * 100} is not ${uid * 100 + activity_id}, which is class_uid * 100 + activity_id`,
    ]);
  });
});

describe("the schema that is used (20261227-ocsf-types-and-validation/AC-8)", () => {
  it("is the one passed in, or the stored copy", () => {
    const changed = structuredClone(schema) as OcsfSchema;
    changed.classes[6003].attributes.novel = { type: "string_t", requirement: "required" };
    expect(validateEvent(example(6003), changed)).toEqual([{ path: "novel", message: "is required" }]);
    expect(validateEvent(example(6003))).toEqual([]);
  });
});
