/**
 * How OCSF events of any product are filtered and returned: with the names and the fields that the
 * records of the other sources have.
 *
 * The tables below say which places of an event a returned field reads. docs/bundle-manifest.md
 * shows them. A value comes from the checked copy of the event: see ocsf/events.ts. Whether it is
 * missing is decided from the line itself: see gaps.ts.
 */

import { FIRST, get, text } from "../fields.js";
import { NOT_PROVIDED, NOT_READABLE } from "../gap-words.js";
import { checkVersion, ocsfEvents } from "../ocsf/events.js";
import { SEVERITY_NAMES } from "../severity.js";
import type { EventClass } from "../event-classes.js";
import type { ActivityEvent, DnsQuery, FlowLog, Gap, S3AccessLog, SecurityFinding, SignInResult } from "../types.js";
import { callClassOf, severityLevelOf } from "./event-values.js";
import type { KindValues, Once } from "./filter-values.js";
import { RESULT_NAMES, isSupplied, readField, withGaps, type GapLists, type ReturnedField } from "./gaps.js";
import { notShownBy, type ShownField } from "./not-shown.js";
import type { LoadedRecord, SourceFormat } from "./records.js";

/** The top-level fields of the classes that are loaded, as the schema has them. */
export const OCSF_FIELDS =
  "account_switch_type account_switch_type_id action action_id activity_id activity_name actor additional_firewall_rules " +
  "ai_agent ai_capability ai_model ai_status anomaly_analyses answers api app_name app_protocol_name assignee " +
  "assignee_group attacks attestation_list auth_factors auth_protocol auth_protocol_id authentication_token authority " +
  "authorizations category_name category_uid certificate class_name class_uid cloud comment confidence confidence_id " +
  "confidence_score connection_info count cumulative_traffic database databucket delegation device disposition " +
  "disposition_id dst_endpoint duration end_time end_time_dt enrichments evidences finding_info firewall_rule flag_ids " +
  "flags http_request http_response iam_role iam_roles impact impact_id impact_score initiator initiator_id is_alert " +
  "is_cleartext is_declared_incident is_mfa is_new_logon is_remote is_src_dst_assignment_known is_suspected_breach " +
  "ja4_fingerprint_list likelihood likelihood_id likelihood_score load_balancer logon_process logon_type logon_type_id " +
  "malware malware_scan_info message message_context metadata network_observation_point notes observables " +
  "observation_point observation_point_id opcode opcode_id osint packet_list physical_site policies policy priority " +
  "priority_id privileges programmatic_credentials proxy proxy_connection_info proxy_endpoint proxy_http_request " +
  "proxy_http_response proxy_tls proxy_traffic query query_additional query_info query_time query_time_dt raw_data " +
  "raw_data_hash raw_data_size rcode rcode_id remediation resources response_additional response_time response_time_dt " +
  "risk_details risk_level risk_level_id risk_score service session severity severity_id src_endpoint src_url start_time " +
  "start_time_dt status status_code status_detail status_id table ticket tickets time time_dt timezone_offset tls trace " +
  "traffic transaction_id type type_id type_name type_uid unmapped updated_role updated_user url user vendor_attributes " +
  "verdict verdict_id vulnerabilities";

// --- How a field is read ----------------------------------------------------

type Value = string | number | boolean;
type Convert<V extends Value> = (value: unknown, record: LoadedRecord) => V | undefined;

/** In an event without a usable time, the copy has a stand-in time. */
const valueAt = ({ event, time }: LoadedRecord, path: string[]): unknown => (path[0] === "time" ? time : get(event, ...path));

/** The first of these places that the event fills counts, also when it cannot be read there. */
function field<V extends Value = string>(
  paths: string[],
  { as = (value) => value as V | undefined, isGap, rewrites }: { as?: Convert<V> } & Pick<ReturnedField, "isGap" | "rewrites"> = {},
): ReturnedField<V> {
  const from = paths.map((path) => path.split("."));
  const places = { dashIsGap: false, isGap };
  return {
    from,
    ...places,
    read(record) {
      const first = from.find((path) => isSupplied(record.raw, path, places));
      const value = first && valueAt(record, first);
      return value === undefined ? undefined : as(value, record);
    },
    rewrites,
  };
}

/** The value of a field as a filter compares it: "" for a gap. */
function filterText(record: LoadedRecord, returned: ReturnedField): string {
  const { value, gap } = readField(record, returned);
  return gap ? "" : String(value);
}

const isZero = (value: unknown): boolean => value === 0;
const toIso = (value: unknown): string => new Date(value as number).toISOString();
const isTimeOf = (written: string, shown: string): boolean => Number(written) === Date.parse(shown);
const moment = (...paths: string[]) => field(paths, { as: toIso, rewrites: isTimeOf });

/** The time of the event. When it cannot be read, it is returned as written. */
const TIME: ReturnedField<string> = {
  ...moment("time"),
  read: ({ time, timeText }) => (time === undefined ? timeText : toIso(time)),
  isReadable: ({ time }) => time !== undefined,
};

// --- The tables --------------------------------------------------------------

const endpoint = (name: string) => ["ip", "svc_name", "name", "hostname"].map((part) => `${name}.${part}`);
const SOURCE_ADDRESS = field(endpoint("src_endpoint"));
const REGION = field(["cloud.region"]);
const OPERATION = field(["api.operation", "metadata.event_code"]);
const USER_AGENT = field(["http_request.user_agent"]);
/** The account, or what stands in its place. The scope of a record is one of these. */
const SCOPE = field(["cloud.account.uid", "cloud.project_uid", "metadata.tenant_uid"]);
const ERROR_CODE = field(["status_code"]);

/** What an event did, by class and activity. Unknown (0) and Other (99) do not say it. */
const READS = new Map<number, ReadonlySet<number>>([
  [6003, new Set([2, 5])],
  [6005, new Set([1, 4, 8])],
]);
const readOnly: Convert<boolean> = (activity, { event }) => (activity === 99 ? undefined : (READS.get(event.class_uid)?.has(activity as number) ?? false));
const READ_ONLY = field<boolean>(["activity_id"], { as: readOnly, isGap: isZero });

const SIGN_IN_RESULTS = new Map<unknown, SignInResult>([[1, "succeeded"], [2, "failed"]]);
const isResultOf = (written: string, shown: string): boolean => SIGN_IN_RESULTS.get(Number(written)) === shown;

/** The user who acts, and the role. The name comes first, because it is the same in several products. */
const actorPaths = (user: string) => [...["name", "email_addr", "uid", "uid_alt"].map((part) => `${user}.${part}`), "actor.iam_role.name", "actor.iam_role.uid"];

const callFields = (user: string, services: string[]) => ({
  eventTime: TIME,
  service: field(services),
  operation: OPERATION,
  region: REGION,
  sourceIP: SOURCE_ADDRESS,
  userAgent: USER_AGENT,
  eventCategory: field(["category_name"]),
  readOnly: READ_ONLY,
  actor: field(actorPaths(user)),
  recipientAccountId: field(["cloud.account.uid"]),
});
/** The user of a sign-in is who acts. In a change of a user, it is who was changed. */
const SIGN_IN = callFields("user", ["api.service.name", "service.name"]);
const CALL = callFields("actor.user", ["api.service.name"]);
const SIGN_IN_DETAILS = { scope: SCOPE, errorCode: ERROR_CODE, accessKeyId: field(["user.credential_uid"]), signInResult: field<number>(["status_id"], { rewrites: isResultOf }) };
const CALL_DETAILS = { scope: SCOPE, errorCode: ERROR_CODE, accessKeyId: field(["actor.user.credential_uid"]) };

const S3_LIKE = {
  bucket: field(["databucket.name"]),
  httpStatus: field(["http_response.code"], { as: String }),
  userAgent: USER_AGENT,
};
const DATA_ACCESS = { eventTime: TIME, operation: OPERATION, sourceIP: SOURCE_ADDRESS, actor: field(actorPaths("actor.user")), ...S3_LIKE };
const ACCESS_LOG = { time: TIME, bucket: S3_LIKE.bucket, remoteIp: SOURCE_ADDRESS, requester: DATA_ACCESS.actor, operation: OPERATION, httpStatus: S3_LIKE.httpStatus, userAgent: USER_AGENT };
const DATA_DETAILS = {
  scope: SCOPE,
  key: field(["databucket.file.path", "databucket.file.name"]),
  errorCode: ERROR_CODE,
  bytesSent: field<number>(["http_response.body_length"]),
};

const resultText: Convert<string> = (code, { event }) => (typeof code === "number" ? (RESULT_NAMES.get(code) ?? text(get(event, "rcode"))) : text(code));
const DNS_LOOKUP = {
  eventTime: TIME,
  region: REGION,
  sourceIP: SOURCE_ADDRESS,
  queryName: field(["query.hostname"]),
  queryType: field(["query.type"]),
  rcode: field(["rcode_id", "rcode"], { as: resultText, rewrites: (written, shown) => RESULT_NAMES.get(Number(written)) === shown }),
};
const DNS_QUERY = { queryTimestamp: TIME, queryName: DNS_LOOKUP.queryName, queryType: DNS_LOOKUP.queryType, rcode: DNS_LOOKUP.rcode, srcAddr: SOURCE_ADDRESS, region: REGION };
const DNS_DETAILS = { scope: SCOPE, srcInstance: field(["src_endpoint.instance_uid"]) };

const ACTIONS = new Map<unknown, string>([[1, "ACCEPT"], [2, "REJECT"]]);
const actionText: Convert<string> = (action, { event }) => (typeof action === "number" ? (ACTIONS.get(action) ?? text(get(event, "action"))) : text(action));
const FLOW = {
  end: moment("end_time"),
  interfaceId: field(["device.interface_uid", "src_endpoint.interface_uid"]),
  dstAddr: field(endpoint("dst_endpoint")),
  srcPort: field<number>(["src_endpoint.port"]),
  dstPort: field<number>(["dst_endpoint.port"]),
  protocol: field(["connection_info.protocol_num", "connection_info.protocol_name"], { as: String }),
  packets: field<number>(["traffic.packets"]),
  bytes: field<number>(["traffic.bytes"]),
  action: field(["action_id", "action"], { as: actionText, isGap: isZero, rewrites: (written, shown) => ACTIONS.get(Number(written)) === shown }),
  logStatus: ERROR_CODE,
};
const CONNECTION = { eventTime: TIME, sourceIP: SOURCE_ADDRESS, ...FLOW };
const { end, interfaceId, ...flowRest } = FLOW;
const FLOW_LOG = { start: TIME, end, interfaceId, srcAddr: SOURCE_ADDRESS, ...flowRest };
const FLOW_DETAILS = { scope: SCOPE };

const FINDING = {
  id: field(["finding_info.uid"]),
  type: field([`finding_info.types.${FIRST}`]),
  vendorScore: field<number>(["risk_score"]),
  title: field(["finding_info.title"]),
  description: field(["finding_info.desc"]),
  region: REGION,
  resource: field([`resources.${FIRST}.type`]),
  createdAt: moment("finding_info.created_time", "time"),
};
const FINDING_DETAILS = {
  scope: SCOPE,
  severity: field<number>(["severity_id"], { rewrites: (written, shown) => SEVERITY_NAMES[Number(written) as keyof typeof SEVERITY_NAMES] === shown }),
};

/** The fields that an answer shows of these classes, with their places. The document and the tests read this. */
export const OCSF_TABLES: { classes: number[]; fields: Record<string, ShownField> }[] = [
  { classes: [3002], fields: { ...SIGN_IN, ...SIGN_IN_DETAILS } },
  { classes: [6003, 3007, 3008], fields: { ...CALL, ...CALL_DETAILS } },
  { classes: [6005], fields: { ...DATA_ACCESS, ...DATA_DETAILS } },
  { classes: [6005], fields: { ...ACCESS_LOG, ...DATA_DETAILS } },
  { classes: [4003], fields: { ...DNS_LOOKUP, ...DNS_DETAILS } },
  { classes: [4003], fields: { ...DNS_QUERY, ...DNS_DETAILS } },
  { classes: [4001], fields: { ...CONNECTION, ...FLOW_DETAILS } },
  { classes: [4001], fields: { ...FLOW_LOG, ...FLOW_DETAILS } },
  { classes: [2004], fields: { ...FINDING, ...FINDING_DETAILS } },
];

// --- Whether an event failed --------------------------------------------------

const STATUS = field<number>(["status_id"], { isGap: isZero });
const HTTP_STATUS = field<number>(["http_response.code"]);

/** The status counts, and only without one the code of the response. A gap when neither says it. */
function resultOf(record: LoadedRecord): "failed" | "succeeded" | Gap {
  const { value: status, gap } = readField(record, STATUS);
  if (status === 2) return "failed";
  if (status === 1) return "succeeded";
  if (gap !== "notProvided") return "notReadable";
  const { value: code, gap: codeGap } = readField(record, HTTP_STATUS);
  return codeGap ?? ((code as number) >= 400 ? "failed" : "succeeded");
}

const isFailure = (record: LoadedRecord): boolean => resultOf(record) === "failed";

/**
 * Null means that the event did not fail. When it does not say so, or gives no code for a failure,
 * that is a gap: null would look like a success.
 */
function errorOf(record: LoadedRecord): { errorCode: string | null; gap?: Gap } {
  const result = resultOf(record);
  if (result === "succeeded") return { errorCode: null };
  if (result !== "failed") return { errorCode: result === "notProvided" ? NOT_PROVIDED : NOT_READABLE, gap: result };
  const { value, gap } = readField(record, ERROR_CODE);
  return { errorCode: value, gap };
}

const withGap = (gaps: GapLists, name: string, gap: Gap | undefined): GapLists => (gap ? { ...gaps, [gap]: [...(gaps[gap] ?? []), name] } : gaps);

// --- The answers --------------------------------------------------------------

/** What every event of a search over all classes starts with. */
const startOf = ({ scope, id }: LoadedRecord, eventClass: EventClass) => ({ scope, class: eventClass, source: "ocsf" as const, original: { id } });
const ownStart = ({ scope, id }: LoadedRecord) => ({ scope, original: { id } });
/** A value that can be null: null is an answer there. */
const orNull = <V extends Value>(record: LoadedRecord, returned: ReturnedField<V>): V | null => returned.read(record) ?? null;

const isSignIn = ({ event }: LoadedRecord): boolean => event.class_uid === 3002;
const callFieldsOf = (record: LoadedRecord) => (isSignIn(record) ? SIGN_IN : CALL);

const LOGOFF = 2;
const signInResultOf = ({ event }: LoadedRecord): SignInResult | undefined =>
  event.class_uid === 3002 && event.activity_id !== LOGOFF ? (SIGN_IN_RESULTS.get(event.status_id) ?? "unclear") : undefined;

const [notShownInSignIn, notShownInCall, notShownInDataAccess, notShownInAccessLog, notShownInDnsLookup, notShownInDnsQuery, notShownInConnection, notShownInFlowLog, notShownInFinding] =
  OCSF_TABLES.map(({ fields }) => notShownBy(fields, OCSF_FIELDS));

function toCall(record: LoadedRecord): ActivityEvent {
  const { values, gaps } = withGaps(record, callFieldsOf(record));
  const { actor, recipientAccountId, ...call } = values;
  const { errorCode, gap } = errorOf(record);
  const signInResult = signInResultOf(record);
  const event = {
    ...startOf(record, callClassOf(record)),
    ...call,
    errorCode,
    ...(signInResult && { signInResult }),
    actor,
    accessKeyId: orNull(record, (isSignIn(record) ? SIGN_IN_DETAILS : CALL_DETAILS).accessKeyId),
    recipientAccountId,
    ...withGap(gaps, "errorCode", gap),
  };
  return { ...event, ...(isSignIn(record) ? notShownInSignIn : notShownInCall)(record, event) };
}

/** What both answers for data access have beside their named fields. */
function accessDetails(record: LoadedRecord, gaps: GapLists) {
  const { errorCode, gap } = errorOf(record);
  return { key: DATA_DETAILS.key.read(record) ?? "", errorCode, bytesSent: orNull(record, DATA_DETAILS.bytesSent), gaps: withGap(gaps, "errorCode", gap) };
}

function toDataAccess(record: LoadedRecord): ActivityEvent {
  const { values, gaps: found } = withGaps(record, DATA_ACCESS);
  const { httpStatus, userAgent, ...request } = values;
  const { key, errorCode, bytesSent, gaps } = accessDetails(record, found);
  const event = { ...startOf(record, "data-access"), ...request, key, httpStatus, errorCode, bytesSent, userAgent, ...gaps };
  return { ...event, ...notShownInDataAccess(record, event) };
}

function toAccessLog(record: LoadedRecord): S3AccessLog {
  const { values, gaps: found } = withGaps(record, ACCESS_LOG);
  const { httpStatus, userAgent, ...request } = values;
  const { key, errorCode, bytesSent, gaps } = accessDetails(record, found);
  const event = { ...ownStart(record), ...request, key, httpStatus, errorCode, bytesSent, userAgent, ...gaps };
  return { ...event, ...notShownInAccessLog(record, event) };
}

function toDnsLookup(record: LoadedRecord): ActivityEvent {
  const { values, gaps } = withGaps(record, DNS_LOOKUP);
  const event = { ...startOf(record, "dns-lookup"), ...values, srcInstance: orNull(record, DNS_DETAILS.srcInstance), ...gaps };
  return { ...event, ...notShownInDnsLookup(record, event) };
}

function toDnsQuery(record: LoadedRecord): DnsQuery {
  const { values, gaps } = withGaps(record, DNS_QUERY);
  const { region, ...query } = values;
  const event = { ...ownStart(record), ...query, srcInstance: orNull(record, DNS_DETAILS.srcInstance), region, ...gaps };
  return { ...event, ...notShownInDnsQuery(record, event) };
}

function toConnection(record: LoadedRecord): ActivityEvent {
  const { values, gaps } = withGaps(record, CONNECTION);
  const event = { ...startOf(record, "network-connection"), ...values, ...gaps };
  return { ...event, ...notShownInConnection(record, event) };
}

function toFlowLog(record: LoadedRecord): FlowLog {
  const { values, gaps } = withGaps(record, FLOW_LOG);
  const event = { ...ownStart(record), ...values, ...gaps };
  return { ...event, ...notShownInFlowLog(record, event) };
}

function toFinding(record: LoadedRecord): SecurityFinding {
  const { values, gaps } = withGaps(record, FINDING);
  const { id, type, ...rest } = values;
  const event = { ...ownStart(record), id, type, severity: SEVERITY_NAMES[severityLevelOf(record)], ...rest, ...gaps };
  return { ...event, ...notShownInFinding(record, event) };
}

// --- What filters read ---------------------------------------------------------

/** Every name and ID of who acts, so that a search finds a person by each of them. */
const everyNameOf = (record: LoadedRecord, { from }: ReturnedField): string =>
  [...new Set(from.flatMap((path) => text(get(record.event, ...path)) ?? []))].join("\n");

const lacksField = (record: LoadedRecord, ...fields: ReturnedField[]): boolean => fields.some((returned) => readField(record, returned).gap === "notProvided");

function valuesOf(record: LoadedRecord, { text: once, shown }: Once): KindValues {
  const word = (returned: ReturnedField) => once(filterText(record, returned));
  const group = (returned: ReturnedField<string>) => shown(readField<string>(record, returned));
  const { event } = record;
  switch (event.class_uid) {
    case 6005: {
      const { operation, actor, sourceIP, bucket, userAgent } = DATA_ACCESS;
      return {
        kind: "dataAccess", bucket: word(bucket), key: word(DATA_DETAILS.key), operation: word(operation), source: word(sourceIP), failed: isFailure(record),
        sourceNotProvided: lacksField(record, sourceIP), actor: once(everyNameOf(record, actor)), userAgent: word(userAgent), readOnly: orNull(record, READ_ONLY),
        groups: { operation: group(operation), actor: group(actor), sourceIP: group(sourceIP) },
      };
    }
    case 4003: {
      const { queryName, sourceIP, region } = DNS_LOOKUP;
      return {
        kind: "dnsLookups", queryName: word(queryName), source: word(sourceIP), instance: once(orNull(record, DNS_DETAILS.srcInstance)),
        sourceNotProvided: lacksField(record, sourceIP), region: word(region), groups: { sourceIP: group(sourceIP), region: group(region) },
      };
    }
    case 4001: {
      const { sourceIP, dstAddr, dstPort, action } = CONNECTION;
      return {
        kind: "connections", source: word(sourceIP), target: word(dstAddr), targetPort: orNull(record, dstPort), action: word(action),
        addressNotProvided: lacksField(record, sourceIP, dstAddr), groups: { sourceIP: group(sourceIP) },
      };
    }
    case 2004: {
      const { region, type, title, description, resource, vendorScore } = FINDING;
      return {
        kind: "findings", region: word(region), regionNotProvided: lacksField(record, region), type: word(type), title: word(title), description: word(description),
        resourceType: once(orNull(record, resource)), level: severityLevelOf(record), score: orNull(record, vendorScore) ?? 0,
      };
    }
    default: {
      const { operation, service, region, sourceIP, actor, userAgent } = callFieldsOf(record);
      return {
        kind: "calls", class: callClassOf(record), operation: word(operation), service: word(service), region: word(region), sourceIP: word(sourceIP),
        actor: once(everyNameOf(record, actor)), userAgent: word(userAgent), readOnly: orNull(record, READ_ONLY), failed: isFailure(record),
        groups: { operation: group(operation), actor: group(actor), sourceIP: group(sourceIP), region: group(region), service: group(service) },
      };
    }
  }
}

/** A file with one OCSF event in each line. */
export const OCSF: SourceFormat = {
  normalizer: ocsfEvents,
  check: checkVersion,
  valuesOf,
  withStandInTime: (raw) => ({ ...raw, time: 0 }),
  timeTextOf: (raw) => text(raw.time) ?? "",
  kinds: {
    calls: { gapFields: CALL, gapFieldsOf: callFieldsOf, shape: { event: toCall } },
    dataAccess: { gapFields: DATA_ACCESS, shape: { event: toDataAccess, own: toAccessLog } },
    dnsLookups: { gapFields: DNS_LOOKUP, shape: { event: toDnsLookup, own: toDnsQuery } },
    connections: { gapFields: CONNECTION, shape: { event: toConnection, own: toFlowLog } },
    findings: { gapFields: FINDING, shape: { own: toFinding } },
  },
};
