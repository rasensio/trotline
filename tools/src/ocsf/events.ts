/**
 * Reads lines that already are OCSF events, whichever product wrote them.
 *
 * Only the fields that the tools read are copied, and only when each has the right type. So the
 * code after this never meets a list where it expects a text. The copy is no complete event: the
 * line itself holds the rest.
 *
 * Record content is untrusted. Nothing here quotes it, except a version in the usual form.
 */

import { FIRST, get, isFields, isUnreadable, type Fields } from "../fields.js";
import type { Conversion, Normalizer, SourceContext } from "../normalizer.js";
import type { ScopeType } from "../scope.js";
import type { OcsfEvent } from "./types.js";
import { OCSF_VERSION } from "./version.js";

// --- The version ---

/** Longer than any real version, and too short to carry a message. */
const VERSION_FORM = /^\d{1,3}\.\d{1,3}\.\d{1,3}(?:-dev|-rc\.\d)?$/;

/** Whether a line can be used. An event of another version refuses its whole file, also when its class is not known. */
export function checkVersion(raw: Fields): "usable" | "notParsed" | { refused: string } {
  const version = get(raw, "metadata", "version");
  if (version === OCSF_VERSION) return "usable";
  if (version === undefined || version === null || version === "") return "notParsed";
  const isShown = typeof version === "string" && VERSION_FORM.test(version);
  const found = isShown ? `OCSF version ${version}` : "an OCSF version that cannot be read";
  return { refused: `an event has ${found}. Only version ${OCSF_VERSION} can be loaded.` };
}

// --- The fields ---

/** Each gives the value when it has the type, else undefined. */
const TYPES = {
  text: (value: unknown) => (typeof value === "string" && value !== "" ? value : undefined),
  /** A number counts too. An ID that was dropped would let the event look like part of another scope. */
  id: (value: unknown) => {
    if (typeof value === "number") return String(value);
    return typeof value === "string" && value.trim() !== "" ? value : undefined;
  },
  whole: (value: unknown) => (Number.isSafeInteger(value) ? value : undefined),
  number: (value: unknown) => (Number.isFinite(value) ? value : undefined),
  /** Milliseconds since 1970 that a date can hold. */
  time: (value: unknown) => (Number.isInteger(value) && !Number.isNaN(new Date(value as number).getTime()) ? value : undefined),
};
type FieldType = keyof typeof TYPES;

/** The fields to copy, as paths with a space between them. */
type Copied = { [T in FieldType]?: string };

const COMMON: Copied = {
  text:
    "category_name status_code cloud.region metadata.event_code api.operation api.service.name " +
    "actor.user.name actor.user.email_addr actor.user.uid actor.user.uid_alt actor.user.credential_uid actor.iam_role.name actor.iam_role.uid",
  whole: "activity_id severity_id status_id cloud.account.type_id",
  id: "cloud.account.uid cloud.project_uid metadata.tenant_uid",
};
const SOURCE = "src_endpoint.ip src_endpoint.svc_name src_endpoint.name src_endpoint.hostname";
const CALL: Copied = { text: `${SOURCE} http_request.user_agent`, whole: "http_response.code" };

/** What an event of a class has. */
interface EventClass {
  copied: Copied[];
  /** The fields without which an analyst could draw a wrong conclusion. */
  expected: string[];
}
const CALL_EXPECTED = ["api.operation", "actor.user.uid", "src_endpoint.ip", "status_id"];

const CLASSES = new Map<unknown, EventClass>([
  [6003, { copied: [CALL], expected: CALL_EXPECTED }],
  [
    3002,
    { copied: [CALL, { text: "service.name user.name user.email_addr user.uid user.uid_alt user.credential_uid" }], expected: ["user.uid", "src_endpoint.ip", "status_id"] },
  ],
  [3007, { copied: [CALL], expected: CALL_EXPECTED }],
  [3008, { copied: [CALL], expected: CALL_EXPECTED }],
  [
    2004,
    {
      copied: [
        {
          text: `finding_info.uid finding_info.title finding_info.desc finding_info.types.${FIRST} resources.${FIRST}.type`,
          number: "risk_score",
          time: "finding_info.created_time",
        },
      ],
      expected: ["finding_info.uid", "severity_id"],
    },
  ],
  [
    4003,
    {
      copied: [{ text: `${SOURCE} src_endpoint.instance_uid query.hostname query.type rcode`, whole: "rcode_id" }],
      expected: ["query.hostname", "src_endpoint.ip", "rcode_id"],
    },
  ],
  [
    4001,
    {
      copied: [
        {
          text:
            `${SOURCE} src_endpoint.interface_uid dst_endpoint.ip dst_endpoint.svc_name dst_endpoint.name dst_endpoint.hostname ` +
            "device.interface_uid connection_info.protocol_name action",
          whole: "src_endpoint.port dst_endpoint.port connection_info.protocol_num traffic.packets traffic.bytes action_id",
          time: "end_time",
        },
      ],
      expected: ["src_endpoint.ip", "dst_endpoint.ip", "dst_endpoint.port", "action_id"],
    },
  ],
  [
    6005,
    {
      copied: [CALL, { text: "databucket.name databucket.file.path databucket.file.name", whole: "http_response.body_length" }],
      expected: [...CALL_EXPECTED, "databucket.name"],
    },
  ],
]);

const pathsOf = (copied: Copied): { path: string[]; read: (value: unknown) => unknown }[] =>
  Object.entries(copied).flatMap(([type, paths]) => paths.split(" ").map((path) => ({ path: path.split("."), read: TYPES[type as FieldType] })));

/** By class number, so that this is worked out once and not for each line. */
const FIELDS = new Map([...CLASSES].map(([number, { copied }]) => [number, [COMMON, ...copied].flatMap(pathsOf)]));

/** The paths that are copied from an event of this class. */
export const copiedFrom = (classUid: number): string[] => (FIELDS.get(classUid) ?? []).map(({ path }) => path.join("."));

/** Writes a value into the copy, and makes the objects and lists on the way. */
function put(copy: Fields, path: string[], value: unknown): void {
  let inner: Record<string, unknown> | unknown[] = copy;
  path.forEach((name, i) => {
    const key = name === FIRST ? 0 : name;
    const at = inner as Record<string | number, unknown>;
    if (i === path.length - 1) at[key] = value;
    else inner = (at[key] ??= path[i + 1] === FIRST ? [] : {}) as Fields | unknown[];
  });
}

// --- The scope ---

/** The types of account in OCSF that are a scope of another type here. */
const ACCOUNT_TYPES = new Map<unknown, "project" | "subscription">([[11, "project"], [13, "subscription"]]);

/** Where an event can name its scope. The first place that is there counts, also when it cannot be read. */
const SCOPE_PLACES: { path: string[]; typeOf(raw: Fields): ScopeType }[] = [
  { path: ["cloud", "account", "uid"], typeOf: (raw) => ACCOUNT_TYPES.get(get(raw, "cloud", "account", "type_id")) ?? "account" },
  { path: ["cloud", "project_uid"], typeOf: () => "project" },
  { path: ["metadata", "tenant_uid"], typeOf: () => "tenant" },
];

/** The scope that the event itself names. */
function scopeOf(raw: Fields, context: SourceContext): Conversion["scope"] {
  for (const { path, typeOf } of SCOPE_PLACES) {
    const id = TYPES.id(get(raw, ...path));
    if (id) return { type: typeOf(raw), id };
    if (isUnreadable(raw, ...path)) return "unreadable";
  }
  return context.scope;
}

// --- The normalizer ---

/** A copy of an event that is nested too deep to be written comes as an object. */
function parsed(line: unknown): unknown {
  try {
    return typeof line === "string" ? JSON.parse(line) : line;
  } catch {
    return undefined;
  }
}

export const ocsfEvents: Normalizer = {
  convert(original, context): Conversion {
    const raw = parsed(original);
    if (!isFields(raw)) return { outcome: "unparsed", reason: "the line is not a JSON object" };
    if (checkVersion(raw) !== "usable") return { outcome: "unparsed", reason: "the event does not have the OCSF version that can be loaded" };
    const scope = scopeOf(raw, context);
    const { class_uid } = raw;
    const fields = FIELDS.get(class_uid);
    if (!fields) return { outcome: "unclassified", reason: "the class of the event is not one that is loaded", scope };
    const time = TYPES.time(raw.time);
    if (time === undefined) return { outcome: "unparsed", reason: "the event has no usable time", scope };

    const copy: Fields = { class_uid, time, metadata: { version: OCSF_VERSION } };
    for (const { path, read } of fields) {
      const value = read(get(raw, ...path));
      if (value !== undefined) put(copy, path, value);
    }
    const missing = CLASSES.get(class_uid)!.expected.filter((path) => get(copy, ...path.split(".")) === undefined);
    // Each field in it has the type of the schema. Those that are not copied are not there.
    return { outcome: "converted", scope, events: [{ event: copy as unknown as OcsfEvent, missing }] };
  },
};
