/** Checks an event against the OCSF schema copy. Only tests use this. */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { OCSF_VERSION } from "../../ocsf/version.js";
import type { Attribute, OcsfSchema, Shape } from "./build-schema.js";

export interface Problem {
  /** "src_endpoint.ip" or "resources[0].name"; "" for the event itself. */
  path: string;
  message: string;
}

const SCHEMA_FILE = fileURLToPath(new URL("../../../../third_party/ocsf/schema.json", import.meta.url));

let stored: OcsfSchema | undefined;

/** The schema copy, read once. */
export function storedSchema(): OcsfSchema {
  stored ??= JSON.parse(readFileSync(SCHEMA_FILE, "utf8")) as OcsfSchema;
  return stored;
}

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Look up by own name only, so that "constructor" is not found on every object. */
function own<T>(record: Record<string, T>, name: string): T | undefined {
  return Object.hasOwn(record, name) ? record[name] : undefined;
}

function show(value: unknown): string {
  return (JSON.stringify(value) ?? String(value)).slice(0, 80);
}

/** An empty list means the event is valid. */
export function validateEvent(event: unknown, schema: OcsfSchema = storedSchema()): Problem[] {
  if (!isObject(event)) return [{ path: "", message: "an event must be an object" }];
  // Only a number is turned into text: an object from JSON can make String() throw.
  const eventClass = typeof event.class_uid === "number" ? own(schema.classes, String(event.class_uid)) : undefined;
  if (!eventClass || typeof event.class_uid !== "number") {
    const known = Object.keys(schema.classes).join(", ");
    return [{ path: "class_uid", message: `${show(event.class_uid)} is not one of the classes ${known}` }];
  }

  const problems: Problem[] = [];
  const add = (path: string, message: string): void => {
    problems.push({ path, message });
  };

  const metadata = isObject(event.metadata) ? event.metadata : {};
  if (typeof metadata.version === "string" && metadata.version !== OCSF_VERSION) {
    add("metadata.version", `${show(metadata.version)} is not the pinned version ${OCSF_VERSION}`);
  }

  // The enumerations of these two fields hold only right values for the class, but the
  // messages here say which value was expected.
  if (typeof event.category_uid === "number" && event.category_uid !== eventClass.category_uid) {
    add("category_uid", `${event.category_uid} is not ${eventClass.category_uid}, the category of class ${event.class_uid}`);
  }
  if (typeof event.type_uid === "number" && typeof event.activity_id === "number") {
    const expected = event.class_uid * 100 + event.activity_id;
    if (event.type_uid !== expected) {
      add("type_uid", `${event.type_uid} is not ${expected}, which is class_uid * 100 + activity_id`);
    }
  }

  const profiles: unknown[] = Array.isArray(metadata.profiles) ? metadata.profiles : [];
  const knownProfiles = new Set(
    [...Object.values(schema.classes), ...Object.values(schema.objects)].flatMap((shape) =>
      Object.values(shape.attributes).flatMap(({ profile }) => profile ?? []),
    ),
  );
  profiles.forEach((profile, i) => {
    if (typeof profile === "string" && !knownProfiles.has(profile)) {
      add(`metadata.profiles[${i}]`, `${show(profile)} is not a known profile`);
    }
  });

  function checkShape(value: Json, shape: Shape, path: string): void {
    const at = (name: string) => (path ? `${path}.${name}` : name);
    // A field set to undefined is not there once the event is written as JSON.
    const present = (name: string) => own(value, name) !== undefined;

    for (const name of Object.keys(value).filter(present)) {
      const attribute = own(shape.attributes, name);
      if (!attribute) add(at(name), "is not a field of the schema");
      else if (attribute.profile && !profiles.includes(attribute.profile)) {
        add(at(name), `needs the profile "${attribute.profile}", which metadata.profiles does not list`);
      } else checkField(value[name], attribute, at(name));
    }
    for (const [name, { requirement, profile }] of Object.entries(shape.attributes)) {
      const applies = !profile || profiles.includes(profile);
      if (requirement === "required" && applies && !present(name)) add(at(name), "is required");
    }
    const { at_least_one: any, just_one: one } = shape.constraints ?? {};
    if (any && !any.some(present)) add(path, `needs at least one of: ${any.join(", ")}`);
    if (one && one.filter(present).length !== 1) add(path, `needs exactly one of: ${one.join(", ")}`);
  }

  function checkField(value: unknown, attribute: Attribute, path: string): void {
    if (!attribute.is_array) return checkValue(value, attribute, path);
    if (!Array.isArray(value)) return add(path, "must be a list");
    value.forEach((item, i) => checkValue(item, attribute, `${path}[${i}]`));
  }

  function checkValue(value: unknown, attribute: Attribute, path: string): void {
    const { type: name } = attribute;
    const shape = own(schema.objects, name);
    if (shape) {
      if (!isObject(value)) add(path, `must be an object (${name})`);
      // OCSF's own "object" has no fields: it accepts any content.
      else if (name !== "object") checkShape(value, shape, path);
      return;
    }

    const type = schema.types[name];
    const basic = type.type ?? name;
    const right = {
      boolean_t: () => typeof value === "boolean",
      float_t: () => Number.isFinite(value),
      integer_t: () => Number.isInteger(value),
      json_t: () => true,
      long_t: () => Number.isInteger(value),
      string_t: () => typeof value === "string",
    }[basic];
    if (!right) throw new Error(`the validator does not know the data type "${basic}"`);
    if (!right()) return add(path, `${show(value)} is not of type ${name}`);

    if (attribute.enum && !attribute.enum.includes(value as string | number)) {
      const reported = problems.some((problem) => problem.path === path);
      if (!reported) add(path, `${show(value)} is not one of: ${attribute.enum.join(", ")}`);
    }
    if (type.regex && !new RegExp(type.regex).test(value as string)) add(path, `${show(value)} is not a valid ${name}`);
    if (type.max_len && (value as string).length > type.max_len) add(path, `is longer than ${type.max_len} characters`);
    if (type.range && ((value as number) < type.range[0] || (value as number) > type.range[1])) {
      add(path, `${show(value)} is not between ${type.range.join(" and ")}`);
    }
  }

  checkShape(event, eventClass, "");
  return problems;
}
