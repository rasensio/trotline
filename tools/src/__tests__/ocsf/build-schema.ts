/**
 * Builds the reduced OCSF schema copy from a checkout of the OCSF schema source.
 *
 * It keeps the eight event classes this project uses and every object they reach, with
 * inheritance, profiles and dictionary defaults already applied. Anything in the source
 * that it does not know stops it, so that a new schema feature is never dropped silently.
 * See third_party/ocsf/README.md.
 */

import { readFileSync, readdirSync } from "node:fs";
import { isAbsolute, join, relative } from "node:path";

export interface OcsfSchema {
  source: { repository: string; commit: string };
  version: string;
  types: Record<string, DataType>;
  /** Key: class_uid. */
  classes: Record<string, { name: string; category_uid: number } & Shape>;
  objects: Record<string, Shape>;
}

export interface DataType {
  /** The data type this one narrows. Absent for a basic type. */
  type?: string;
  regex?: string;
  range?: [number, number];
  max_len?: number;
  values?: unknown[];
}

export interface Shape {
  constraints?: { at_least_one?: string[]; just_one?: string[] };
  attributes: Record<string, Attribute>;
}

export interface Attribute {
  /** A data type or an object name. */
  type: string;
  requirement: "required" | "recommended" | "optional";
  is_array?: true;
  /** Present only when the event lists this profile. */
  profile?: string;
  enum?: (number | string)[];
  /** The official OCSF name of each value of `enum`. Most values of observable.type_id have none. */
  names?: Record<string, string>;
}

const REPOSITORY = "https://github.com/ocsf/ocsf-schema";

const CLASSES = [
  "api_activity",
  "authentication",
  "user_management",
  "role_management",
  "detection_finding",
  "dns_activity",
  "network_activity",
  "datastore_activity",
];

type Json = Record<string, unknown>;

/** Keys that carry a rule, and keys that only describe. Any other key is unknown. */
const DESCRIPTIVE = ["@deprecated", "annotations", "associations", "caption", "description", "group", "references"];
const KNOWN = {
  definition: [...DESCRIPTIVE, "attributes", "category", "constraints", "extends", "name", "observable", "profiles", "uid"],
  profile: [...DESCRIPTIVE, "attributes", "meta", "name"],
  attribute: [
    ...DESCRIPTIVE,
    "enum", "is_array", "observable", "profile", "requirement", "sibling", "source", "suppress_checks", "type",
  ],
  type: [...DESCRIPTIVE, "max_len", "observable", "range", "regex", "type", "type_name", "values"],
  constraints: ["at_least_one", "just_one"],
};

function checkKeys(value: Json, kind: keyof typeof KNOWN, where: string): void {
  for (const key of Object.keys(value)) {
    if (!KNOWN[kind].includes(key)) throw new Error(`${where}: unknown key "${key}"`);
  }
}

/** Names become TypeScript in types.ts, so a name can hold nothing that is code. */
function checkName(name: string, where: string): void {
  if (!/^[a-z][a-z0-9_]*$/.test(name)) throw new Error(`${where}: "${name}" is not a plain name`);
}

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** `over` wins. Objects, such as enumerations, are combined. */
function merge(base: Json, over: Json): Json {
  const out = { ...base };
  for (const [key, value] of Object.entries(over)) {
    const before = out[key];
    out[key] = isObject(before) && isObject(value) ? merge(before, value) : value;
  }
  return out;
}

function sorted<T>(record: Record<string, T>): Record<string, T> {
  return Object.fromEntries(Object.entries(record).sort(([a], [b]) => (a < b ? -1 : 1)));
}

/** The official name of a value, class or category. `what` names it in the message. */
function captionOf(definition: unknown, what: string): string {
  const caption = isObject(definition) ? definition.caption : undefined;
  if (typeof caption !== "string" || !caption.trim()) throw new Error(`${what} has no caption`);
  return caption;
}

/** A class or object with everything it inherits. */
interface Flat {
  uid?: number;
  category?: string;
  constraints: Json;
  attributes: Record<string, Json>;
}

export function buildSchema(folder: string, commit: string): OcsfSchema {
  const read = (path: string) => JSON.parse(readFileSync(join(folder, path), "utf8")) as Json;

  /** Every definition in a folder, by name. */
  function readAll(path: string): Map<string, Json> {
    const all = new Map<string, Json>();
    for (const file of readdirSync(join(folder, path), { recursive: true, encoding: "utf8" })) {
      if (!file.endsWith(".json")) continue;
      const definition = read(join(path, file));
      const name = String(definition.name);
      if (all.has(name)) throw new Error(`${path}/${file}: "${name}" is defined twice`);
      all.set(name, definition);
    }
    return all;
  }

  const dictionary = read("dictionary.json") as { attributes: Record<string, Json>; types: { attributes: Record<string, Json> } };
  const categories = (read("categories.json") as { attributes: Record<string, { uid: number }> }).attributes;
  const events = readAll("events");
  const objects = readAll("objects");

  function ownAttributes(definition: Json, where: string): Record<string, Json> {
    const { $include = [], ...own } = (definition.attributes ?? {}) as Record<string, Json>;
    let included: Json = {};
    for (const path of $include as unknown as string[]) {
      const inside = relative(folder, join(folder, path));
      if (inside.startsWith("..") || isAbsolute(inside)) throw new Error(`${where}: "${path}" is outside the source`);
      const profile = read(path);
      checkKeys(profile, "profile", path);
      if (profile.meta !== "profile") throw new Error(`${where}: "${path}" is not a profile`);
      for (const [name, attribute] of Object.entries(profile.attributes as Record<string, Json>)) {
        included = merge(included, { [name]: { ...attribute, profile: profile.name } });
      }
    }
    return merge(included, own) as Record<string, Json>;
  }

  function flatten(all: Map<string, Json>, name: string): Flat {
    const definition = all.get(name);
    if (!definition) throw new Error(`"${name}" is not defined`);
    checkKeys(definition, "definition", name);
    const parent: Flat = definition.extends
      ? flatten(all, String(definition.extends))
      : { constraints: {}, attributes: {} };
    return {
      uid: definition.uid as number | undefined,
      category: (definition.category as string | undefined) ?? parent.category,
      constraints: (definition.constraints as Json | undefined) ?? parent.constraints,
      attributes: merge(parent.attributes, ownAttributes(definition, name)) as Record<string, Json>,
    };
  }

  /** The numbers that say what kind of value an observable holds are spread over the source. */
  function observableTypes(): number[] {
    const definitions = [
      ...Object.values(dictionary.types.attributes),
      ...Object.values(dictionary.attributes),
      ...[...objects.values(), ...events.values()].flatMap((definition) => [
        definition,
        ...Object.values((definition.attributes ?? {}) as Record<string, Json>),
      ]),
    ];
    return definitions.flatMap(({ observable }) => {
      if (observable === undefined) return [];
      if (typeof observable !== "number") throw new Error(`unknown observable ${JSON.stringify(observable)}`);
      return [observable];
    });
  }

  const types: Record<string, DataType> = {};
  function addType(name: string): void {
    if (types[name]) return;
    const definition = dictionary.types.attributes[name];
    checkKeys(definition, "type", name);
    const { type, regex, range, max_len, values } = definition as DataType;
    types[name] = { type, regex, range, max_len, values };
    if (type) addType(type);
  }

  function toAttribute(name: string, own: Json, where: string): Attribute {
    const defaults = dictionary.attributes[name];
    if (!defaults) throw new Error(`${where}: "${name}" is not in the dictionary`);
    const merged = merge(defaults, own);
    checkKeys(merged, "attribute", where);
    const type = String(merged.type);
    const requirement = (merged.requirement ?? "optional") as Attribute["requirement"];
    if (!["required", "recommended", "optional"].includes(requirement)) {
      throw new Error(`${where}: unknown requirement "${requirement}"`);
    }
    if (Object.hasOwn(dictionary.types.attributes, type)) addType(type);
    else if (!objects.has(type)) throw new Error(`${where}: unknown type "${type}"`);

    const attribute: Attribute = { type, requirement };
    if (merged.is_array) attribute.is_array = true;
    if (merged.profile) attribute.profile = String(merged.profile);
    if (merged.enum) {
      const isNumber = (types[type]?.type ?? type) !== "string_t";
      attribute.enum = Object.keys(merged.enum).map((value) => (isNumber ? Number(value) : value));
      attribute.names = Object.fromEntries(
        Object.entries(merged.enum).map(([value, definition]) => [
          value,
          captionOf(definition, `${where}: the value ${value}`),
        ]),
      );
    }
    return attribute;
  }

  const outObjects: Record<string, Shape> = {};
  const queue: string[] = [];

  function toShape(flat: Flat, name: string): Shape {
    checkName(name, "class or object");
    const attributes: Record<string, Attribute> = {};
    for (const [key, own] of Object.entries(flat.attributes)) {
      checkName(key, name);
      const attribute = toAttribute(key, own, `${name}.${key}`);
      attributes[key] = attribute;
      if (objects.has(attribute.type)) queue.push(attribute.type);
      // The datetime profile adds a text field beside every timestamp.
      if (attribute.type === "timestamp_t") {
        addType("datetime_t");
        attributes[`${key}_dt`] = { type: "datetime_t", requirement: "optional", profile: "datetime" };
        if (attribute.is_array) attributes[`${key}_dt`].is_array = true;
      }
    }
    checkKeys(flat.constraints, "constraints", name);
    for (const field of Object.values(flat.constraints as Record<string, string[]>).flat()) {
      if (!Object.hasOwn(attributes, field)) throw new Error(`${name}: a constraint names the unknown field "${field}"`);
    }
    return {
      ...(Object.keys(flat.constraints).length ? { constraints: flat.constraints as Shape["constraints"] } : {}),
      attributes: sorted(attributes),
    };
  }

  const classes: OcsfSchema["classes"] = {};
  for (const name of CLASSES) {
    const flat = flatten(events, name);
    const category = categories[String(flat.category)]?.uid;
    if (!category || !flat.uid) throw new Error(`${name}: no category or class number`);
    const classUid = category * 1000 + flat.uid;
    const shape = toShape(flat, name);
    const { activity_id, category_uid, class_uid, type_uid } = shape.attributes;
    class_uid.enum = [classUid];
    category_uid.enum = [category];
    type_uid.enum = activity_id.enum!.map((activity) => classUid * 100 + Number(activity));
    const className = captionOf(events.get(name), name);
    class_uid.names = { [classUid]: className };
    category_uid.names = { [category]: captionOf(categories[String(flat.category)], `category ${flat.category}`) };
    type_uid.names = Object.fromEntries(
      Object.entries(activity_id.names!).map(([activity, caption]) => [
        classUid * 100 + Number(activity),
        `${className}: ${caption}`,
      ]),
    );
    classes[classUid] = { name, category_uid: category, ...shape };
  }
  while (queue.length) {
    const name = queue.pop()!;
    if (!outObjects[name]) outObjects[name] = toShape(flatten(objects, name), name);
  }
  const observableType = outObjects.observable?.attributes.type_id;
  if (observableType) {
    const values = new Set([...(observableType.enum as number[]), ...observableTypes()]);
    observableType.enum = [...values].sort((a, b) => a - b);
  }

  return {
    source: { repository: REPOSITORY, commit },
    version: String(read("version.json").version),
    types: sorted(types),
    classes,
    objects: sorted(outObjects),
  };
}
