/**
 * Converts VPC Flow Log records, one JSON record per line, as docs/ocsf-aws-mapping.md
 * describes. The log writes "-" for a missing value.
 */

import type { NormalizedEvent, Normalizer } from "../normalizer.js";
import type { NetworkActivity, NetworkConnectionInfo, NetworkEndpoint } from "../ocsf/types.js";
import {
  NOT_PROVIDED,
  NO_USABLE_TIME,
  accountScope,
  cloud,
  get,
  logText,
  metadata,
  number,
  plainNumber,
  port,
  readDate,
  readEndpoint,
  readLine,
  wholeNumber,
  type Fields,
} from "./fields.js";

/** The log counts in seconds since 1970. */
export function readSeconds(value: unknown): number | undefined {
  const seconds = number(value);
  const time = seconds === undefined ? NaN : new Date(seconds * 1000).getTime();
  return Number.isNaN(time) ? undefined : time;
}

/** Any text that is not a number is read as a date. */
function readTime(value: unknown): number | undefined {
  return number(value) === undefined ? readDate(logText(value)) : readSeconds(value);
}

function readAction(record: Fields, missing: string[]): Pick<NetworkActivity, "action_id" | "action"> {
  const action = logText(get(record, "action"));
  if (action === "ACCEPT") return { action_id: 1, action: "Allowed" };
  if (action === "REJECT") return { action_id: 2, action: "Denied" };
  if (action) return { action_id: 99, action };
  missing.push("action_id");
  return { action_id: 0 };
}

function readProtocol(record: Fields): Pick<NetworkConnectionInfo, "protocol_num" | "protocol_name"> {
  const protocol_name = logText(get(record, "protocol"));
  const protocol_num = plainNumber(protocol_name);
  if (protocol_num !== undefined) return { protocol_num };
  return protocol_name ? { protocol_name } : {};
}

function withPort(endpoint: NetworkEndpoint, found: number | undefined): NetworkEndpoint {
  return found === undefined ? endpoint : { ...endpoint, port: found };
}

function convertFlow(record: Fields, line: string, time: number, original_time: string | undefined): NormalizedEvent {
  const missing: string[] = [];
  const dstPort = port(get(record, "dstport"));
  const interface_uid = logText(get(record, "interface-id"));
  const account = logText(get(record, "account-id"));
  const end_time = readTime(get(record, "end"));
  const packets = wholeNumber(get(record, "packets"));
  const bytes = wholeNumber(get(record, "bytes"));
  const status_code = logText(get(record, "log-status"));
  if (dstPort === undefined) missing.push("dst_endpoint.port");
  if (!interface_uid) missing.push("device.interface_uid");
  if (!account) missing.push("cloud.account.uid");
  const event: NetworkActivity = {
    class_uid: 4001,
    category_uid: 4,
    activity_id: 6,
    type_uid: 400106,
    time,
    start_time: time,
    ...(end_time !== undefined && { end_time }),
    severity_id: 0,
    metadata: metadata("VPC Flow Logs", original_time, "host", "security_control"),
    cloud: cloud(account),
    device: { type_id: 0, ...(interface_uid ? { interface_uid } : { name: NOT_PROVIDED }) },
    ...readAction(record, missing),
    src_endpoint: withPort(readEndpoint(logText(get(record, "srcaddr")), "src_endpoint", missing), port(get(record, "srcport"))),
    dst_endpoint: withPort(readEndpoint(logText(get(record, "dstaddr")), "dst_endpoint", missing), dstPort),
    connection_info: { direction_id: 0, ...readProtocol(record) },
    ...((packets !== undefined || bytes !== undefined) && {
      traffic: { ...(packets !== undefined && { packets }), ...(bytes !== undefined && { bytes }) },
    }),
    ...(status_code && { status_code }),
    raw_data: line,
  };
  return { event, missing };
}

export const vpcFlowLogs: Normalizer = {
  convert(original, context) {
    const read = readLine(original);
    if ("problem" in read) return read.problem;
    const { record, line } = read;
    const scope = accountScope(logText(get(record, "account-id")), record, ["account-id"], context);
    const start = get(record, "start");
    const time = readTime(start);
    if (time === undefined) return { ...NO_USABLE_TIME, scope };
    return { outcome: "converted", scope, events: [convertFlow(record, line, time, logText(start))] };
  },
};
