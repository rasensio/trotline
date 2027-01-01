/**
 * Generates a bundle of 500,000 invented events and measures the real server on it
 * (npm run benchmark). It ends with an error when a target is missed or a count is wrong.
 *
 *   npm run benchmark               # the bundle is removed at the end
 *   npm run benchmark -- --ocsf     # one file with OCSF events and a manifest, in place of the AWS files
 *   npm run benchmark -- --keep     # the bundle stays, and its path is printed
 *
 * The events are copies of those in evidence/sample-incident/, as large as the originals. The OCSF
 * events are copies of those in a test bundle, with more text, so that they are as large. Their
 * IDs, times, addresses and names are worked out from their position, so the same plan always
 * gives the same bytes. See "Large bundles" in docs/ARCHITECTURE.md for the last results.
 */

import { closeSync, existsSync, mkdtempSync, openSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync, writeSync } from "node:fs";
import { cpus, release, tmpdir, totalmem, type } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { MANIFEST_FILE } from "../tools/src/bundle-manifest.js";
import { DEFAULT_LIMIT } from "../tools/src/paging.js";

export interface BundlePlan {
  cloudTrail: number;
  dns: number;
  flowLogs: number;
  s3Access: number;
  findings: number;
}

export const FULL_PLAN: BundlePlan = { cloudTrail: 450_000, dns: 20_000, flowLogs: 15_000, s3Access: 14_000, findings: 1_000 };

/** One search, and what its answer must hold. */
export interface ExpectedSearch {
  tool: string;
  arguments: Record<string, unknown>;
  /** Events in the answer, or the total of all groups or sources. */
  count: number;
  /** The answer holds events whose record has an invented secret. */
  hides?: boolean;
  /** How many events match in all, also those that the answer leaves out. */
  matched?: number;
  /** How many parts of a cut result to read. One when it is left out. */
  parts?: number;
}

export type Expected = ExpectedSearch[];

const SAMPLE = "evidence/sample-incident";
const LOADING_LIMIT_MS = 60_000;
const SEARCH_LIMIT_MS = 2_000;
/** So that a missed target is reported with its time, and not as a lost connection. */
const REQUEST_TIMEOUT_MS = 5 * 60_000;
/** A log file up to this size could be read as one text, which would prove less. */
const LARGEST_TEXT = 537_000_000;
/** The client closes the connection at a longer answer. Its own limit is 10 MB, and very many groups can be more. */
const LARGEST_ANSWER = 100_000_000;
const HIGHEST_LIMIT = 1000;

// --- Generating --------------------------------------------------------------

type Fields = Record<string, unknown>;
const START = Date.parse("2026-08-01T00:00:00Z");
/** The time that the events cover. */
const SECONDS = 2_000_000;
/** About how many events a cut result holds that is read to its end. */
const FOLLOWED = 3_500;
/** Every so many CloudTrail events hold an invented secret. */
const SECRET_EVERY = 10;
/** How many source addresses there are. A search that groups by address returns all of them. */
const ADDRESSES = 20_000;
export const PASSWORD = ["invented", "pass", "word"].join("-");
const SIGNATURE = "0123456789abcdef".repeat(4);
const WITH_SECRET =
  `, "exampleRequest": {"masterUserPassword": "${PASSWORD}", ` +
  `"url": "https://example-bucket.s3.amazonaws.com/key?X-Amz-Expires=60&X-Amz-Signature=${SIGNATURE}"}}`;

const padded = (n: number, length: number) => String(n).padStart(length, "0");
const hex = (n: number, length: number) => n.toString(16).padStart(length, "0");
/** Not in order, so that sorting has work to do. */
const timeOf = (i: number) => START + ((i * 7919) % SECONDS) * 1000;
const isoOf = (i: number) => new Date(timeOf(i)).toISOString().replace(".000", "");
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function s3TimeOf(i: number): string {
  const [, year, month, day, time] = isoOf(i).match(/(\d+)-(\d+)-(\d+)T(.+)Z/)!;
  return `[${day}/${MONTHS[Number(month) - 1]}/${year}:${time} +0000]`;
}

/** What replaces a value of the sample. */
const VALUES: Record<string, (i: number) => string> = {
  uuid: (i) => `${hex(i, 8)}-0000-4000-8000-${hex(i * 31, 12)}`,
  id: (i) => hex(i, 32).toUpperCase(),
  address: (i) => `10.${(i % ADDRESSES) >> 8}.${i % ADDRESSES & 255}.10`,
  user: (i) => padded(i % 500, 3),
  iso: isoOf,
  seconds: (i) => String(timeOf(i) / 1000),
  s3Time: s3TimeOf,
};

/** The text of a record, cut where a value is put in. */
interface Template {
  record: Fields;
  parts: string[];
}

/** `holes` names the fields that change, and the kind of their value. The spacing stays. */
function templateOf(text: string, holes: Record<string, keyof typeof VALUES>): Template {
  let marked = text;
  for (const [field, kind] of Object.entries(holes)) {
    marked = marked.replace(new RegExp(`("${field}": ")(?:[^"\\\\]|\\\\.)+(")`, "g"), (whole, before: string, after: string) =>
      // The name of a service, or "-", stands where there is no address.
      kind === "address" && !/": "\d+\.\d+\.\d+\.\d+"$/.test(whole) ? whole : `${before}\0${kind}\0${after}`,
    );
  }
  const record = JSON.parse(text) as Fields;
  const user = (record.userIdentity as Fields | undefined)?.userName;
  if (typeof user === "string") marked = marked.replaceAll(user, `${user}-\0user\0`);
  return { record, parts: marked.split("\0") };
}

/** Texts and kinds of value take turns. */
const render = ({ parts }: Template, i: number): string => parts.map((part, n) => (n % 2 === 0 ? part : VALUES[part](i))).join("");

function readTemplates(files: string[], holes: Record<string, keyof typeof VALUES>): Template[] {
  return files.flatMap((file) =>
    readFileSync(join(SAMPLE, file), "utf8").split("\n").filter((line) => line.trim()).map((line) => templateOf(line.trim(), holes)),
  );
}

function writeLines(path: string, count: number, lineOf: (i: number) => string): void {
  const file = openSync(path, "w");
  try {
    for (let i = 0; i < count; ) {
      const lines: string[] = [];
      for (; i < count && lines.length < 2000; i++) lines.push(lineOf(i));
      writeSync(file, `${lines.join("\n")}\n`);
    }
  } finally {
    closeSync(file);
  }
}

/** How many of `count` records are made from a template like this. Templates are used in turn. */
function countOf(count: number, templates: Template[], matches: (record: Fields) => boolean): number {
  return templates.reduce((sum, { record }, n) => (matches(record) ? sum + Math.floor((count - n - 1) / templates.length) + 1 : sum), 0);
}

/** Writes the bundle, and returns what each query must find. The same plan gives the same bytes. */
export function generateBundle(folder: string, plan: BundlePlan): Expected {
  // Missing evidence would be read as empty, so a wrong folder must fail here.
  if (!existsSync(SAMPLE)) throw new Error(`${SAMPLE} not found. Run this from the repository root.`);

  const cloudTrail = readTemplates(["cloudtrail-mgmt.jsonl", "cloudtrail-data.jsonl"], {
    eventTime: "iso", eventID: "uuid", requestID: "uuid", sourceIPAddress: "address",
  });
  writeLines(join(folder, "cloudtrail-mgmt.jsonl"), plan.cloudTrail, (i) => {
    const line = render(cloudTrail[i % cloudTrail.length], i);
    return i % SECRET_EVERY === 0 ? line.slice(0, -1) + WITH_SECRET : line;
  });

  const dns = readTemplates(["dns-queries.jsonl"], { query_timestamp: "iso", srcaddr: "address" });
  writeLines(join(folder, "dns-queries.jsonl"), plan.dns, (i) => render(dns[i % dns.length], i));

  const flowLogs = readTemplates(["flow-logs.jsonl"], { start: "seconds", end: "seconds", srcaddr: "address" });
  writeLines(join(folder, "flow-logs.jsonl"), plan.flowLogs, (i) => render(flowLogs[i % flowLogs.length], i));

  const s3Access = readTemplates(["s3-access.jsonl"], { time: "s3Time", request_id: "id", remote_ip: "address" });
  writeLines(join(folder, "s3-access.jsonl"), plan.s3Access, (i) => render(s3Access[i % s3Access.length], i));

  const findings = (JSON.parse(readFileSync(join(SAMPLE, "findings.json"), "utf8")) as Fields[]).map((finding) =>
    templateOf(JSON.stringify(finding, null, 2), { Id: "id", CreatedAt: "iso", UpdatedAt: "iso" }),
  );
  const items = Array.from({ length: plan.findings }, (_, i) => render(findings[i % findings.length], i));
  writeFileSync(join(folder, "findings.json"), `[\n${items.join(",\n")}\n]\n`);
  writeFileSync(join(folder, "account-state.json"), `${JSON.stringify({ "iam-users": [{ id: "ci-deploy-svc-001" }] }, null, 2)}\n`);

  // --- What the queries must find, worked out from the plan ---
  const NOTHING = "no-record-holds-this";
  /** The classes that CloudTrail holds. */
  const CALLS = ["sign-in", "api-activity", "user-change", "role-change"];
  const shown = (count: number, limit = DEFAULT_LIMIT) => Math.min(count, limit);
  const listed = (tool: string, many: Record<string, unknown>, all: number, matching: number): Expected => [
    { tool, arguments: { contains: NOTHING }, count: 0, matched: 0 },
    { tool, arguments: many, count: shown(matching), matched: matching },
    { tool, arguments: { ...many, limit: HIGHEST_LIMIT }, count: shown(matching, HIGHEST_LIMIT), matched: matching },
    { tool, arguments: { limit: HIGHEST_LIMIT }, count: shown(all, HIGHEST_LIMIT), matched: all },
  ];
  /** Reads a cut result to its end (20261227-compact-results/AC-20). A small bundle gets a lower limit, so that it is cut too. */
  const followed = (tool: string, filter: Record<string, unknown>, matching: number): ExpectedSearch => {
    const limit = Math.min(HIGHEST_LIMIT, Math.ceil(matching / 3));
    return { tool, arguments: { ...filter, limit }, count: shown(matching, limit), matched: matching, parts: Math.ceil(matching / limit) };
  };
  /** The same, for the first events of these logs: about `FOLLOWED` of them, or half of a small log. */
  const followedInTime = (tool: string, ...logs: number[]): ExpectedSearch => {
    const all = logs.reduce((sum, count) => sum + count, 0);
    const until = START + Math.floor(SECONDS * Math.min(0.5, FOLLOWED / all)) * 1000;
    const matching = logs.reduce((sum, count) => sum + Array.from({ length: count }, (_, i) => timeOf(i)).filter((time) => time <= until).length, 0);
    return followed(tool, { until: new Date(until).toISOString() }, matching);
  };
  /** The part after the first one of a search without a filter, which has the most to sort. */
  const second = (tool: string, all: number): ExpectedSearch => ({ tool, arguments: {}, count: shown(all), matched: all, parts: 2 });
  const invoked = countOf(plan.cloudTrail, cloudTrail, (r) => `${r.eventName} ${r.userAgent}`.toLowerCase().includes("invokemodel"));
  const aggregated = ["operation", "actor", "sourceIP", "region", "service"].flatMap((mode): Expected => [
    { tool: "evidence_aggregate", arguments: { mode, classes: CALLS }, count: plan.cloudTrail },
    { tool: "evidence_aggregate", arguments: { mode, classes: CALLS, contains: "invokemodel" }, count: invoked },
  ]);
  // Over all classes. A field that a class does not have leaves the class out.
  const { cloudTrail: calls, s3Access: requests, dns: lookups, flowLogs: connections } = plan;
  const ACTOR = "app-backend";
  const ofActor =
    countOf(calls, cloudTrail, (r) => String((r.userIdentity as Fields | undefined)?.arn).includes(ACTOR)) +
    countOf(requests, s3Access, (r) => String(r.requester).includes(ACTOR));
  const all = calls + requests + lookups + connections;
  const inGroups = { operation: calls + requests, actor: calls + requests, sourceIP: all, region: calls + lookups, service: calls };
  const everyClass: Expected = [
    ...listed("evidence_search", { actor: ACTOR }, all, ofActor),
    ...Object.entries(inGroups).map(([mode, count]) => ({ tool: "evidence_aggregate", arguments: { mode }, count })),
    { tool: "evidence_aggregate", arguments: { mode: "sourceIP", actor: ACTOR }, count: ofActor },
  ];
  const high = countOf(plan.findings, findings, (r) => Number(r.Severity) >= 7);
  const cut: Expected = [
    second("evidence_search", all),
    second("dns_search", lookups),
    second("network_search", connections),
    second("data_access_search", requests),
    second("list_findings", plan.findings),
    followedInTime("evidence_search", calls, requests, lookups, connections),
    followedInTime("dns_search", lookups),
    followedInTime("network_search", connections),
    followedInTime("data_access_search", requests),
    // It has no time filter, and holds fewer events than the others.
    followed("list_findings", { minSeverity: "High" }, high),
  ];
  return [
    { tool: "list_sources", arguments: {}, count: Object.values(plan).reduce((sum, count) => sum + count, 0) },
    ...everyClass,
    ...cut,
    ...listed("evidence_search", { contains: "invokemodel" }, plan.cloudTrail, invoked).map((search) => ({
      ...search,
      arguments: { ...search.arguments, classes: CALLS },
      // Only a full answer is sure to hold one of them.
      hides: search.count === HIGHEST_LIMIT,
    })),
    ...aggregated,
    { tool: "evidence_aggregate", arguments: { mode: "operation", contains: NOTHING }, count: 0 },
    ...listed("dns_search", { contains: "GUARDDUTY" }, plan.dns, countOf(plan.dns, dns, (r) => String(r.query_name).includes("guardduty"))),
    ...listed("network_search", { action: "REJECT" }, plan.flowLogs, countOf(plan.flowLogs, flowLogs, (r) => r.action === "REJECT")),
    ...listed("data_access_search", { errorsOnly: true }, plan.s3Access, countOf(plan.s3Access, s3Access, (r) => Number(r.http_status) >= 400)),
    ...listed("list_findings", { minSeverity: "High" }, plan.findings, high),
  ];
}

/** The file that `generateOcsfBundle` writes. */
export const OCSF_FILE = "events.jsonl";
const OCSF_SAMPLE = "tools/src/__tests__/fixtures/mixed-bundle/sso/events.jsonl";
/** What products add to an event that OCSF has no field for. It makes an event about as large as one of CloudTrail. */
const MORE_TEXT = "An invented detail of the product. ".repeat(25);

/** Writes a bundle with a manifest and one file, with OCSF events of all eight classes in turn. Returns what each query must find. */
export function generateOcsfBundle(folder: string, count: number): Expected {
  if (!existsSync(OCSF_SAMPLE)) throw new Error(`${OCSF_SAMPLE} not found. Run this from the repository root.`);
  const samples: Template[] = readFileSync(OCSF_SAMPLE, "utf8").trim().split("\n").map((line) => ({ record: JSON.parse(line) as Fields, parts: [] }));
  const personIn = ({ class_uid, user, actor }: Fields) => (class_uid === 3002 ? user : (actor as Fields | undefined)?.user) as Fields | undefined;
  writeLines(join(folder, OCSF_FILE), count, (i) => {
    const event = structuredClone(samples[i % samples.length].record);
    event.time = timeOf(i);
    if (event.end_time !== undefined) event.end_time = timeOf(i) + 30_000;
    if (event.src_endpoint) (event.src_endpoint as Fields).ip = VALUES.address(i);
    const person = personIn(event);
    if (person) person.name = String(person.name).replace("@", `-${VALUES.user(i)}@`);
    const finding = event.finding_info as Fields | undefined;
    if (finding) Object.assign(finding, { uid: VALUES.uuid(i), created_time: timeOf(i) });
    (event.metadata as Fields).uid = VALUES.uuid(i);
    const line = JSON.stringify({ ...event, unmapped: { detail: MORE_TEXT } });
    return i % SECRET_EVERY < 2 ? line.slice(0, -1) + WITH_SECRET : line;
  });
  const scope = { type: "tenant", id: "example-org" };
  writeFileSync(join(folder, MANIFEST_FILE), `${JSON.stringify({ version: 1, files: [{ path: OCSF_FILE, source: "ocsf", scope }] }, null, 2)}\n`);

  const of = (...classes: number[]) => countOf(count, samples, ({ class_uid }) => classes.includes(class_uid as number));
  const [calls, requests, lookups, connections, findings] = [of(3002, 3007, 3008, 6003), of(6005), of(4003), of(4001), of(2004)];
  const all = calls + requests + lookups + connections;
  const ofActor = countOf(count, samples, (record) => String(personIn(record)?.name).startsWith("alex"));
  const inGroups = { operation: calls + requests, actor: calls + requests, sourceIP: all, region: calls + lookups, service: calls };
  /** No match, one filter, the largest answer, and the second part of a cut result. */
  const searched = (tool: string, filter: Fields, matching: number, total: number): Expected => [
    { tool, arguments: { contains: "no-record-holds-this" }, count: 0, matched: 0 },
    { tool, arguments: filter, count: Math.min(matching, DEFAULT_LIMIT), matched: matching },
    { tool, arguments: { limit: HIGHEST_LIMIT }, count: Math.min(total, HIGHEST_LIMIT), matched: total, hides: tool === "evidence_search" },
    { tool, arguments: {}, count: Math.min(total, DEFAULT_LIMIT), matched: total, parts: 2 },
  ];
  return [
    { tool: "list_sources", arguments: {}, count },
    ...searched("evidence_search", { actor: "alex" }, ofActor, all),
    ...Object.entries(inGroups).map(([mode, total]) => ({ tool: "evidence_aggregate", arguments: { mode }, count: total })),
    { tool: "evidence_aggregate", arguments: { mode: "sourceIP", actor: "alex" }, count: ofActor },
    ...searched("dns_search", { contains: "example.net" }, lookups, lookups),
    ...searched("network_search", { action: "REJECT" }, connections, connections),
    ...searched("data_access_search", { errorsOnly: true }, requests / 2, requests),
    ...searched("list_findings", { minSeverity: "High" }, findings, findings),
  ];
}

// --- Measuring ---------------------------------------------------------------

export interface Measured {
  loadingMs: number;
  /** Each part of a cut result is a search of its own. */
  searches: { search: ExpectedSearch; ms: number; part?: number }[];
  /** The most memory that the server process used. */
  peakBytes: number;
  /** What is wrong with the answers. */
  problems: string[];
}

/** The events in an answer, or the total of its groups or of its sources. */
function countIn(answer: Fields): number {
  // The snapshot holds no events.
  const sources = answer.sources as { events?: number }[] | undefined;
  if (sources) return sources.reduce((sum, { events }) => sum + (events ?? 0), 0);
  const buckets = answer.buckets as { count: number }[] | undefined;
  if (buckets) return buckets.reduce((sum, { count }) => sum + count, 0);
  return ((answer.events ?? answer.findings ?? answer.records) as unknown[]).length;
}

const nameOf = ({ tool, arguments: args }: ExpectedSearch, part = 1) => `${tool} ${JSON.stringify(args)}${part > 1 ? `, part ${part}` : ""}`;

/** What is wrong with this answer, if anything. */
export function problemWith(search: ExpectedSearch, text: string): string | undefined {
  const name = nameOf(search);
  const answer = JSON.parse(text) as Fields;
  const count = countIn(answer);
  if (count !== search.count) return `${name}: ${count} events, not ${search.count}`;
  const matched = (answer.part as { matched: number } | undefined)?.matched ?? count;
  if (search.matched !== undefined && matched !== search.matched) return `${name}: ${matched} matches, not ${search.matched}`;
  if (answer.coverage) return `${name}: some records could not be read`;
  if (text.includes(PASSWORD) || text.includes(SIGNATURE)) return `${name}: the answer shows an invented secret`;
  if (search.hides && !text.includes('"secretsNotShown"')) return `${name}: no secret was found, so finding them was not measured`;
  return undefined;
}

/** Runs one search with all the parts it asks for, times each, and says what is wrong with them. */
export async function runSearch(
  search: ExpectedSearch,
  ask: (tool: string, args: Fields) => Promise<string>,
): Promise<{ times: number[]; problems: string[] }> {
  const { parts = 1, count: size, matched = size } = search;
  const times: number[] = [];
  const problems: string[] = [];
  const ids = new Set<string>();
  let cursor: string | undefined;
  for (let n = 0; n < parts; n++) {
    const before = performance.now();
    const text = await ask(search.tool, { ...search.arguments, ...(cursor !== undefined && { cursor }) });
    times.push(performance.now() - before);
    const problem = problemWith({ ...search, count: parts === 1 ? size : Math.min(size, matched - n * size) }, text);
    if (problem) problems.push(`${problem}${n > 0 ? ` (part ${n + 1})` : ""}`);
    if (parts === 1) continue;
    const answer = JSON.parse(text) as Fields;
    for (const { original } of (answer.events ?? answer.findings ?? answer.records) as { original: { id: string } }[]) ids.add(original.id);
    cursor = (answer.part as { cursor?: string } | undefined)?.cursor;
    // Without a cursor, the next call would read the first part again.
    if ((cursor !== undefined) !== ((n + 1) * size < matched)) {
      problems.push(`${nameOf(search)}: part ${n + 1} ${cursor ? "has a cursor, but nothing follows" : "has no cursor, but more follows"}`);
      break;
    }
  }
  const read = Math.min(matched, parts * size);
  if (parts > 1 && ids.size !== read) problems.push(`${nameOf(search)}: ${ids.size} different events in ${parts} parts, not ${read}`);
  return { times, problems };
}

/** Runs the compiled server on the bundle, with the default settings of Node.js. */
export async function measure(folder: string, expected: Expected): Promise<Measured> {
  const peakFile = join(folder, "peak.txt");
  // Runs in the server process when it ends. It changes no setting.
  const writePeak =
    'import { writeFileSync } from "node:fs"; ' +
    'process.on("exit", () => writeFileSync(process.env.PEAK_FILE, String(process.resourceUsage().maxRSS * 1024)));';
  const start = performance.now();
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: ["--import", `data:text/javascript,${encodeURIComponent(writePeak)}`, fileURLToPath(new URL("../tools/src/index.js", import.meta.url))],
    env: { SEC_BACKEND: "local", SEC_BUNDLE: folder, PEAK_FILE: peakFile },
    stderr: "ignore",
    maxBufferSize: LARGEST_ANSWER,
  });
  const client = new Client({ name: "large-bundle", version: "1.0.0" });
  await client.connect(transport);
  const ask = async (name: string, args: Fields): Promise<string> => {
    const result = await client.callTool({ name, arguments: args }, undefined, { timeout: REQUEST_TIMEOUT_MS });
    const [{ text }] = result.content as { text: string }[];
    if (result.isError) throw new Error(`${name}: ${text}`);
    return text;
  };

  const problems: string[] = [];
  const searches: Measured["searches"] = [];
  let loadingMs: number;
  try {
    // The lookup of an unknown ID reads all five sources.
    await ask("inventory_search", { type: "user" });
    await ask("get_original", { id: "unknown" });
    loadingMs = performance.now() - start;
    for (const search of expected) {
      const result = await runSearch(search, ask);
      result.times.forEach((ms, n) => searches.push({ search, ms, part: n + 1 }));
      problems.push(...result.problems);
    }
  } finally {
    await client.close();
  }
  return { loadingMs, searches, peakBytes: Number(readFileSync(peakFile, "utf8")), problems };
}

/** The targets that were missed, and the problems with the answers. */
export function failuresOf({ loadingMs, searches, problems }: Measured): string[] {
  const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} seconds`;
  return [
    ...(loadingMs < LOADING_LIMIT_MS ? [] : [`Loading took ${seconds(loadingMs)}. The target is under ${seconds(LOADING_LIMIT_MS)}.`]),
    ...searches
      .filter(({ ms }) => ms >= SEARCH_LIMIT_MS)
      .map(({ search, ms, part }) => `${nameOf(search, part)} took ${seconds(ms)}. The target is under ${seconds(SEARCH_LIMIT_MS)}.`),
    ...problems,
  ];
}

const inGigabytes = (bytes: number) => `${(bytes / 1024 ** 3).toFixed(1)} GB`;
const inMegabytes = (bytes: number) => `${Math.round(bytes / 1e6)} MB`;

/** What was generated, and how. */
interface Generated {
  command: string;
  events: number;
  largest: { name: string; file: string; events: number };
}

/** A Markdown table for docs/ARCHITECTURE.md. */
function report(folder: string, { command, events, largest }: Generated, { loadingMs, searches, peakBytes }: Measured): string {
  const size = readdirSync(folder).filter((file) => /\.jsonl?$/.test(file)).reduce((sum, file) => sum + statSync(join(folder, file)).size, 0);
  const slowest = searches.reduce((a, b) => (b.ms > a.ms ? b : a));
  const rows = [
    ["Machine", `${cpus()[0].model}, ${inGigabytes(totalmem())} of memory, ${type()} ${release()}`],
    ["Node.js", process.version],
    ["Date", new Date().toISOString().slice(0, 10)],
    ["Command", `\`${command}\``],
    ["Bundle", `${events.toLocaleString("en-US")} events, ${inMegabytes(size)}`],
    [`${largest.name} file`, `${largest.events.toLocaleString("en-US")} events, ${inMegabytes(statSync(join(folder, largest.file)).size)}`],
    ["Loading", `${(loadingMs / 1000).toFixed(1)} seconds`],
    ["Slowest search", `${(slowest.ms / 1000).toFixed(2)} seconds, \`${slowest.search.tool}\` with \`${JSON.stringify(slowest.search.arguments)}\`, part ${slowest.part ?? 1}`],
    ["Slowest later part", `${(Math.max(0, ...searches.filter(({ part = 1 }) => part > 1).map(({ ms }) => ms)) / 1000).toFixed(2)} seconds`],
    ["Searches, each part counted", String(searches.length)],
    ["Peak memory of the server", inGigabytes(peakBytes)],
  ];
  return ["| What | Result |", "|---|---|", ...rows.map(([what, result]) => `| ${what} | ${result} |`)].join("\n");
}

async function main(): Promise<void> {
  const folder = mkdtempSync(join(tmpdir(), "large-bundle-"));
  try {
    console.log(`Generating the bundle in ${folder}`);
    const events = Object.values(FULL_PLAN).reduce((sum, count) => sum + count, 0);
    const isOcsf = process.argv.includes("--ocsf");
    const expected = isOcsf ? generateOcsfBundle(folder, events) : generateBundle(folder, FULL_PLAN);
    const generated: Generated = isOcsf
      ? { command: "npm run benchmark -- --ocsf", events, largest: { name: "OCSF", file: OCSF_FILE, events } }
      : { command: "npm run benchmark", events, largest: { name: "CloudTrail", file: "cloudtrail-mgmt.jsonl", events: FULL_PLAN.cloudTrail } };
    if (statSync(join(folder, generated.largest.file)).size <= LARGEST_TEXT) {
      throw new Error("The largest file is too small to prove that a file can be longer than the longest text.");
    }
    console.log("Measuring the server");
    const measured = await measure(folder, expected);
    console.log(`\n${report(folder, generated, measured)}\n`);
    const failures = failuresOf(measured);
    for (const failure of failures) console.error(failure);
    if (failures.length > 0) process.exitCode = 1;
  } finally {
    if (process.argv.includes("--keep")) console.log(`The bundle is still in ${folder}`);
    else rmSync(folder, { recursive: true, force: true });
  }
}

// Run only when invoked directly, as in score.ts.
function isMainModule(metaUrl: string): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return realpathSync(entry) === realpathSync(fileURLToPath(metaUrl));
  } catch {
    return false;
  }
}
if (isMainModule(import.meta.url)) await main();
