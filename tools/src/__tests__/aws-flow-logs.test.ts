/** VPC Flow Logs as OCSF. See aws-cloudtrail.test.ts for where the expected values come from. */

import { describe, expect, it } from "vitest";
import { vpcFlowLogs } from "../aws/flow-logs.js";
import { OCSF_VERSION } from "../ocsf/version.js";
import { NOT_PROVIDED, convertLine, fixtureLines, reasonOf, without, type Json } from "./aws-convert.js";

const START = 1787918400;
const flow: Json = {
  "account-id": "111122223333",
  "interface-id": "eni-example",
  srcaddr: "192.0.2.10",
  dstaddr: "203.0.113.20",
  srcport: "50000",
  dstport: "443",
  protocol: "6",
  packets: "5",
  bytes: "300",
  start: String(START),
  end: String(START + 30),
  action: "ACCEPT",
  "log-status": "OK",
};
const convert = (record: Json) => convertLine(vpcFlowLogs, record);

// Official names: 20261228-aws-event-names/AC-1, 20261228-aws-event-names/AC-2, 20261228-aws-event-names/AC-3
describe("a flow record becomes Network Activity (20261227-aws-normalizers/AC-3)", () => {
  it("with every value that the document names", () => {
    expect(convert(flow)).toEqual({
      event: {
        class_uid: 4001,
        category_uid: 4,
        activity_id: 6,
        type_uid: 400106,
        time: START * 1000,
        start_time: START * 1000,
        end_time: (START + 30) * 1000,
        severity_id: 0,
        metadata: {
          version: OCSF_VERSION,
          product: { name: "VPC Flow Logs", vendor_name: "AWS" },
          profiles: ["cloud", "host", "security_control"],
          original_time: String(START),
        },
        cloud: { provider: "AWS", account: { uid: "111122223333" } },
        device: { type_id: 0, interface_uid: "eni-example" },
        action_id: 1,
        action: "Allowed",
        src_endpoint: { ip: "192.0.2.10", port: 50000 },
        dst_endpoint: { ip: "203.0.113.20", port: 443 },
        connection_info: { direction_id: 0, protocol_num: 6 },
        traffic: { packets: 5, bytes: 300 },
        status_code: "OK",
        raw_data: JSON.stringify(flow),
      },
      names: {
        class_uid: "Network Activity",
        activity_id: "Traffic",
        severity_id: "Unknown",
        "device.type_id": "Unknown",
        action_id: "Allowed",
        "connection_info.direction_id": "Unknown",
      },
      missing: [],
      scope: { type: "account", id: "111122223333" },
    });
  });

  it("the same from an export that writes numbers", () => {
    const names = ["srcport", "dstport", "protocol", "packets", "bytes", "start", "end"];
    const numbers = { ...flow, ...Object.fromEntries(names.map((name) => [name, Number(flow[name])])) };
    expect(without(convert(numbers).event, "raw_data")).toEqual(without(convert(flow).event, "raw_data"));
  });

  it.each<[string, Json, string]>([
    ["REJECT", { action_id: 2, action: "Denied" }, "Denied"],
    ["accept", { action_id: 99, action: "accept" }, "Other"],
  ])("with the action %s", (action, expected, name) => {
    const { event, names, missing } = convert({ ...flow, action });
    expect(event).toMatchObject(expected);
    expect(names.action_id).toBe(name);
    expect(missing).toEqual([]);
  });

  it.each<[unknown, Json]>([
    ["17", { protocol_num: 17 }],
    ["TCP", { protocol_name: "TCP" }],
    ["06", { protocol_name: "06" }],
    ["-", {}],
  ])("with the protocol %s", (protocol, expected) => {
    expect(convert({ ...flow, protocol }).event.connection_info).toEqual({ direction_id: 0, ...expected });
  });
});

// Official names: 20261228-aws-event-names/AC-2
describe("a flow record with gaps (20261227-aws-normalizers/AC-4, 20261227-aws-normalizers/AC-5)", () => {
  const noTraffic = ["action_id", "dst_endpoint.ip", "dst_endpoint.port", "src_endpoint.ip"];

  it("lists what is missing, for each record of the fixture with a time", () => {
    const usable = fixtureLines("flow-logs.jsonl").filter((r) => r["interface-id"] !== "eni-unreadable-time");
    expect(usable.map((r) => [r["interface-id"], convert(r).missing])).toEqual([
      ["eni-complete", []],
      ["eni-nodata", noTraffic],
      ["eni-skipdata", noTraffic],
    ]);
  });

  it.each([
    ["written as -", Object.fromEntries(Object.keys(flow).map((name) => [name, "-"]))],
    ["left out", {}],
  ])("states the gaps in required fields and leaves out the others, when values are %s", (_name, gaps) => {
    const { event, names, missing, scope } = convert({ ...gaps, start: START });
    expect(without(event, "metadata", "raw_data", "time", "start_time")).toEqual({
      class_uid: 4001,
      category_uid: 4,
      activity_id: 6,
      type_uid: 400106,
      severity_id: 0,
      cloud: { provider: "AWS" },
      device: { type_id: 0, name: NOT_PROVIDED },
      action_id: 0,
      src_endpoint: { name: NOT_PROVIDED },
      dst_endpoint: { name: NOT_PROVIDED },
      connection_info: { direction_id: 0 },
    });
    expect(names.action_id).toBe("Unknown");
    expect(missing).toEqual(["action_id", "cloud.account.uid", "device.interface_uid", ...noTraffic.slice(1)]);
    expect(scope).toBe("unknown");
  });

  it("keeps an address that is no IP address as a name", () => {
    const { event, missing } = convert({ ...flow, srcaddr: "a", dstaddr: "b" });
    expect([event.src_endpoint, event.dst_endpoint]).toEqual([{ name: "a", port: 50000 }, { name: "b", port: 443 }]);
    expect(missing).toEqual([]);
  });

  it("leaves out numbers that cannot be right", () => {
    const { event, missing } = convert({ ...flow, srcport: "-1", dstport: "65536", packets: "1.5", bytes: "many", end: "later" });
    expect(event.src_endpoint).toEqual({ ip: "192.0.2.10" });
    expect(event.dst_endpoint).toEqual({ ip: "203.0.113.20" });
    expect(event).not.toHaveProperty("traffic");
    expect(event).not.toHaveProperty("end_time");
    expect(missing).toEqual(["dst_endpoint.port"]);
    expect(convert({ ...flow, srcport: "0", dstport: "65535", bytes: "-" }).event).toMatchObject({
      src_endpoint: { port: 0 },
      dst_endpoint: { port: 65535 },
      traffic: { packets: 5 },
    });
  });

  it("reads a start that is no number as a date", () => {
    const { event } = convert({ ...flow, start: "2026-08-28T12:00:00Z", end: "2026-08-28T12:00:30Z" });
    expect([event.time, event.end_time]).toEqual([START * 1000, (START + 30) * 1000]);
    expect(event.metadata.original_time).toBe("2026-08-28T12:00:00Z");
  });

  it("gives no event without a usable time", () => {
    // The last one is a number, but beyond the range of dates.
    for (const start of [undefined, null, "", " ", "-", true, "not-a-time", "99999999999999"]) {
      expect(reasonOf(vpcFlowLogs, JSON.stringify({ ...flow, start }))).toBe("the record has no usable time");
    }
  });
});
