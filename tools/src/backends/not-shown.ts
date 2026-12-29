/**
 * Says what a compact event leaves out: the names of the fields of the original record that hold
 * a value which the event does not show, and the kinds of secret in them.
 *
 * Record content is untrusted, and so are the names of its fields. Anyone who can write to a log
 * can choose them, so they must not make an answer long.
 */

import { FIRST, isFields } from "../fields.js";
import { hideInJson } from "../secrets/hide.js";
import type { ReturnedEvent } from "../types.js";
import type { LoadedRecord } from "./records.js";
import type { ReturnedField } from "./gaps.js";

export type NotShown = Pick<ReturnedEvent, "notShown" | "notShownMore" | "secretsNotShown">;

/** Where a returned field gets its value from. */
export type ShownField = Pick<ReturnedField, "from" | "rewrites"> & { dashIsGap?: boolean };

/** No documented name is longer. A longer one is never cut: a part of it could hold a part of a secret that is then not recognized. */
const MAX_NAME = 64;
/** For all names of one event, as the answer writes them. */
const MAX_NAMES = 600;

/** The fields that a source documents. They are listed first, so that planted names cannot push them out. */
export const DOCUMENTED = {
  cloudTrail:
    "eventVersion userIdentity eventTime eventSource eventName awsRegion sourceIPAddress userAgent errorCode errorMessage " +
    "requestParameters responseElements additionalEventData requestID eventID eventType apiVersion managementEvent readOnly " +
    "resources recipientAccountId serviceEventDetails sharedEventID vpcEndpointId vpcEndpointAccountId eventCategory addendum " +
    "sessionCredentialFromConsole eventContext edgeDeviceDetails tlsDetails",
  findings:
    "SchemaVersion AccountId Region Partition Id Arn Type Resource Service Severity CreatedAt UpdatedAt Title Description Confidence " +
    "schemaVersion accountId region partition id arn type resource service severity createdAt updatedAt title description confidence",
  dns:
    "version account_id region vpc_id query_timestamp query_name query_type query_class rcode answers srcaddr srcport transport " +
    "srcids firewall_rule_group_id firewall_rule_action firewall_domain_list_id",
  flowLogs:
    "version account-id interface-id srcaddr dstaddr srcport dstport protocol packets bytes start end action log-status vpc-id " +
    "subnet-id instance-id tcp-flags type pkt-srcaddr pkt-dstaddr region az-id sublocation-type sublocation-id pkt-src-aws-service " +
    "pkt-dst-aws-service flow-direction traffic-path ecs-cluster-arn ecs-cluster-name ecs-container-instance-arn " +
    "ecs-container-instance-id ecs-container-id ecs-second-container-id ecs-service-name ecs-task-definition-arn ecs-task-arn " +
    "ecs-task-id reject-reason",
  s3Access:
    "owner bucket time remote_ip requester request_id operation key request_uri http_status error_code bytes_sent object_size " +
    "total_time turnaround referer user_agent version_id host_id signature_version cipher_suite authentication_type host_header " +
    "tls_version access_point_arn acl_required",
};

/** The places that returned fields read, one name of the path at a time. */
interface Place {
  inner: Map<string, Place>;
  /** The returned fields that read this place, by name. */
  fields: [name: string, field: ShownField][];
}
const newPlace = (): Place => ({ inner: new Map(), fields: [] });

function placesOf(fields: Record<string, ShownField>): Place {
  const root = newPlace();
  for (const [name, field] of Object.entries(fields)) {
    for (const path of field.from) {
      let place = root;
      for (const part of path) {
        const next = place.inner.get(part) ?? newPlace();
        place.inner.set(part, next);
        place = next;
      }
      place.fields.push([name, field]);
    }
  }
  return root;
}

/**
 * How long this name is in the answer. One character can take six there, and the marker that
 * hides a secret can be longer than the secret.
 */
const lengthInAnswer = (name: string): number => hideInJson(JSON.stringify(name)).text.length;

/** Lists names until they are too long. */
function listNames(names: string[], documented: ReadonlySet<string>): Pick<NotShown, "notShown" | "notShownMore"> {
  const known = names.filter((name) => documented.has(name));
  const others = names.filter((name) => !documented.has(name) && name.length <= MAX_NAME).sort((a, b) => a.length - b.length);
  const listed: string[] = [];
  let total = 0;
  for (const name of [...known, ...others]) {
    total += lengthInAnswer(name);
    if (total > MAX_NAMES) break;
    listed.push(name);
  }
  const more = names.length - listed.length;
  return { ...(listed.length > 0 && { notShown: listed }), ...(more > 0 && { notShownMore: more }) };
}

/**
 * The top-level fields in which an object has the same name twice. Parsing keeps only the last
 * value of such a name, so the others can be seen only in the text. The text must be valid JSON.
 */
export function repeatedIn(json: string): Set<string> {
  const repeated = new Set<string>();
  /** The names so far of each object that is open. A list has none. */
  const open: (Set<string> | undefined)[] = [];
  let field = "";
  let nameIsNext = false;
  for (let i = 0; i < json.length; i++) {
    const c = json[i];
    if (c === "{" || c === "[") {
      nameIsNext = c === "{";
      open.push(nameIsNext ? new Set() : undefined);
    } else if (c === "}" || c === "]") open.pop();
    else if (c === ",") nameIsNext = open.at(-1) !== undefined;
    else if (c === '"') {
      const start = i;
      for (i++; json[i] !== '"'; i++) if (json[i] === "\\") i++;
      if (!nameIsNext) continue;
      nameIsNext = false;
      const name = JSON.parse(json.slice(start, i + 1)) as string;
      if (open.length === 1) field = name;
      const names = open.at(-1)!;
      if (names.has(name)) repeated.add(field);
      names.add(name);
    }
  }
  return repeated;
}

/** The kinds of secret in these fields. When a name is repeated, parsing lost a value, so the whole text is searched. */
function secretsIn(record: LoadedRecord, names: string[], isRepeated: boolean): string[] {
  if (isRepeated) return Object.keys(hideInJson(record.original).hidden);
  let json: string;
  try {
    json = JSON.stringify(Object.fromEntries(names.map((name) => [name, record.raw[name]])));
  } catch {
    // It is nested too deeply to be written again. The whole record can name a kind too many, but none too few.
    json = record.original;
  }
  return Object.keys(hideInJson(json).hidden);
}

/**
 * Makes the function that says what the events of one shape leave out. `fields` are the returned
 * fields, by name, with the places in the record that they show.
 *
 * A value is shown only when a returned field reads its place and returns the same text. The same
 * text in another place does not count: it could mean something else there.
 */
export function notShownBy(fields: Record<string, ShownField>, documentedNames: string): (record: LoadedRecord, event: object) => NotShown {
  const root = placesOf(fields);
  const documented = new Set(documentedNames.split(" "));
  const dashIsGap = Object.values(fields).some((field) => field.dashIsGap);

  return (record, event) => {
    const returned = event as Record<string, unknown> & Pick<ReturnedEvent, "scope">;
    const isShown = ([name, field]: Place["fields"][number], written: string) => {
      const value = name === "scope" ? returned.scope !== "unknown" && returned.scope.id : returned[name];
      if (value === undefined || value === null) return false;
      return String(value) === written || field.rewrites?.(written, String(value)) === true;
    };
    /** Whether anything in this value is not shown. It keeps its own list, so that deeply nested evidence cannot exhaust the call stack. */
    const holdsMore = (top: unknown, topPlace: Place | undefined): boolean => {
      const open: { value: unknown; place: Place | undefined }[] = [{ value: top, place: topPlace }];
      for (let next = open.pop(); next; next = open.pop()) {
        const { value, place } = next;
        if (value === null || value === "" || (dashIsGap && value === "-")) continue;
        if (Array.isArray(value)) value.forEach((item, i) => open.push({ value: item, place: i === 0 ? place?.inner.get(FIRST) : undefined }));
        else if (isFields(value)) for (const name of Object.keys(value)) open.push({ value: value[name], place: place?.inner.get(name) });
        else if (!place?.fields.some((field) => isShown(field, String(value)))) return true;
      }
      return false;
    };

    const repeated = repeatedIn(record.original);
    const names = Object.keys(record.raw).filter((name) => repeated.has(name) || holdsMore(record.raw[name], root.inner.get(name)));
    if (names.length === 0) return {};
    const secretsNotShown = secretsIn(record, names, repeated.size > 0);
    return { ...listNames(names, documented), ...(secretsNotShown.length > 0 && { secretsNotShown }) };
  };
}
