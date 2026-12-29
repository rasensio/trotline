import { describe, it, expect } from "vitest";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { buildBackendFromEnv } from "../config.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const BUNDLE = join(HERE, "fixtures", "mini-bundle");

function backend() {
  return new LocalBundleBackend(BUNDLE);
}

describe("LocalBundleBackend.searchEvents", () => {
  it("returns all events (mgmt + data) sorted by time", async () => {
    const events = (await backend().searchEvents({})).records;
    expect(events.length).toBe(8);
    // sorted ascending: first is the 02:55 baseline InvokeModel
    expect(events[0].operation).toBe("InvokeModel");
    expect(events[0].eventTime).toBe("2025-01-15T02:55:00Z");
  });

  it("filters by operation", async () => {
    const events = (await backend().searchEvents({ operation: "CreateAccessKey" })).records;
    expect(events).toHaveLength(1);
    expect(events[0].actor).toContain("ci-deploy-svc");
  });

  it("filters mutatingOnly", async () => {
    const events = (await backend().searchEvents({ mutatingOnly: true })).records;
    const names = events.map((e) => e.operation).sort();
    expect(names).toEqual(["AttachUserPolicy", "CreateAccessKey", "DeleteObject"]);
  });

  it("filters errorsOnly (denied probes)", async () => {
    const events = (await backend().searchEvents({ errorsOnly: true })).records;
    expect(events).toHaveLength(1);
    expect(events[0].operation).toBe("ListAccounts");
    expect(events[0].errorCode).toBe("AccessDenied");
  });

  it("filters by sourceIP", async () => {
    const events = (await backend().searchEvents({ sourceIP: "203.0.113.17" })).records;
    expect(events).toHaveLength(1);
    expect(events[0].operation).toBe("DeleteObject");
  });

  it("free-text contains matches user agent", async () => {
    const events = (await backend().searchEvents({ contains: "aiobotocore" })).records;
    expect(events).toHaveLength(1);
    expect(events[0].operation).toBe("DeleteObject");
  });

  it("filters by time window", async () => {
    const events = (await backend().searchEvents({
      since: "2025-01-15T03:00:00Z",
      until: "2025-01-15T03:20:00Z",
    })).records;
    const names = events.map((e) => e.operation).sort();
    expect(names).toEqual(["GetCallerIdentity", "ListAccounts", "ListUsers"]);
  });

  it("respects limit", async () => {
    const events = (await backend().searchEvents({ limit: 2 })).records;
    expect(events).toHaveLength(2);
  });

  it("extracts actor from assumed-role arn", async () => {
    const events = (await backend().searchEvents({ operation: "InvokeModel" })).records;
    expect(events[0].actor).toContain("app-backend-role");
  });
});

describe("LocalBundleBackend.aggregateEvents", () => {
  it("aggregates by sourceIP sorted desc", async () => {
    const buckets = await backend().aggregateEvents("sourceIP", {}, () => "inScope");
    expect(buckets[0].key).toBe("198.51.100.42");
    // 4 mgmt (GetCallerIdentity, ListUsers, CreateAccessKey, AttachUserPolicy) + 1 data (Retrieve)
    expect(buckets[0].count).toBe(5);
  });

  it("aggregates by service with a filter", async () => {
    const buckets = await backend().aggregateEvents("service", { mutatingOnly: true }, () => "inScope");
    const iam = buckets.find((b) => b.key === "iam.amazonaws.com");
    expect(iam?.count).toBe(2);
  });
});

describe("LocalBundleBackend.queryState", () => {
  it("lists users", async () => {
    const users = await backend().queryState("user");
    expect(users.map((u) => u.id).sort()).toEqual(["backup-monitor-svc", "ci-deploy-svc"]);
  });

  it("filters users by selector", async () => {
    const users = await backend().queryState("user", "backup-monitor-svc");
    expect(users).toHaveLength(1);
    expect(users[0].attributes.purpose).toBe("attacker-created");
  });

  it("returns [] for a type that the snapshot does not hold", async () => {
    expect(await backend().queryState("host")).toEqual([]);
  });

  // 20261227-neutral-tools/AC-15
  it("gives each record its neutral type and the name that the source uses", async () => {
    for (const [type, kind] of [["user", "iam-users"], ["data-store", "s3-buckets"]] as const) {
      const records = await backend().queryState(type);
      expect(records).toHaveLength(2);
      for (const record of records) expect(record).toMatchObject({ type, kind });
    }
  });
});

describe("LocalBundleBackend.listFindings", () => {
  it("returns empty array (visibility gap)", async () => {
    expect(await backend().listFindings()).toEqual({ total: 0, unknownSeverityLeftOut: 0, matched: 0, findings: [] });
  });
});

describe("buildBackendFromEnv", () => {
  it("selects local backend when SEC_BUNDLE is set", () => {
    const cfg = buildBackendFromEnv({ SEC_BUNDLE: BUNDLE } as NodeJS.ProcessEnv);
    expect(cfg.backendKind).toBe("local");
  });

  it("throws when nothing is configured", () => {
    expect(() => buildBackendFromEnv({} as NodeJS.ProcessEnv)).toThrow(/No backend selected/);
  });

  it("does not suggest live AWS when nothing is configured (20261227-remove-live-aws/AC-4)", () => {
    expect(() => buildBackendFromEnv({} as NodeJS.ProcessEnv)).toThrow(
      /^(?!.*aws).*SEC_BACKEND=local.*SEC_BUNDLE/i,
    );
  });

  it.each(["aws", "AWS", "Aws"])(
    "refuses SEC_BACKEND=%s, with and without a bundle (20261227-remove-live-aws/AC-3)",
    (value) => {
      for (const env of [{ SEC_BACKEND: value }, { SEC_BACKEND: value, SEC_BUNDLE: BUNDLE }]) {
        expect(() => buildBackendFromEnv(env as NodeJS.ProcessEnv)).toThrow(
          /Live AWS access was removed.*SEC_BACKEND=local.*SEC_BUNDLE/,
        );
      }
    },
  );
});
