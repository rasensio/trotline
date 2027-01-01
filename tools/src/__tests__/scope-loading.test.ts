/** The scope of each record, and the count of every scope in a source. */

import { afterAll, describe, expect, it } from "vitest";
import { rmSync } from "node:fs";
import { join } from "node:path";
import { CLOUDTRAIL, FLOW_LOGS, GUARDDUTY, RESOLVER_DNS, S3_ACCESS } from "../backends/aws-records.js";
import { loadLines, loadList } from "../backends/records.js";
import { SCOPED_SOURCES, type EvidenceScope } from "../types.js";
import { backendFor, event, finding, flow, lines, query, request, writeEvidence } from "./scope-evidence.js";

const folders: string[] = [];
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));
const folderWith = (files: Record<string, string>): string => {
  const folder = writeEvidence(files);
  folders.push(folder);
  return folder;
};

const A = "111122223333";
const B = "999988887777";
const account = (id: string): EvidenceScope => ({ type: "account", id });
const CALLER = { userIdentity: { type: "IAMUser", accountId: B, arn: `arn:aws:iam::${B}:user/example`, userName: "example" } };

describe("the scope of a record", () => {
  const load = (file: string, content: string) => {
    const path = join(folderWith({ [file]: content }), file);
    const sources = { "cloudtrail-mgmt.jsonl": CLOUDTRAIL, "dns-queries.jsonl": RESOLVER_DNS, "flow-logs.jsonl": FLOW_LOGS, "s3-access.jsonl": S3_ACCESS };
    return file === "findings.json" ? loadList(path, GUARDDUTY) : loadLines(path, sources[file as keyof typeof sources] as typeof CLOUDTRAIL);
  };

  it.each<[string, string, string, EvidenceScope]>([
    ["a CloudTrail event", "cloudtrail-mgmt.jsonl", lines(event(A)), account(A)],
    ["a CloudTrail event with only the account of the caller", "cloudtrail-mgmt.jsonl", lines(event(undefined, CALLER)), "unknown"],
    ["a CloudTrail event with the ID `unknown` (20261227-typed-scopes/AC-5)", "cloudtrail-mgmt.jsonl", lines(event("unknown")), account("unknown")],
    ["a CloudTrail event with a blank ID", "cloudtrail-mgmt.jsonl", lines(event("  ")), "unknown"],
    ["an event without a time", "cloudtrail-mgmt.jsonl", lines(event(A, { eventTime: undefined })), account(A)],
    ["a DNS query", "dns-queries.jsonl", lines(query({ account_id: A })), account(A)],
    ["a DNS query without an account", "dns-queries.jsonl", lines(query()), "unknown"],
    ["a flow", "flow-logs.jsonl", lines(flow({ "account-id": A })), account(A)],
    ["a flow with a hyphen", "flow-logs.jsonl", lines(flow({ "account-id": "-" })), "unknown"],
    ["an S3 request", "s3-access.jsonl", lines(request({ requester: `arn:aws:iam::${A}:user/example` })), "unknown"],
    ["a finding", "findings.json", JSON.stringify([finding({ AccountId: A })]), account(A)],
    ["a finding without an account", "findings.json", JSON.stringify([finding()]), "unknown"],
  ])("is kept for %s (20261227-typed-scopes/AC-4)", (_name, file, content, scope) => {
    const { records, scopes } = load(file, content);
    expect(records).toHaveLength(1);
    expect(records[0].scope).toEqual(scope);
    expect(records[0].open().scope).toEqual(scope);
    expect(scopes).toEqual([{ scope, records: 1 }]);
  });

  it("is one object for all records with the same scope", () => {
    const { records } = load("cloudtrail-mgmt.jsonl", lines(event(A), event(B), event(A, { eventName: "ListRoles" })));
    expect(records[0].scope).toBe(records[2].scope);
    expect(records[0].scope).not.toBe(records[1].scope);
  });
});

describe("the scopes of a source (20261227-typed-scopes/AC-3)", () => {
  it("count both CloudTrail files together", async () => {
    const backend = backendFor(folderWith({
      "cloudtrail-mgmt.jsonl": lines(event(A), event(B), event(undefined, CALLER)),
      "cloudtrail-data.jsonl": lines(event(B), event(B)),
    }));
    expect(await backend.scopes("cloudTrail")).toEqual([
      { scope: account(A), records: 1 }, { scope: account(B), records: 3 }, { scope: "unknown", records: 1 },
    ]);
  });

  it("join equal scopes, shown as first written, and keep other types apart (20261227-typed-scopes/AC-8)", async () => {
    const scopes = [["tenant", "Example-Org"], ["tenant", "example-org "], ["domain", "example-org"]];
    const folder = folderWith({ "dns-queries.jsonl": lines(...scopes.map((scope) => query({ scope }))) });
    expect(await backendFor(folder, "dns").scopes("dns")).toEqual([
      { scope: { type: "tenant", id: "Example-Org" }, records: 2 },
      { scope: { type: "domain", id: "example-org" }, records: 1 },
    ]);
  });

  it("count a record of an unknown kind or without a time, but no line that is not JSON", async () => {
    const folder = folderWith({
      "dns-queries.jsonl": lines(query({ account_id: A, odd: true }), query({ odd: true }), query({ account_id: A, query_timestamp: null }), "{broken", "7"),
    });
    const backend = backendFor(folder, "dns");
    // The stand-in gives no scope for a record of an unknown kind, unless the record has `scope`.
    expect(await backend.scopes("dns")).toEqual([{ scope: "unknown", records: 2 }, { scope: account(A), records: 1 }]);
    expect(await backend.coverage("dns")).toMatchObject({ notParsed: 2, unknownKind: 2, noUsableTime: 1 });
  });

  it("are unknown for every resource kind, next to events and ARNs that name an account (20261227-typed-scopes/AC-4)", async () => {
    const backend = backendFor(folderWith({
      "cloudtrail-mgmt.jsonl": lines(event(A)),
      "account-state.json": JSON.stringify({
        "iam-users": [{ id: "a", arn: `arn:aws:iam::${A}:user/a` }, { id: "b" }],
        "s3-buckets": { "example-bucket": { region: "us-east-1" } },
        notes: ["not a resource"],
      }),
    }));
    expect(await backend.scopes("accountState")).toEqual([{ scope: "unknown", records: 3 }]);
  });

  it("are none when the source is missing", async () => {
    const backend = backendFor(folderWith({}));
    for (const source of SCOPED_SOURCES) expect(await backend.scopes(source), source).toEqual([]);
  });
});
