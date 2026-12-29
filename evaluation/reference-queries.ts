/**
 * The queries whose answers are stored as reference results.
 *
 * Both evidence bundles get the same query shapes with their own values. Together
 * they use every parameter of every tool, and each filter with a value that keeps
 * some records and drops others on at least one bundle.
 * See "Reference results" in README.md.
 */

export type BundleName = "sample-incident" | "demo-incident";

export interface ReferenceQuery {
  bundle: BundleName;
  tool: string;
  /** File name without `.json`: lower case, digits and hyphens. */
  name: string;
  arguments: Record<string, unknown>;
}

type Arguments = Record<string, unknown>;
/** Query name -> tool arguments. */
type NamedArguments = Record<string, Arguments>;

interface BundleValues {
  cloudTrail: { filters: NamedArguments; combined: Arguments; extra: NamedArguments };
  /** Values that several logs hold. */
  everyClass: { actor: string; sourceIP: string; region: string };
  findings: { filters: NamedArguments; combined: Arguments; extra: NamedArguments };
  /** Query name -> the ID of one record of each source. */
  originals: Record<string, string>;
  /** Resource type -> selector. */
  state: Record<string, string>;
  dns: LogValues;
  flows: LogValues & { actionUntil: string };
  s3Access: LogValues & { errorsContains: string };
  /**
   * The cursor for the last part of each search without a filter, and for the part that follows
   * the first three events. See "Reference results" in README.md for how to replace one.
   */
  cursors: Record<"evidence_search" | "list_findings" | "dns_search" | "network_search" | "data_access_search", string> & { next: string };
}

interface LogValues {
  filters: NamedArguments;
  combined: Arguments;
  extra: NamedArguments;
}

/** The classes that CloudTrail holds. */
const CALLS = { classes: ["sign-in", "api-activity", "user-change", "role-change"] };

/** The highest `limit` the tools allow. It is more than either bundle holds. */
const ALL = { limit: 1000 };

const MODES = ["operation", "actor", "sourceIP", "region", "service"];

const values: Record<BundleName, BundleValues> = {
  "sample-incident": {
    cursors: {
      next: "3.95c09132c2aaab7718c6420ce04091d1",
      evidence_search: "110.d88bdc1addfe67ef073e75365b8c50aa",
      list_findings: "15.74676f051e8c89e0f2b254174b28eece",
      dns_search: "125.553988a283c68c5b706886c7f0a2d9d4",
      network_search: "189.c0bbaa3cf948b046691377b12bb926d5",
      data_access_search: "163.2d6baf1297a02839c49fb266ae8acb11",
    },
    cloudTrail: {
      filters: {
        since: { since: "2026-08-28T16:19:00Z" },
        until: { until: "2026-08-28T15:20:00Z" },
        operation: { operation: "InvokeModel" },
        service: { service: "iam.amazonaws.com" },
        actor: { actor: "app-backend" },
        "source-ip": { sourceIP: "198.51.100.44" },
        region: { region: "us-west-2" },
        contains: { contains: "app-backend" },
      },
      combined: {
        actor: "ci-deploy-svc",
        region: "us-east-1",
        errorsOnly: true,
        mutatingOnly: true,
        since: "2026-08-28",
        until: "2026-08-28",
      },
      extra: {
        "contains-operation": { contains: "AccessKey" },
        "contains-source-ip": { contains: "10.0.2.20" },
        "contains-user-agent": { contains: "iam.list-users" },
      },
    },
    everyClass: { actor: "app-backend", sourceIP: "10.0.3.14", region: "us-east-1" },
    findings: {
      filters: {
        region: { region: "us-east-1" },
        type: { type: "C&CActivity" },
        "min-severity": { minSeverity: "High" },
        "resource-type": { resourceType: "S3Bucket" },
        contains: { contains: "Exfiltration" },
        limit: { limit: 2 },
      },
      combined: { type: "S3", minSeverity: "Medium", resourceType: "S3Bucket" },
      extra: {},
    },
    originals: {
      cloudtrail: "5d3c03e843619c1fddede8d16038e308",
      finding: "581c7e7069bea02a55a37fe5879d78b0",
      dns: "209af5dad0f590615ccd56e6f61aa19d",
      "flow-log": "a89f2285e462de8810f21b72fb1a265a",
      "s3-access": "06965c02626be239677cd5316ed54e89",
    },
    state: {
      user: "data-engineer",
      credential: "data-engineer",
      role: "web-app",
      host: "i-0ac0ffee1deadbeef",
      "data-store": "example-prod-data-lake",
    },
    dns: {
      filters: {
        since: { since: "2026-08-28T16:28:00Z" },
        until: { until: "2026-08-28T16:02:00Z" },
        contains: { contains: "time.aws.com" },
        "source-ip": { sourceIP: "i-0ac0ffee1deadbeef" },
      },
      combined: { contains: "ssm", sourceIP: "10.0.3.14", until: "2026-08-28T16:05:00Z" },
      extra: {},
    },
    flows: {
      filters: {
        since: { since: "2026-08-28T16:14:00Z" },
        until: { until: "2026-08-28T15:46:00Z" },
        contains: { contains: "44.213.78.187" },
        "source-ip": { sourceIP: "3.87.127.143" },
      },
      actionUntil: "2026-08-28T15:55:00Z",
      combined: { contains: "3.87.127.143", action: "ACCEPT", until: "2026-08-28T16:00:00Z" },
      extra: {
        "contains-port": { contains: "60001" },
        "contains-source": { contains: "10.0.3.14", limit: 5 },
      },
    },
    s3Access: {
      filters: {
        since: { since: "2026-08-28T15:13:27Z" },
        until: { until: "2026-08-28T15:09:50Z" },
        contains: { contains: "HEAD.OBJECT" },
        "source-ip": { sourceIP: "52.91.77.238" },
      },
      errorsContains: "example-config-backup",
      combined: { contains: "example-config-backup", sourceIP: "72.176.233.129", errorsOnly: true },
      extra: {
        "contains-key": { contains: "customer-export-manifest" },
        "contains-bucket": { contains: "example-config-backup", limit: 5 },
      },
    },
  },
  "demo-incident": {
    cursors: {
      next: "3.5ad7b2451a9bc84b647247dcff6c6a4b",
      evidence_search: "541.0c6f987fd1aff627aad24542049be4c1",
      list_findings: "2.2462b8e11e501d76fe6e6b4b0f279aed",
      dns_search: "308.618e2fb2a4f3e15830997006e4ecb185",
      network_search: "284.8e417aa19c285d6b8955d08b1187c52c",
      data_access_search: "369.11f896d77c2b68816ce10f436a865a57",
    },
    cloudTrail: {
      filters: {
        since: { since: "2026-11-17T23:40:00Z" },
        until: { until: "2026-11-16T00:20:00Z" },
        operation: { operation: "ConsoleLogin" },
        service: { service: "iam.amazonaws.com" },
        actor: { actor: "dana.reyes" },
        "source-ip": { sourceIP: "192.0.2.201" },
        region: { region: "us-west-2" },
        contains: { contains: "release-pipeline" },
      },
      combined: {
        actor: "vendor.support",
        sourceIP: "203.0.113.88",
        errorsOnly: true,
        mutatingOnly: true,
        since: "2026-11-17",
        until: "2026-11-17",
      },
      extra: {
        "contains-operation": { contains: "AccessKey" },
        "until-date-only": { operation: "ConsoleLogin", until: "2026-11-16" },
        "contains-user-agent": { contains: "Macintosh", service: "ec2.amazonaws.com" },
      },
    },
    everyClass: { actor: "vendor.support", sourceIP: "203.0.113.88", region: "us-west-2" },
    findings: {
      filters: {
        region: { region: "us-west-2" },
        type: { type: "Anomalous" },
        "min-severity": { minSeverity: "Medium" },
        "resource-type": { resourceType: "Instance" },
        contains: { contains: "bitcoin" },
        limit: { limit: 2 },
      },
      combined: { region: "us-east-1", minSeverity: "Medium", resourceType: "AccessKey" },
      extra: {
        "contains-title": { contains: "queried" },
        "contains-description": { contains: "pool.coinmine" },
      },
    },
    originals: {
      cloudtrail: "cd2629fc0a9bb006e221a842761a7943",
      finding: "075e7fa2b188044b133ea2f21596023c",
      dns: "f853f7e98471ab0dce02b130633205d2",
      "flow-log": "3d6f4785252f4eac6c96fc4adc9a0fab",
      "s3-access": "de178d0cb8c857240d3eefec0d6f990c",
    },
    state: {
      user: "vendor.support",
      credential: "vendor.support",
      role: "web-app",
      host: "i-0demo00000000003",
      "data-store": "riverbend-reports",
    },
    dns: {
      filters: {
        since: { since: "2026-11-17T23:30:00Z" },
        until: { until: "2026-11-16T00:30:00Z" },
        contains: { contains: "coinmine" },
        "source-ip": { sourceIP: "10.40.9.23" },
      },
      combined: { contains: "coinmine", sourceIP: "10.40.9.23", since: "2026-11-17T23:00:00Z" },
      extra: { "source-ip-instance": { sourceIP: "i-0demo00000000003", ...ALL } },
    },
    flows: {
      filters: {
        since: { since: "2026-11-17T23:30:00Z" },
        until: { until: "2026-11-16T00:30:00Z" },
        contains: { contains: "203.0.113.140" },
        "source-ip": { sourceIP: "10.40.2.21" },
      },
      actionUntil: "2026-11-16T01:00:00Z",
      combined: { contains: "203.0.113.140", action: "ACCEPT", since: "2026-11-17T23:30:00Z" },
      extra: {
        "contains-port": { contains: "3333", limit: 5 },
        "contains-source": { contains: "10.40.2.21", limit: 5 },
      },
    },
    s3Access: {
      filters: {
        since: { since: "2026-11-17T23:00:00Z" },
        until: { until: "2026-11-16T00:30:00Z" },
        contains: { contains: "PUT" },
        "source-ip": { sourceIP: "192.0.2.201" },
      },
      // No S3 request failed in this bundle, so the stored answer is empty.
      errorsContains: "riverbend-reports",
      combined: { contains: "riverbend-reports", sourceIP: "192.0.2.201", since: "2026-11-17" },
      extra: {
        "contains-key": { contains: "order-9947" },
        "contains-bucket": { contains: "riverbend-customer", limit: 5 },
      },
    },
  },
};

/** Add the same arguments to every query. */
function withEach(queries: NamedArguments, added: Arguments): NamedArguments {
  return Object.fromEntries(Object.entries(queries).map(([name, args]) => [name, { ...args, ...added }]));
}

/** sourceIP -> source-ip */
function kebab(name: string): string {
  return name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
}

/** The named text filters again in the other letter case, which must not change the answer. */
function inOtherCase(filters: NamedArguments, names: string[]): NamedArguments {
  const flip = (value: unknown) => {
    const text = String(value);
    return text === text.toUpperCase() ? text.toLowerCase() : text.toUpperCase();
  };
  return Object.fromEntries(
    names.map((name) => [
      `${name}-other-case`,
      Object.fromEntries(Object.entries(filters[name]).map(([key, value]) => [key, flip(value)])),
    ]),
  );
}

function logQueries(v: LogValues): NamedArguments {
  return {
    all: ALL,
    "default-limit": {},
    ...withEach(v.filters, ALL),
    "limit-3": { limit: 3 },
    combined: v.combined,
    ...v.extra,
  };
}

/** Searches over all classes, or over those of another log than CloudTrail. */
function everyClass({ everyClass: { actor, sourceIP, region } }: BundleValues): NamedArguments {
  return {
    "every-class": { limit: 20 },
    "every-class-actor": { actor, ...ALL },
    "every-class-source-ip": { sourceIP, limit: 20 },
    "every-class-region": { region, limit: 20 },
    "every-class-gap": { actor: "not provided by source", limit: 20 },
    "every-class-reading": { actor, mutatingOnly: false, limit: 20 },
    "data-access": { classes: ["data-access"], limit: 5 },
    "dns-lookup": { classes: ["dns-lookup"], limit: 5 },
    "network-connection": { classes: ["network-connection"], limit: 5 },
    "without-the-filter": { classes: ["dns-lookup", "network-connection"], actor },
  };
}

function queriesByTool(v: BundleValues): Record<string, NamedArguments> {
  const iam = { ...CALLS, service: "iam.amazonaws.com" };
  const eventsInOtherCase = inOtherCase(v.cloudTrail.filters, ["actor", "contains"]);
  const lastPart = (tool: keyof typeof v.cursors): NamedArguments => ({ "last-part": { limit: 10, cursor: v.cursors[tool] } });
  return {
    list_sources: { all: {} },
    evidence_search: {
      ...withEach({ ...logQueries(v.cloudTrail), ...withEach(eventsInOtherCase, ALL) }, CALLS),
      "mutating-only-true": { ...iam, mutatingOnly: true },
      "mutating-only-false": { ...iam, mutatingOnly: false },
      "errors-only": { ...iam, errorsOnly: true },
      ...everyClass(v),
      ...withEach({ "next-part": { limit: 3, cursor: v.cursors.next }, ...lastPart("evidence_search") }, CALLS),
    },
    evidence_aggregate: {
      ...withEach(
        {
          ...Object.fromEntries(MODES.map((mode) => [`by-${kebab(mode)}`, { mode }])),
          ...withEach(v.cloudTrail.filters, { mode: "operation" }),
          ...withEach(eventsInOtherCase, { mode: "operation" }),
          "errors-only": { mode: "operation", errorsOnly: true },
          "mutating-only-true": { mode: "operation", mutatingOnly: true },
          "mutating-only-false": { mode: "operation", mutatingOnly: false },
          "limit-3": { mode: "operation", limit: 3 },
          combined: { mode: "actor", ...v.cloudTrail.combined },
        },
        CALLS,
      ),
      // Over all classes.
      ...Object.fromEntries(MODES.map((mode) => [`every-class-by-${kebab(mode)}`, { mode }])),
      "every-class-actor": { mode: "sourceIP", actor: v.everyClass.actor },
    },
    list_findings: {
      all: {},
      ...v.findings.filters,
      ...inOtherCase(v.findings.filters, ["type", "resource-type", "contains"]),
      combined: v.findings.combined,
      ...v.findings.extra,
      ...lastPart("list_findings"),
    },
    get_original: {
      ...Object.fromEntries(Object.entries(v.originals).map(([name, id]) => [name, { id }])),
      "unknown-id": { id: "0".repeat(32) },
    },
    inventory_search: {
      ...Object.fromEntries(
        Object.entries(v.state).flatMap(([type, selector]) => [
          [type, { type }],
          [`${type}-selector`, { type, selector }],
        ]),
      ),
      "data-store-region": { type: "data-store", region: "us-west-2" },
    },
    catalog_lookup: {
      event: { event: "iam:CreateAccessKey" },
      "technique-id": { techniqueId: "T1496.A007" },
      "tactic-id": { tacticId: "TA0003" },
    },
    dns_search: { ...logQueries(v.dns), ...withEach(inOtherCase(v.dns.filters, ["contains"]), ALL), ...lastPart("dns_search") },
    network_search: {
      ...logQueries(v.flows),
      "action-accept": { action: "ACCEPT", until: v.flows.actionUntil },
      "action-reject": { action: "REJECT", until: v.flows.actionUntil, ...ALL },
      ...lastPart("network_search"),
    },
    data_access_search: {
      ...logQueries(v.s3Access),
      ...withEach(inOtherCase(v.s3Access.filters, ["contains"]), ALL),
      "errors-only": { errorsOnly: true, contains: v.s3Access.errorsContains },
      ...lastPart("data_access_search"),
    },
  };
}

export const referenceQueries: ReferenceQuery[] = (Object.keys(values) as BundleName[]).flatMap((bundle) =>
  Object.entries(queriesByTool(values[bundle])).flatMap(([tool, queries]) =>
    Object.entries(queries).map(([name, args]) => ({ bundle, tool, name, arguments: args })),
  ),
);
