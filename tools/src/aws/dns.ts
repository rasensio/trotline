/**
 * Converts Route 53 Resolver DNS query logs, one JSON record per line, as
 * docs/ocsf-aws-mapping.md describes.
 */

import type { NormalizedEvent, Normalizer } from "../normalizer.js";
import type { DnsActivity, NetworkEndpoint } from "../ocsf/types.js";
import {
  NOT_PROVIDED,
  NO_USABLE_TIME,
  accountScope,
  cloud,
  get,
  metadata,
  readDate,
  readEndpoint,
  readLine,
  text,
  type Fields,
} from "./fields.js";

/**
 * The results by their name in the log, with the numbers and names of
 * events/network/dns_activity.json in the OCSF source at 2d20903. BADSIG has no number there:
 * it shares 16 with BADVERS in DNS itself.
 */
export const RESULTS = new Map<string, Required<Pick<DnsActivity, "rcode_id" | "rcode">>>([
  ["NOERROR", { rcode_id: 0, rcode: "NoError" }],
  ["FORMERR", { rcode_id: 1, rcode: "FormError" }],
  ["SERVFAIL", { rcode_id: 2, rcode: "ServError" }],
  ["NXDOMAIN", { rcode_id: 3, rcode: "NXDomain" }],
  ["NOTIMP", { rcode_id: 4, rcode: "NotImp" }],
  ["REFUSED", { rcode_id: 5, rcode: "Refused" }],
  ["YXDOMAIN", { rcode_id: 6, rcode: "YXDomain" }],
  ["YXRRSET", { rcode_id: 7, rcode: "YXRRSet" }],
  ["NXRRSET", { rcode_id: 8, rcode: "NXRRSet" }],
  ["NOTAUTH", { rcode_id: 9, rcode: "NotAuth" }],
  ["NOTZONE", { rcode_id: 10, rcode: "NotZone" }],
  ["DSOTYPENI", { rcode_id: 11, rcode: "DSOTYPENI" }],
  ["BADVERS", { rcode_id: 16, rcode: "BADVERS" }],
  ["BADKEY", { rcode_id: 17, rcode: "BADKEY" }],
  ["BADTIME", { rcode_id: 18, rcode: "BADTIME" }],
  ["BADMODE", { rcode_id: 19, rcode: "BADMODE" }],
  ["BADNAME", { rcode_id: 20, rcode: "BADNAME" }],
  ["BADALG", { rcode_id: 21, rcode: "BADALG" }],
  ["BADTRUNC", { rcode_id: 22, rcode: "BADTRUNC" }],
  ["BADCOOKIE", { rcode_id: 23, rcode: "BADCOOKIE" }],
]);

/** The number has no Unknown value: 0 means that there was no error. So it is left out. */
function readResult(record: Fields, missing: string[]): Pick<DnsActivity, "rcode_id" | "rcode"> {
  const result = text(get(record, "rcode"));
  if (result) return RESULTS.get(result) ?? { rcode_id: 99, rcode: result };
  missing.push("rcode_id");
  return {};
}

function readSource(record: Fields, missing: string[]): NetworkEndpoint {
  const address = text(get(record, "srcaddr"));
  const instance_uid = text(get(record, "srcids", "instance"));
  const endpoint = readEndpoint(address, "src_endpoint", missing);
  if (!instance_uid) return endpoint;
  // The instance says who asked, so the words for a missing name are not needed.
  return address ? { ...endpoint, instance_uid } : { instance_uid };
}

function convertQuery(record: Fields, line: string, time: number, original_time: string | undefined): NormalizedEvent {
  const missing: string[] = [];
  const name = text(get(record, "query_name"));
  const type = text(get(record, "query_type"));
  const region = text(get(record, "region"));
  const account = text(get(record, "account_id"));
  if (!name) missing.push("query.hostname");
  if (!region) missing.push("cloud.region");
  if (!account) missing.push("cloud.account.uid");
  const event: DnsActivity = {
    class_uid: 4003,
    category_uid: 4,
    activity_id: 6,
    type_uid: 400306,
    time,
    query_time: time,
    severity_id: 0,
    metadata: metadata("Route 53 Resolver", original_time),
    cloud: cloud(account, region),
    query: { hostname: name?.replace(/\.$/, "") ?? NOT_PROVIDED, ...(type && { type }) },
    ...readResult(record, missing),
    src_endpoint: readSource(record, missing),
    raw_data: line,
  };
  return { event, missing };
}

export const resolverDns: Normalizer = {
  convert(original, context) {
    const read = readLine(original);
    if ("problem" in read) return read.problem;
    const { record, line } = read;
    const scope = accountScope(text(get(record, "account_id")), record, ["account_id"], context);
    const original_time = text(get(record, "query_timestamp"));
    const time = readDate(original_time);
    if (time === undefined) return { ...NO_USABLE_TIME, scope };
    return { outcome: "converted", scope, events: [convertQuery(record, line, time, original_time)] };
  },
};
