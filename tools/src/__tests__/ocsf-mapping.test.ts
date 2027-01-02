import { beforeAll, describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { connect, runQueries } from "../../../evaluation/reference-results.js";
import { RESULTS, resolverDns } from "../aws/dns.js";
import { vpcFlowLogs } from "../aws/flow-logs.js";
import { guardDuty } from "../aws/guardduty.js";
import { s3Access } from "../aws/s3-access.js";
import { KIND_OF, LocalBundleBackend } from "../backends/local-bundle.js";
import type { Normalizer } from "../normalizer.js";
import { readScopePolicy, type ScopePolicy } from "../scope-policy.js";
import { SEVERITY_FILTER, SEVERITY_NAMES } from "../severity.js";
import { registerTools } from "../tools.js";
import { EVENT_CLASSES, type EventClass } from "../event-classes.js";
import { RESOURCE_TYPES, type AggregationMode, type EvidenceBackend } from "../types.js";
import { convertOne } from "./aws-convert.js";
import type { Shape } from "./ocsf/build-schema.js";
import {
  apiActivity,
  authentication,
  datastoreActivity,
  detectionFinding,
  dnsActivity,
  networkActivity,
  roleManagement,
  userManagement,
} from "./ocsf/examples.js";
import { storedSchema, validateEvent } from "./ocsf/validate.js";
import { GITHUB_TOKEN, PASSWORD } from "./secret-examples.js";

const ROOT = fileURLToPath(new URL("../../..", import.meta.url));
const schema = storedSchema();
const ALL_CLASSES = Object.keys(schema.classes);
/** Reads no evidence. */
const noEvidence = new LocalBundleBackend("no-such-folder");
const selectClasses = noEvidence.selectClasses.bind(noEvidence);

// --- Reading the document ---------------------------------------------------

interface Table {
  /** The nearest heading above the table. */
  heading: string;
  header: string[];
  rows: string[][];
}

function readTables(markdown: string): Table[] {
  const tables: Table[] = [];
  let heading = "";
  let table: Table | undefined;
  for (const line of markdown.split("\n")) {
    if (line.startsWith("#")) heading = line.replace(/^#+ /, "");
    if (!line.startsWith("|")) {
      table = undefined;
      continue;
    }
    const cells = line.split("|").slice(1, -1).map((cell) => cell.trim());
    if (!table) tables.push((table = { heading, header: cells, rows: [] }));
    else if (!cells.every((cell) => /^-+$/.test(cell))) table.rows.push(cells);
  }
  return tables;
}

/** The texts in code marks. */
const codes = (text: string) => [...text.matchAll(/`([^`]+)`/g)].map((match) => match[1]);
/** The class numbers in a header or heading: "API Activity (6003)". */
const classesIn = (text: string) => [...text.matchAll(/\((\d{4})\)/g)].map((match) => match[1]);

const markdown = readFileSync(join(ROOT, "docs/ocsf-aws-mapping.md"), "utf8");
const tables = readTables(markdown);
const tablesOf = (firstHeader: string) => tables.filter((table) => table.header[0] === firstHeader);

/** Names in the first column of the tables of one kind, by tool. A heading names its tools. */
function documented(firstHeader: string): { name: string; tools: string[] }[] {
  return tablesOf(firstHeader).flatMap(({ heading, rows }) =>
    rows.flatMap((row) => codes(row[0]).map((name) => ({ name, tools: codes(heading) }))),
  );
}

/** Tool names with no row, and rows that match no tool named in their heading. */
function gaps(actual: Map<string, Set<string>>, rows: { name: string; tools: string[] }[]) {
  const withoutRow = [...actual].flatMap(([tool, names]) =>
    [...names].filter((name) => !rows.some((row) => row.name === name && row.tools.includes(tool))).map((name) => `${tool}: ${name}`),
  );
  const stale = rows
    .filter((row) => !row.tools.some((tool) => actual.get(tool)?.has(row.name)))
    .map((row) => `${row.tools.join(", ")}: ${row.name}`);
  return { withoutRow, stale };
}

/** Paths in the columns that name a class, with where they stand. */
function pathsInTables(): { classUid: string; path: string; where: string }[] {
  return tables.flatMap(({ heading, header, rows }) =>
    header.flatMap((title, column) =>
      classesIn(title).flatMap((classUid) =>
        rows.flatMap((row) =>
          codes(row[column]).map((path) => ({ classUid, path, where: `"${heading}", ${row[0]}, class ${classUid}` })),
        ),
      ),
    ),
  );
}

/** Class -> the profiles the document lists for it. */
const profiles = new Map(
  tablesOf("Class").flatMap(({ rows }) => rows.map((row) => [classesIn(row[0])[0], codes(row[1])] as const)),
);

// --- Following paths in the schema --------------------------------------------

interface Step {
  /** The path up to the object, "" for the event. */
  prefix: string;
  shape: Shape;
}

/** Follow a path. Returns what is wrong with it, or the objects it goes through. */
function follow(classUid: string, path: string): { problem?: string; steps: Step[] } {
  const steps: Step[] = [];
  let shape: Shape | undefined = schema.classes[classUid];
  let prefix = "";
  for (const part of path.split(".")) {
    if (!shape) return { problem: `${prefix} has no fields`, steps };
    steps.push({ prefix, shape });
    const name = part.replace("[]", "");
    const attribute: Shape["attributes"][string] | undefined = Object.hasOwn(shape.attributes, name)
      ? shape.attributes[name]
      : undefined;
    if (!attribute) return { problem: `${part} does not exist`, steps };
    if (Boolean(attribute.is_array) !== part.endsWith("[]")) return { problem: `${part}: wrong use of []`, steps };
    if (attribute.profile && !profiles.get(classUid)?.includes(attribute.profile)) {
      return { problem: `${part} needs the profile ${attribute.profile}`, steps };
    }
    prefix = prefix ? `${prefix}.${part}` : part;
    shape = schema.objects[attribute.type];
  }
  return { steps };
}

// --- What the tools take and return ---------------------------------------------

/** Names of all fields: "events[].eventTime". What is under `attributes` and `hiddenSecrets` is free-form. */
function fieldNames(value: unknown, name = ""): string[] {
  if (/(^|\.)(attributes|hiddenSecrets)$/.test(name)) return [name];
  if (Array.isArray(value)) {
    // A list of plain values, such as catalog guidance, is one field.
    return value.some((item) => typeof item === "object") ? value.flatMap((item) => fieldNames(item, `${name}[]`)) : [];
  }
  if (typeof value !== "object" || value === null) return [name];
  return Object.entries(value).flatMap(([key, inner]) => {
    const inside = name ? `${name}.${key}` : key;
    const isPlainList = Array.isArray(inner) && inner.length > 0 && inner.every((item) => typeof item !== "object");
    return isPlainList ? [inside] : fieldNames(inner, inside);
  });
}

const filters = new Map<string, Set<string>>();
const fields = new Map<string, Set<string>>();
let groupingModes: string[] = [];

function addFields(tool: string, answer: string): void {
  const known = fields.get(tool) ?? new Set<string>();
  for (const name of fieldNames(JSON.parse(answer))) known.add(name);
  fields.set(tool, known);
}

const notAllLoaded = { complete: false, requestedStart: "a", requestedEnd: "b", loadedFrom: "c", note: "d" };

/** A backend without the optional log sources, whose evidence was not all loaded. */
const standIn: EvidenceBackend = {
  name: "stand-in",
  coverage: async () => notAllLoaded,
  scopes: async () => [],
  describeSource: async () => ({ state: "absent" }),
  selectClasses,
  sourcesOf: (kind) => [({ findings: "findings", dnsLookups: "dns", connections: "flowLogs", dataAccess: "s3Access" } as const)[kind]],
  getOriginal: async () => undefined,
  searchEvents: async () => ({ matched: 0, records: [] }),
  fingerprint: async () => "",
  aggregateEvents: async () => [],
  listFindings: async () => ({ total: 0, unknownSeverityLeftOut: 1, matched: 0, findings: [] }),
  queryState: async () => [],
};

async function connectTo(backend: EvidenceBackend, policy?: ScopePolicy): Promise<Client> {
  const server = new McpServer({ name: "mapping", version: "1.0.0" });
  registerTools(server, backend, policy);
  const client = new Client({ name: "mapping", version: "1.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  await client.connect(clientSide);
  return client;
}

async function answerOf(client: Client, name: string, args: Record<string, unknown> = {}): Promise<string> {
  const { content } = await client.callTool({ name, arguments: args });
  return (content as { text: string }[])[0].text;
}

beforeAll(async () => {
  const client = await connect("sample-incident");
  for (const { name, inputSchema } of (await client.listTools()).tools) {
    const properties = (inputSchema.properties ?? {}) as Record<string, { enum?: string[] }>;
    filters.set(name, new Set(Object.keys(properties)));
    if (name === "evidence_aggregate") groupingModes = properties.mode.enum!;
  }
  await client.close();

  for (const [file, answer] of await runQueries()) addFields(file.split("/")[1], answer);

  // Every form of an answer of the catalog: a revoked ID, also through an event, a deprecated and an unknown one, and an event without a mapping.
  const catalog = await connect("sample-incident");
  for (const args of [{ techniqueId: "T1562.008" }, { event: "cloudtrail:StopLogging" }, { techniqueId: "T1108" }, { techniqueId: "T0000" }, { event: "example:Nothing" }]) {
    addFields("catalog_lookup", await answerOf(catalog, "catalog_lookup", args));
  }
  await catalog.close();

  // Fields that the bundles never show: here records are broken, and have gaps.
  for (const bundle of ["broken-bundle", "incomplete-bundle"]) {
    const fixture = await connectTo(new LocalBundleBackend(join(ROOT, "tools/src/__tests__/fixtures", bundle)));
    for (const name of ["evidence_search", "list_findings", "dns_search", "network_search", "data_access_search"]) {
      addFields(name, await answerOf(fixture, name));
    }
    addFields("evidence_aggregate", await answerOf(fixture, "evidence_aggregate", { mode: "operation" }));
    await fixture.close();
  }

  // The count of hidden secrets, which every tool can return.
  const folder = mkdtempSync(join(tmpdir(), "ocsf-mapping-"));
  try {
    // One shown field of each log holds a secret, one field is left out, and one has a name that is too long to list. Another shown field is shortened.
    const shown = Object.fromEntries(["eventName", "query_name", "action", "key", "Title"].map((name) => [name, GITHUB_TOKEN]));
    const long = Object.fromEntries(["userAgent", "srcaddr", "user_agent", "Description"].map((name) => [name, "x".repeat(2000)]));
    const record = JSON.stringify({ ...shown, ...long, password: PASSWORD, ["x".repeat(65)]: 1 });
    for (const file of ["cloudtrail-mgmt", "dns-queries", "flow-logs", "s3-access"]) writeFileSync(join(folder, `${file}.jsonl`), record);
    writeFileSync(join(folder, "findings.json"), `[${record}]`);
    writeFileSync(join(folder, "account-state.json"), JSON.stringify({ "iam-users": [{ id: "bob", password: PASSWORD }] }));
    const secrets = await connectTo(new LocalBundleBackend(folder));
    for (const name of ["evidence_search", "list_findings", "dns_search", "network_search", "data_access_search"]) {
      addFields(name, await answerOf(secrets, name));
    }
    const { events } = JSON.parse(await answerOf(secrets, "evidence_search"));
    addFields("get_original", await answerOf(secrets, "get_original", { id: events[0].original.id }));
    addFields("evidence_aggregate", await answerOf(secrets, "evidence_aggregate", { mode: "operation" }));
    addFields("inventory_search", await answerOf(secrets, "inventory_search", { type: "user" }));
    addFields("catalog_lookup", await answerOf(secrets, "catalog_lookup", { event: GITHUB_TOKEN }));
    await secrets.close();
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }

  // Every form of an entry of `list_sources`: with gaps, without a value, failed, and with many scopes.
  const longId = { scope: { type: "account" as const, id: "9".repeat(300) }, records: 1 };
  const secretId = { scope: { type: "account" as const, id: GITHUB_TOKEN }, records: 1 };
  const listed = async (policy?: ScopePolicy) => {
    for (const bundle of ["broken-bundle", "mini-bundle"]) {
      const fixture = await connectTo(new LocalBundleBackend(join(ROOT, "tools/src/__tests__/fixtures", bundle)), policy);
      addFields("list_sources", await answerOf(fixture, "list_sources"));
      await fixture.close();
    }
    const unknown = await connectTo(
      {
        ...standIn,
        describeSource: async (source) => {
          if (source === "findings") return { state: "failed", reason: "a" };
          if (source === "accountState") {
            return { state: "read", scopes: "not known", content: { kind: "snapshot", records: "not known", types: "not known", unknownKind: "not known" } };
          }
          const content = { kind: "events", events: "not known", timeRange: "not known", unusable: "not known", missingFields: "not known" } as const;
          return { state: "read", scopes: [longId, secretId], content };
        },
      },
      policy,
    );
    addFields("list_sources", await answerOf(unknown, "list_sources"));
    await unknown.close();
  };
  await listed();
  await listed(readScopePolicy("account:1"));

  // Fields that only the stand-in shows.
  const none = async () => ({ matched: 0, records: [] });
  const withLogs = await connectTo({ ...standIn, searchDnsQueries: none, searchFlowLogs: none, searchS3AccessLogs: none });
  for (const name of ["dns_search", "network_search", "data_access_search"]) addFields(name, await answerOf(withLogs, name));
  await withLogs.close();
  const other = await connectTo(standIn);
  const calls: [string, Record<string, unknown>][] = [
    ["evidence_search", {}],
    ["evidence_aggregate", { mode: "region" }],
    ["list_findings", {}],
    ["dns_search", {}],
    ["network_search", {}],
    ["data_access_search", {}],
    ["catalog_lookup", {}],
  ];
  for (const [name, args] of calls) {
    addFields(name, await answerOf(other, name, args));
  }
  await other.close();

  // A group with events that are out of scope, and with events of unknown scope.
  const group = await connectTo({ ...standIn, aggregateEvents: async () => [{ key: "a", count: 2, outOfScope: 1, blocked: 1, sources: { cloudTrail: 1, s3Access: 1 } }] });
  addFields("evidence_aggregate", await answerOf(group, "evidence_aggregate", { mode: "region" }));
  await group.close();

  // More scopes than an answer lists, one with an ID that is too long to list. First nothing is declared, then one is.
  const scopes = Array.from({ length: 21 }, (_, i) => ({ scope: { type: "account" as const, id: i ? String(i) : "9".repeat(300) }, records: 1 }));
  const undeclared = await connectTo({ ...standIn, scopes: async () => scopes });
  addFields("evidence_aggregate", await answerOf(undeclared, "evidence_aggregate", { mode: "region" }));
  await undeclared.close();
  const many = await connectTo({ ...standIn, scopes: async () => scopes }, readScopePolicy("account:1"));
  for (const [name, args] of [...calls, ["get_original", { id: "x" }], ["inventory_search", { type: "user" }]] as typeof calls) {
    addFields(name, await answerOf(many, name, args));
  }
  await many.close();
});

describe("the mapping document", () => {
  it("is read in full: tables, rows and paths are found", () => {
    expect(tables.length).toBeGreaterThan(30);
    expect(documented("Filter").length).toBeGreaterThan(40);
    expect(documented("Returned field").length).toBeGreaterThan(90);
    expect(pathsInTables().length).toBeGreaterThan(200);
    expect(filters.size).toBe(10);
    expect([...fields.values()].reduce((sum, names) => sum + names.size, 0)).toBeGreaterThan(90);
    // Fields that only the stand-in backend shows.
    expect([...fields.get("evidence_search")!]).toContain("coverage[].note");
    expect([...fields.get("dns_search")!]).toEqual(expect.arrayContaining(["note", "records[].rcode"]));
    expect([...fields.get("catalog_lookup")!]).toContain("error");
    for (const [tool, names] of fields) expect([...names], tool).toContain("hiddenSecrets");
  });

  it("has a row for every filter, and no other (20261227-ocsf-types-and-validation/AC-9)", () => {
    expect(gaps(filters, documented("Filter"))).toEqual({ withoutRow: [], stale: [] });
  });

  it("has a row for every returned field, and no other (20261227-ocsf-types-and-validation/AC-9)", () => {
    expect(gaps(fields, documented("Returned field"))).toEqual({ withoutRow: [], stale: [] });
  });

  it("gives a path for each class, or a reason for having none (20261227-ocsf-types-and-validation/AC-9)", () => {
    const wrong: string[] = [];
    for (const kind of ["Filter", "Returned field", "Grouping mode"]) {
      for (const { heading, header, rows } of tablesOf(kind)) {
        const notes = header.indexOf("Notes");
        const columns = header.map((_, i) => i).filter((i) => i > 0 && i !== notes);
        for (const row of rows) {
          for (const column of columns) {
            const isNone = row[column] === "None";
            // A column that names no class has nothing to check a path against.
            const isPaths = classesIn(header[column]).length > 0 && /^`[^`]+`(, `[^`]+`)*$/.test(row[column]);
            if (!isNone && !isPaths) wrong.push(`"${heading}", ${row[0]}: "${row[column]}" is neither paths nor None`);
            if (isNone && !row[notes]) wrong.push(`"${heading}", ${row[0]}: None without a reason`);
          }
        }
      }
    }
    expect(wrong).toEqual([]);
  });

  it("uses only paths that exist in the schema (20261227-ocsf-types-and-validation/AC-10)", () => {
    const wrong = pathsInTables().flatMap(({ classUid, path, where }) => {
      const { problem } = follow(classUid, path);
      return problem ? [`${where}: ${path}: ${problem}`] : [];
    });
    expect(wrong).toEqual([]);
  });

  it("covers every searched class for every filter and grouping mode (20261227-ocsf-types-and-validation/AC-12, 20261227-neutral-tools/AC-22)", () => {
    const searched = ALL_CLASSES.filter((classUid) => classUid !== "2004");
    const isEvents = (table: Table) => codes(table.heading).includes("evidence_aggregate");
    const used = [...tablesOf("Filter"), ...tablesOf("Grouping mode")].filter(isEvents);
    expect(used).toHaveLength(3);
    for (const { header } of used) expect(header.flatMap(classesIn).sort()).toEqual(searched);
    expect(documented("Grouping mode").map((row) => row.name).sort()).toEqual([...groupingModes].sort());
  });

  it("gives the class and the source of each name that `classes` takes (20261227-neutral-tools/AC-7)", () => {
    const [{ rows }] = tablesOf("Name in the tools");
    expect(rows.map(([name]) => codes(name)[0])).toEqual([...EVENT_CLASSES]);
    for (const [name, , source] of rows) {
      const { sources } = selectClasses({ classes: codes(name) as EventClass[] });
      expect(sources, name).toEqual(codes(source));
    }
    expect(rows.map(([, eventClass]) => classesIn(eventClass)[0]).sort()).toEqual(ALL_CLASSES.filter((classUid) => classUid !== "2004"));
  });

  it("says None for exactly the classes that a filter or grouping mode leaves out (20261227-neutral-tools/AC-10)", () => {
    const values: Record<string, unknown> = { mutatingOnly: false, errorsOnly: true };
    const names = new Map(tablesOf("Name in the tools")[0].rows.map(([name, eventClass]) => [classesIn(eventClass)[0], codes(name)[0]]));
    const isEvents = (table: Table) => codes(table.heading).includes("evidence_aggregate");
    let checked = 0;
    for (const kind of ["Filter", "Grouping mode"]) {
      for (const { header, rows } of tablesOf(kind).filter(isEvents)) {
        for (const row of rows) {
          const [name] = codes(row[0]);
          if (["limit", "cursor", "mode", "classes"].includes(name)) continue;
          const none = header.flatMap((title, i) => (row[i] === "None" ? classesIn(title).map((classUid) => names.get(classUid)) : []));
          const { notSearched } = kind === "Filter" ? selectClasses({ [name]: values[name] ?? "x" }) : selectClasses({}, name as AggregationMode);
          expect(notSearched.map((left) => left.class).sort(), row[0]).toEqual(none.sort());
          for (const { lacks } of notSearched) expect(lacks).toEqual([name]);
          checked += 1;
        }
      }
    }
    expect(checked).toBe(15);
  });

  it("does not use the deprecated classes (20261227-ocsf-types-and-validation/AC-3)", () => {
    expect(markdown).not.toMatch(/\b300[15]\b/);
  });

  it("lists known profiles for each class", () => {
    expect([...profiles.keys()].sort()).toEqual(ALL_CLASSES);
    for (const [classUid, names] of profiles) {
      const known = Object.values(schema.classes[classUid].attributes).map((attribute) => attribute.profile);
      for (const name of names) expect(known, classUid).toContain(name);
    }
  });
});

describe("the class of each CloudTrail event (20261227-ocsf-types-and-validation/AC-11)", () => {
  const events = new Set(
    ["sample-incident", "demo-incident"].flatMap((bundle) =>
      ["cloudtrail-mgmt.jsonl", "cloudtrail-data.jsonl"].flatMap((file) =>
        readFileSync(join(ROOT, "evidence", bundle, file), "utf8")
          .split("\n")
          .filter((line) => line.trim())
          .map((line) => JSON.parse(line) as { eventSource: string; eventName: string })
          .map(({ eventSource, eventName }) => `${eventSource} ${eventName}`),
      ),
    ),
  );
  const rows = tablesOf("Event source").flatMap((table) =>
    table.rows.flatMap(([source, names, eventClass]) =>
      codes(names).map((name) => ({ event: `${codes(source)[0]} ${name}`, classes: classesIn(eventClass) })),
    ),
  );
  /** The IAM calls listed for a class. */
  const iamCalls = (classUid: string) =>
    tablesOf("What changes")
      .filter((table) => classesIn(table.heading).includes(classUid))
      .flatMap((table) => table.rows.flatMap((row) => codes(row[1])));

  it("is given exactly once for every event in the two bundles", () => {
    expect(events.size).toBeGreaterThan(50);
    expect(rows.map((row) => row.event).sort()).toEqual([...events].sort());
  });

  it.each([
    ["3007", ["CreateUser"], ["DeleteUser"]],
    ["3008", ["CreateRole", "CreateServiceLinkedRole"], ["DeleteRole", "DeleteServiceLinkedRole"]],
  ])("gives each IAM call of class %s an activity that is true of it (code-review F13)", (classUid, creates, deletes) => {
    const activities = tablesOf("What changes")
      .filter((table) => classesIn(table.heading).includes(classUid))
      .flatMap((table) => table.rows.flatMap((row) => codes(row[1]).map((call) => ({ call, activity: row[2] }))));
    const numbers = schema.classes[classUid].attributes.activity_id.enum;
    for (const { call, activity } of activities) {
      expect(activity, call).toMatch(/^[A-Z][A-Za-z ]+ \(\d+\)$/);
      expect(numbers, call).toContain(Number(/\((\d+)\)/.exec(activity)![1]));
    }
    // In these classes, Create and Delete are about the user or the role itself.
    const callsWith = (activity: string) => activities.filter((a) => a.activity === activity).map((a) => a.call).sort();
    expect(callsWith("Create (1)")).toEqual(creates);
    expect(callsWith("Delete (3)")).toEqual(deletes);
  });

  it("follows the rule in the document", () => {
    const [user, role] = [iamCalls("3007"), iamCalls("3008")];
    expect([user.length, role.length]).toEqual([33, 15]);
    expect(new Set([...user, ...role]).size).toBe(48);
    for (const { event, classes } of rows) {
      const [source, name] = event.split(" ");
      const isIam = source === "iam.amazonaws.com";
      const expected =
        event === "signin.amazonaws.com ConsoleLogin" ? "3002"
        : isIam && user.includes(name) ? "3007"
        : isIam && role.includes(name) ? "3008"
        : "6003";
      expect(classes, event).toEqual([expected]);
    }
  });
});

/** The text under a heading, up to the next heading of any level. */
function section(heading: string): string {
  const lines = markdown.split("\n");
  const start = lines.findIndex((line) => line.replace(/^#+ /, "") === heading && line.startsWith("#"));
  if (start < 0) return "";
  const end = lines.findIndex((line, i) => i > start && line.startsWith("#"));
  return lines.slice(start + 1, end < 0 ? undefined : end).join("\n");
}

describe("the class of each other AWS source (20261227-ocsf-types-and-validation/AC-11)", () => {
  it.each([
    ["GuardDuty findings", "2004"],
    ["Route 53 Resolver DNS query logs", "4003"],
    ["VPC Flow Logs", "4001"],
    ["S3 server access logs", "6005"],
  ])("names one class for %s", (source, classUid) => {
    const rows = tablesOf("AWS source").flatMap((table) => table.rows).filter((row) => row[0] === source);
    expect(rows.map((row) => classesIn(row[1]))).toEqual([[classUid]]);
  });
});

describe("the class of S3 access logs (20261227-ocsf-types-and-validation/AC-13)", () => {
  it("is confirmed with its reason", () => {
    expect(markdown).toMatch(/\*\*Why S3 server access logs are Datastore Activity\.\*\* OCSF describes that class/);
  });
});

describe("results that would differ from today (20261227-ocsf-types-and-validation/AC-15)", () => {
  const rows = tablesOf("Tool and filter").flatMap((table) => table.rows);

  // Those tables use the names of their time. code-review F3 added every row after the first two.
  it.each([
    ["evidence_search", "errorsOnly"],
    ["evidence_search", "mutatingOnly"],
    ["evidence_search", "principal"],
    ["evidence_aggregate", "principal"],
    ["evidence_aggregate", "eventName"],
    ["evidence_aggregate", "region"],
    ["evidence_aggregate", "eventSource"],
    ["evidence_aggregate", "sourceIP"],
    ["evidence_search", "contains"],
    ["list_findings", "contains"],
    ["dns_search", "contains"],
    ["network_search", "contains"],
    ["s3_access_search", "contains"],
    ["network_search", "sourceIP"],
    ["s3_access_search", "sourceIP"],
    ["list_findings", "createdAt"],
    ["list_findings", "limit"], // code-review F15
  ])("include %s: %s", (tool, filter) => {
    const row = rows.find(([where]) => codes(where).includes(tool) && codes(where).includes(filter));
    expect(row?.[2]).toBeTruthy();
  });

  it("tell reading from changing by the class and the activity (code-review F2)", () => {
    // 2 and 5 are Read and List in API Activity, and are changes in the two other classes.
    for (const classUid of ["3007", "3008", "6003"]) {
      expect(schema.classes[classUid].attributes.activity_id.enum).toEqual(expect.arrayContaining([2, 5]));
    }
    const paths = pathsInTables().filter(({ where }) => /`(mutatingOnly|events\[\]\.readOnly)`/.test(where));
    for (const name of ["class_uid", "activity_id"]) {
      expect(paths.filter(({ path }) => path === name).map(({ classUid }) => classUid).sort()).toEqual(
        // Datastore Activity has the filter, but no field that says it.
        ["3002", "3002", "3007", "3007", "3008", "3008", "6003", "6003", "6005"],
      );
    }
  });

  it("have a key for grouping events without an address (code-review F5)", () => {
    const row = tablesOf("Grouping mode").flatMap((table) => table.rows).find(([mode]) => mode === "`sourceIP`")!;
    for (const cell of row.slice(1, 3)) expect(codes(cell)).toContain("src_endpoint.name");
  });

  it("give the rule for a failed event without an error code (code-review F4, F14)", () => {
    const rule = section("What `status_id` says").replace(/\s+/g, " ");
    expect(rule).toContain("any event from `signin.amazonaws.com` whose `responseElements` holds the value `Failure`");
  });

  it("keep the bucket name as the tool returns it (code-review F15)", () => {
    const row = tablesOf("Returned field").flatMap((table) => table.rows).find(([name]) => name === "`records[].bucket`");
    expect(row?.[2]).toContain("Without the hyphen at the end");
  });

  it("have no row for `account`, and say what replaced it (20261227-typed-scopes/AC-19)", () => {
    const names = tablesOf("Returned field").flatMap((table) => table.rows.flatMap(([name]) => codes(name)));
    expect(names).not.toContain("account");
    expect(names.filter((name) => name === "scopes.found[].scopeStatus")).toHaveLength(7);
    const changed = tablesOf("Answer").filter(({ heading }) => heading === "Answers that changed to report scopes");
    expect(changed.flatMap(({ rows }) => rows)).toHaveLength(3);
    for (const row of changed[0].rows) expect(row.filter((cell) => !cell), row[0]).toEqual([]);
  });

  it("count the S3 records without an address or requester as the sample bundle holds them (code-review F7)", () => {
    const records = readFileSync(join(ROOT, "evidence/sample-incident/s3-access.jsonl"), "utf8")
      .split("\n")
      .filter((line) => line.trim())
      .map((line) => JSON.parse(line));
    const noAddress = records.filter((r) => r.remote_ip === "-");
    const noRequester = records.filter((r) => r.remote_ip !== "-" && r.requester === "-");
    expect(section("Datastore Activity (6005)").replace(/\s+/g, " ")).toContain(
      `${noAddress.length} of ${records.length} S3 records have no source address, and another ${noRequester.length} have no requester`,
    );
  });

  it("count the failed console sign-ins without an error code as the demo bundle holds them", () => {
    const failed = readFileSync(join(ROOT, "evidence/demo-incident/cloudtrail-mgmt.jsonl"), "utf8")
      .split("\n")
      .filter((line) => line.trim())
      .map((line) => JSON.parse(line))
      .filter((e) => e.eventName === "ConsoleLogin" && e.responseElements?.ConsoleLogin === "Failure" && !e.errorCode);
    expect(failed.length).toBeGreaterThan(0);
    expect(section("Answers changed on purpose after the conversion")).toContain(`The ${failed.length} failed console sign-ins`);
  });
});

describe("the document since the conversion (20261227-aws-normalizers/AC-16)", () => {
  const words = (text: string) => text.replace(/\s+/g, " ");

  it("says that records are converted, and that the answers keep the AWS shape", () => {
    expect(words(markdown)).toContain("**Every AWS record is converted to OCSF when it is loaded.**");
    expect(words(markdown)).toContain("still answer in the AWS shape");
    expect(markdown).not.toMatch(/No record is converted/);
  });

  it("marks every earlier difference as handled", () => {
    const [table] = tablesOf("Tool and filter");
    expect(table.header).toEqual(["Tool and filter", "Before", "With OCSF alone", "Since the conversion"]);
    expect(table.rows).toHaveLength(11);
    for (const row of table.rows) expect(row[3], row[0]).toMatch(/^No difference\. \S/);
  });

  it("lists `errorsOnly` as changed on purpose, with a reason (20261228-failed-sign-ins-in-errors-only/AC-5)", () => {
    const tables = tablesOf("Tool and filter").filter(({ heading }) => heading === "Answers changed on purpose after the conversion");
    expect(tables.map(({ header }) => header)).toEqual([["Tool and filter", "Before", "Now", "Reason"]]);
    const [row, ...others] = tables[0].rows;
    expect(others).toEqual([]);
    expect(codes(row[0])).toEqual(["evidence_search", "evidence_aggregate", "errorsOnly"]);
    expect(row.filter((cell) => !cell)).toEqual([]);

    const filter = tablesOf("Filter")
      .filter(({ heading }) => codes(heading).includes("evidence_search"))
      .flatMap(({ rows }) => rows)
      .find(([name]) => name === "`errorsOnly`")!;
    expect(filter.at(-1)).toContain("Failure (2)");
    expect(filter.at(-1)).not.toContain("status_code");
  });

  // aws-answers.test.ts checks the answers themselves.
  it("lists each kind of input whose answer changed, with a reason", () => {
    const [table] = tablesOf("Input");
    expect(table.header).toEqual(["Input", "Before", "Since the conversion", "Reason"]);
    for (const row of table.rows) expect(row.filter((cell) => !cell), row[0]).toEqual([]);
    const inputs = table.rows.map(([input]) => input);
    for (const start of [
      "A line of a log, or an item in `findings.json`, that is JSON but not an object",
      "`null`, blank text, `true` or `false` for a number in flow logs, or for `bytes_sent`",
      "`null`, blank text, `true` or `false` for the start or end of a flow record",
      "A port that is not a whole number between 0 and 65535, or a count",
      "A list or an object where one value is expected",
      "A number, `true` or `false` in a CloudTrail text field",
      "Empty text for part of a CloudTrail caller",
      "Empty text for an error code",
      "Empty text for `eventCategory`",
      "Empty text for a lower-case name in a finding",
      "A finding whose score is not a number",
      "An S3 access time with an unknown month",
      "A CloudTrail time that is not text",
      "The start or end of a flow record beyond the range of dates",
      "A `findings.json` that is not a valid JSON list",
    ]) {
      expect(inputs.filter((input) => input.startsWith(start)), start).toHaveLength(1);
    }
    expect(inputs).toHaveLength(15);
  });

  it("states the class of a call marked as read-only (20261227-aws-normalizers/AC-6)", () => {
    expect(words(section("The rule for CloudTrail"))).toContain(
      "1. A record with `readOnly: true` is API Activity (6003), also for a sign-in or an IAM call",
    );
  });

  // 20261227-neutral-tools/AC-19
  it("gives the level that the code uses for every range of GuardDuty scores", () => {
    const [table] = tablesOf("GuardDuty score");
    expect(table.header).toEqual(["GuardDuty score", "Level", "`severity_id`"]);
    const ranges = table.rows.map(([score, name, id]) => {
      const [from, below] = [/^From (\d+\.\d)/, /[Bb]elow (\d+\.\d)$/].map((limit) => limit.exec(score)?.[1]);
      return { score, name, id: Number(id), from: Number(from ?? -Infinity), below: Number(below ?? Infinity) };
    });
    const [none, ...scores] = ranges;
    expect(none.score).toBe("None, or one that is not a number");
    // The ranges follow each other without a hole.
    expect(scores.map(({ from }) => from)).toEqual([-Infinity, ...scores.slice(0, -1).map(({ below }) => below)]);
    expect(scores.at(-1)!.below).toBe(Infinity);

    const levelOf = (Severity?: unknown) =>
      convertOne(guardDuty, { CreatedAt: "2026-08-28T12:00:00Z", Severity }).event.severity_id as keyof typeof SEVERITY_NAMES;
    for (const { name, id } of ranges) expect(SEVERITY_NAMES[id as keyof typeof SEVERITY_NAMES]).toBe(name);
    for (const score of [undefined, "high"]) expect(levelOf(score)).toBe(none.id);
    for (const score of [0.9, 1.0, 3.9, 4.0, 6.9, 7.0, 8.9, 9.0]) {
      const inRange = scores.filter(({ from, below }) => score >= from && score < below);
      expect(inRange.map(({ id }) => id), String(score)).toEqual([levelOf(score)]);
    }
  });

  // 20261227-neutral-tools/AC-14
  it("gives the type that the code uses for each key of the snapshot", () => {
    const [table] = tablesOf("Key in `account-state.json`");
    const rows = table.rows.map((row) => row.map((cell) => codes(cell)[0]));
    expect(rows).toEqual(RESOURCE_TYPES.map((type) => [KIND_OF[type], type]));
    expect(rows).toHaveLength(5);
  });

  // 20261227-neutral-tools/AC-16
  it("uses the official names of the levels", () => {
    const { enum: numbers, names } = schema.classes["2004"].attributes.severity_id as { enum: number[]; names: Record<string, string> };
    const official = numbers.filter((id) => id !== 99).map((id) => [String(id), names[String(id)]]);
    expect(Object.entries(SEVERITY_NAMES)).toEqual(official);
    expect(SEVERITY_FILTER).toEqual(official.slice(1).map(([, name]) => name));
  });

  it("gives the DNS results that the code uses (20261227-aws-normalizers/AC-3)", () => {
    const [table] = tablesOf("Result in the DNS log");
    const expected = [...RESULTS].map(([name, { rcode_id, rcode }]) => [`\`${name}\``, String(rcode_id), `\`${rcode}\``]);
    expect(table.rows).toEqual(expected);
  });

  it.each<[string, Normalizer, unknown]>([
    ["GuardDuty", guardDuty, { UpdatedAt: "2026-08-28T12:00:00Z" }],
    ["DNS", resolverDns, '{"query_timestamp":"2026-08-28T12:00:00Z"}'],
    ["Flow logs", vpcFlowLogs, '{"start":"1787918400"}'],
    ["S3 access", s3Access, '{"time":"[28/Aug/2026:12:00:00 +0000]"}'],
  ])("names the gaps that the code lists for %s (20261227-aws-normalizers/AC-4)", (log, normalizer, record) => {
    const row = tablesOf("AWS log").flatMap((table) => table.rows).find(([name]) => name === log)!;
    expect(convertOne(normalizer, record).missing).toEqual(codes(row[1]).sort());
  });
});

describe("required fields (20261227-ocsf-types-and-validation/AC-14)", () => {
  /** The rows that hold for a class: its own table and the one for all classes. */
  function requiredRows(classUid: string): string[][] {
    return tablesOf("Required field")
      .filter(({ heading }) => heading === "All eight classes" || classesIn(heading).includes(classUid))
      .flatMap((table) => table.rows);
  }

  it.each(ALL_CLASSES)("of class %s all have a row that says what fills them", (classUid) => {
    const rows = requiredRows(classUid);
    const listed = rows.flatMap((row) => codes(row[0]));
    const problems = listed.flatMap((path) => follow(classUid, path).problem ?? []);
    problems.push(...rows.filter((row) => row.some((cell) => !cell)).map((row) => `${row[0]}: empty cell`));

    // The event itself, and every object that a path of this class goes through.
    const used = [...pathsInTables().filter((p) => p.classUid === classUid).map((p) => p.path), ...listed];
    const steps = new Map(used.flatMap((path) => follow(classUid, path).steps).map((step) => [step.prefix, step.shape]));
    expect(steps.size).toBeGreaterThan(5);
    for (const [prefix, shape] of steps) {
      const at = (name: string) => (prefix ? `${prefix}.${name}` : name);
      // "resources" in a rule stands for "resources[]" in a path.
      const isListed = (name: string) =>
        listed.some((path) => path.replace(/\[\]$/, "") === at(name) || path.startsWith(`${at(name)}.`));
      for (const [name, { requirement, profile }] of Object.entries(shape.attributes)) {
        const applies = !profile || profiles.get(classUid)!.includes(profile);
        if (requirement === "required" && applies && !listed.includes(at(name))) problems.push(`${at(name)}: no row`);
      }
      const anyOf = shape.constraints?.at_least_one;
      if (anyOf && !anyOf.some(isListed)) problems.push(`${prefix || "the event"}: no row for any of ${anyOf.join(", ")}`);
    }
    expect(problems).toEqual([]);
  });

  const gapName = { name: "not provided by source" };
  it.each<[string, Record<string, unknown>]>([
    ["an API call without caller or address", { ...apiActivity, actor: { user: gapName }, src_endpoint: gapName }],
    ["a sign-in without a user ARN or address", { ...authentication, user: gapName, src_endpoint: gapName }],
    ["a user change without a user name", { ...userManagement, user: gapName }],
    ["a role change without a role name", { ...roleManagement, iam_role: gapName }],
    ["a finding without an ID or resource", { ...detectionFinding, finding_info: { uid: gapName.name }, resources: [gapName] }],
    ["a DNS query from a known instance only", { ...dnsActivity, src_endpoint: { instance_uid: "server-1" } }],
    ["a flow record without addresses", { ...networkActivity, src_endpoint: gapName, dst_endpoint: gapName }],
  ])("can be filled as the document says for %s", (_name, event) => {
    expect(validateEvent(event)).toEqual([]);
  });

  it("can be filled as the document says for an S3 record without an address or requester", () => {
    const gap = { name: "not provided by source" };
    expect(markdown).toContain(`\`${gap.name}\``);
    const event = { ...datastoreActivity, src_endpoint: gap, actor: { user: gap } };
    expect(validateEvent(event)).toEqual([]);
  });
});
