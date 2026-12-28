/** DNS query logs as OCSF. See aws-cloudtrail.test.ts for where the expected values come from. */

import { describe, expect, it } from "vitest";
import { resolverDns } from "../aws/dns.js";
import { OCSF_VERSION } from "../ocsf/version.js";
import { NOT_PROVIDED, convertLine, fixtureLines, reasonOf, without, type Json } from "./aws-convert.js";

const TIME = "2026-08-28T12:00:00Z";
const query: Json = {
  account_id: "111122223333",
  region: "us-east-1",
  query_timestamp: TIME,
  query_name: "www.example.com.",
  query_type: "A",
  rcode: "NXDOMAIN",
  srcaddr: "192.0.2.10",
  srcids: { instance: "i-example" },
};
const convert = (record: Json) => convertLine(resolverDns, record);

// Official names: 20261228-aws-event-names/AC-1, 20261228-aws-event-names/AC-2, 20261228-aws-event-names/AC-3
describe("a DNS query becomes DNS Activity (20261227-aws-normalizers/AC-3)", () => {
  it("with every value that the document names", () => {
    expect(convert(query)).toEqual({
      event: {
        class_uid: 4003,
        category_uid: 4,
        activity_id: 6,
        type_uid: 400306,
        time: Date.parse(TIME),
        query_time: Date.parse(TIME),
        severity_id: 0,
        metadata: {
          version: OCSF_VERSION,
          product: { name: "Route 53 Resolver", vendor_name: "AWS" },
          profiles: ["cloud"],
          original_time: TIME,
        },
        cloud: { provider: "AWS", account: { uid: "111122223333" }, region: "us-east-1" },
        query: { hostname: "www.example.com", type: "A" },
        rcode_id: 3,
        rcode: "NXDomain",
        src_endpoint: { ip: "192.0.2.10", instance_uid: "i-example" },
        raw_data: JSON.stringify(query),
      },
      names: { class_uid: "DNS Activity", activity_id: "Traffic", severity_id: "Unknown", rcode_id: "NXDomain" },
      missing: [],
      scope: { type: "account", id: "111122223333" },
    });
  });

  // The third value is the text in the event. It is also the official name of the number, except
  // where a fourth value gives that name. Both are written by hand, and the name is compared
  // with the schema copy.
  it.each<[string, number, string, string?]>([
    ["NOERROR", 0, "NoError"],
    ["FORMERR", 1, "FormError"],
    ["SERVFAIL", 2, "ServError"],
    ["NXDOMAIN", 3, "NXDomain"],
    ["NOTIMP", 4, "NotImp"],
    ["REFUSED", 5, "Refused"],
    ["YXDOMAIN", 6, "YXDomain"],
    ["YXRRSET", 7, "YXRRSet"],
    ["NXRRSET", 8, "NXRRSet"],
    ["NOTAUTH", 9, "NotAuth"],
    ["NOTZONE", 10, "NotZone"],
    ["DSOTYPENI", 11, "DSOTYPENI"],
    ["BADVERS", 16, "BADVERS"],
    ["BADKEY", 17, "BADKEY"],
    ["BADTIME", 18, "BADTIME"],
    ["BADMODE", 19, "BADMODE"],
    ["BADNAME", 20, "BADNAME"],
    ["BADALG", 21, "BADALG"],
    ["BADTRUNC", 22, "BADTRUNC"],
    ["BADCOOKIE", 23, "BADCOOKIE"],
    ["BADSIG", 99, "BADSIG", "Other"],
    ["noerror", 99, "noerror", "Other"],
    ["constructor", 99, "constructor", "Other"],
  ])("with the result %s as %i, %s", (rcode, rcode_id, text, name = text) => {
    const { event, names } = convert({ ...query, rcode });
    expect(event).toMatchObject({ rcode_id, rcode: text });
    expect(names.rcode_id).toBe(name);
  });

  it("without the one dot at the end of the name", () => {
    expect(convert({ ...query, query_name: "example.com" }).event.query.hostname).toBe("example.com");
    expect(convert({ ...query, query_name: "example.com.." }).event.query.hostname).toBe("example.com.");
    // The root of all names is a name, not a gap.
    const root = convert({ ...query, query_name: "." });
    expect([root.event.query.hostname, root.missing]).toEqual(["", []]);
  });
});

describe("a DNS query with gaps (20261227-aws-normalizers/AC-4, 20261227-aws-normalizers/AC-5)", () => {
  it("lists what is missing, for each record of the fixture with a time", () => {
    const usable = fixtureLines("dns-queries.jsonl").filter((r) => r.srcids.instance !== "i-unreadable-time");
    expect(usable.map((r) => [r.srcids.instance, convert(r).missing])).toEqual([
      ["i-complete", []],
      ["i-no-name", ["query.hostname"]],
    ]);
  });

  it("states the gaps in required fields and leaves out the others", () => {
    const { event, missing, scope } = convert({ query_timestamp: TIME });
    expect(without(event, "metadata", "raw_data", "time", "query_time")).toEqual({
      class_uid: 4003,
      category_uid: 4,
      activity_id: 6,
      type_uid: 400306,
      severity_id: 0,
      cloud: { provider: "AWS" },
      // No rcode_id: 0 would say that there was no error.
      query: { hostname: NOT_PROVIDED },
      src_endpoint: { name: NOT_PROVIDED },
    });
    expect(missing).toEqual(["cloud.account.uid", "cloud.region", "query.hostname", "rcode_id", "src_endpoint.ip"]);
    expect(scope).toBe("unknown");
  });

  it("knows who asked by the instance, the address, or text that is no address", () => {
    const source = (more: Json) => {
      const { event, missing } = convert({ ...query, ...more });
      return [event.src_endpoint, missing];
    };
    expect(source({ srcaddr: undefined })).toEqual([{ instance_uid: "i-example" }, ["src_endpoint.ip"]]);
    expect(source({ srcids: undefined })).toEqual([{ ip: "192.0.2.10" }, []]);
    expect(source({ srcaddr: "example" })).toEqual([{ name: "example", instance_uid: "i-example" }, []]);
  });

  it("gives no event without a usable time", () => {
    for (const query_timestamp of [undefined, null, "", "not-a-time"]) {
      expect(reasonOf(resolverDns, JSON.stringify({ ...query, query_timestamp }))).toBe("the record has no usable time");
    }
  });
});
