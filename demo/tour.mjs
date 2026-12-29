#!/usr/bin/env node
// A guided tour of the demo incident. No AI, no API key, no network.
//
// It starts the real tool server and asks it, over MCP, the questions an analyst would
// ask in each phase. The questions and the explanations are scripted; the numbers,
// names and times come from the tool results.
//
// Usage: node demo/tour.mjs [--bundle DIR] [--no-pause]
import { dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { values: opt } = parseArgs({
  options: {
    bundle: { type: "string", default: join(root, "evidence", "demo-incident") },
    "no-pause": { type: "boolean", default: false },
  },
});
const interactive = Boolean(process.stdin.isTTY && process.stdout.isTTY) && !opt["no-pause"];
const color = Boolean(process.stdout.isTTY) && !process.env.NO_COLOR;
const paint = (code) => (s) => (color ? `\x1b[${code}m${s}\x1b[0m` : String(s));
const bold = paint("1"), dim = paint("2"), red = paint("31"), green = paint("32"), yellow = paint("33"), cyan = paint("36");
const say = (s = "") => console.log(s);

const client = new Client({ name: "trotline-tour", version: "0.1.0" });
await client.connect(new StdioClientTransport({
  command: process.execPath,
  args: [join(root, "dist", "tools", "src", "index.js")],
  env: { SEC_BACKEND: "local", SEC_BUNDLE: resolve(opt.bundle) },
  stderr: "ignore",
}));

async function ask(name, args = {}) {
  const shown = Object.entries(args).filter(([k]) => k !== "limit").map(([k, v]) => `${k}=${v}`).join(" ");
  say(dim(`  > ${name} ${shown}`));
  const result = await client.callTool({ name, arguments: args });
  const text = result.content[0].text;
  if (result.isError) throw new Error(`${name}: ${text}`);
  return JSON.parse(text);
}
/** The record behind an event. Events are compact, and name in `notShown` what only the record holds. */
async function recordOf(event) {
  const result = await client.callTool({ name: "get_original", arguments: { id: event.original.id } });
  const text = result.content[0].text;
  if (result.isError) throw new Error(`get_original: ${text}`);
  return JSON.parse(JSON.parse(text).original);
}
async function phase(n, title) {
  if (n > 1 && interactive) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    await rl.question(dim("\n  Press Enter for the next phase "));
    rl.close();
  }
  say(`\n${bold(cyan(`=== PHASE ${n}: ${title} ===`))}`);
}
function must(value, what) {
  if (value === undefined || value === null) throw new Error(`This tour expects the demo incident, but found no ${what}.`);
  return value;
}
const table = (rows) => {
  const width = rows[0].map((_, c) => Math.max(...rows.map((r) => String(r[c]).length)));
  rows.forEach((r, i) => {
    const line = "    " + r.map((v, c) => String(v).padEnd(width[c])).join("  ").trimEnd();
    say(i === 0 ? dim(line) : line);
  });
};
const clock = (t) => `${t.slice(11, 19)} UTC`;
const ALL = 1000;
// Reads of stored files are counted on their own below, so they must not be in these lists too.
const CALLS = ["sign-in", "api-activity", "user-change", "role-change"];

say(bold("\nTrotline demo: the alert at Riverbend Supply"));
say("Riverbend Supply is a fictional company. This tour is scripted and uses no AI:");
say("it shows the tools and the six-phase method the AI agent follows.");

await phase(1, "CASE INTAKE");
const { findings } = await ask("list_findings");
table([["severity", "region", "finding"], ...findings.map((f) => [`${f.severity} (${f.vendorScore})`, f.region, f.title])]);
const alert = must(findings[0], "findings");
const instance = must((await recordOf(alert)).Resource?.InstanceDetails?.InstanceId, "instance in the top alert");
say(`\n  The case: ${bold(instance)} in ${alert.scope.type} ${alert.scope.id} looked up a cryptocurrency domain.`);
say("  Question: did someone in the company start this, or is it an intruder?");

await phase(2, "ENVIRONMENT BASELINE");
const users = (await ask("inventory_search", { type: "user" })).records;
table([["user", "who", "MFA"], ...users.map((u) => [u.id, u.attributes.type, u.attributes.mfa_enabled ? "yes" : "NO"])]);
const servers = (await ask("inventory_search", { type: "host" })).records;
table([["instance", "region", "type", "started"], ...servers.map((s) => [s.id, s.region, s.attributes.type, s.attributes.launched])]);
say(`\n  Normal is one small server in us-east-1. ${yellow(`${servers.filter((s) => s.region !== "us-east-1").length} large GPU servers in another region are not.`)}`);

await phase(3, "INDICATOR ANALYSIS");
const launches = (await ask("evidence_search", { operation: "RunInstances", classes: CALLS, limit: ALL })).events;
const started = await Promise.all(launches.map(async (e) => JSON.stringify((await recordOf(e)).responseElements ?? {}).includes(instance)));
const launch = must(launches.find((_, i) => started[i]), "launch event");
const suspect = launch.actor.split("/").pop();
say(`  ${bold(suspect)} started it, using key ${launch.accessKeyId} from ${launch.sourceIP}.\n`);

const signIns = (await ask("evidence_search", { operation: "ConsoleLogin", classes: CALLS, limit: ALL })).events;
const usedMfa = new Map(await Promise.all(signIns.map(async (e) => [e, (await recordOf(e)).additionalEventData.MFAUsed === "Yes"])));
const summary = (name) => {
  const mine = signIns.filter((e) => e.actor.endsWith(`/${name}`));
  const failed = mine.filter((e) => e.signInResult === "failed");
  const ok = mine.filter((e) => e.signInResult === "succeeded");
  return { mine, failed, ok, last: ok.at(-1), mfa: ok.length > 0 && ok.every((e) => usedMfa.get(e)) };
};
const names = [...new Set(signIns.map((e) => e.actor.split("/").pop()))];
table([["user", "failed", "succeeded", "MFA", "addresses"], ...names.map((n) => {
  const s = summary(n);
  return [n, s.failed.length, s.ok.length, s.mfa ? "yes" : "NO", [...new Set(s.mine.map((e) => e.sourceIP))].join(", ")];
})]);
const bad = summary(suspect);
const entry = must(bad.last, "successful sign-in for the suspect");
say(`\n  ${red("Unauthorized:")} ${suspect}. ${bad.failed.length} failed passwords, then a success at ${clock(entry.eventTime)} without MFA.`);
const decoy = names.find((n) => n !== suspect && summary(n).failed.length > 0);
if (decoy) {
  const d = summary(decoy);
  say(`  ${green("Benign:")} ${decoy}. ${d.failed.length} failed passwords from a new address look similar, but the`);
  say("  sign-in used MFA and the activity after it was the person's usual reports.");
}

await phase(4, "SCOPE DETERMINATION");
const activity = (await ask("evidence_search", { actor: `user/${suspect}`, classes: CALLS, limit: ALL })).events;
const after = activity.filter((e) => e.eventTime >= entry.eventTime);
const denied = after.filter((e) => e.errorCode);
say(`  ${after.length} actions after the break-in, ${denied.length} of them refused:`);
table([["time", "refused action", "region", "reason"], ...denied.map((e) => [clock(e.eventTime), e.operation, e.region, e.errorCode])]);
const keyEvent = after.find((e) => e.operation === "CreateAccessKey" && !e.errorCode);
if (keyEvent) say(`  A new access key, ${bold((await recordOf(keyEvent)).responseElements.accessKey.accessKeyId)}, was created at ${clock(keyEvent.eventTime)}: a second way in.\n`);

const reads = (await ask("data_access_search", { sourceIP: launch.sourceIP, limit: ALL })).records;
const megabytes = Math.round(reads.reduce((n, r) => n + (r.bytesSent ?? 0), 0) / 1e6);
const bucket = must(reads[0], "S3 reads by the intruder").bucket;
say(`  ${red(`${reads.length} files, ${megabytes} MB`)}, read from ${bold(bucket)}.\n`);

const pool = must(/querying (\S+?),/.exec(alert.description)?.[1], "domain in the alert");
const lookups = (await ask("dns_search", { contains: pool, limit: ALL })).records;
const miners = [...new Set(lookups.map((r) => r.srcInstance))];
const seenInFlows = [];
for (const id of miners) {
  const address = lookups.find((r) => r.srcInstance === id).srcAddr;
  const { count } = await ask("network_search", { sourceIP: address, limit: ALL });
  if (count > 0) seenInFlows.push(id);
}
say(`  ${miners.length} servers looked up ${pool}. Network logs cover ${seenInFlows.length} of them.\n`);

const buckets = (await ask("inventory_search", { type: "data-store" })).records;
const policyReads = await Promise.all(after.filter((e) => e.operation === "GetBucketPolicy").map(recordOf));
const touched = new Set(policyReads.map((record) => record.requestParameters.bucketName));
const gaps = [
  ...buckets.filter((b) => touched.has(b.id) && b.attributes.objectLogging === false)
    .map((b) => `${b.id}: the intruder inspected it, but file access is not logged. Reads cannot be ruled out.`),
  ...miners.filter((id) => !seenInFlows.includes(id)).map((id) => `${id}: no flow logs, so its connections are unknown.`),
];
say(bold(yellow("  What the logs cannot show")));
gaps.forEach((g) => say(`    ! ${g}`));

await phase(5, "TRIAGE ASSESSMENT");
const mapped = [];
for (const event of ["signin:ConsoleLogin", "iam:CreateAccessKey", "s3:GetObject", "ec2:RunInstances"]) {
  const { techniques } = await ask("catalog_lookup", { event });
  mapped.push([event, techniques.length ? techniques.map((t) => t.id).join(", ") : "no mapping in the catalog"]);
}
table([["event", "candidate techniques"], ...mapped]);
say("  The catalog lists candidates. Choosing the ones the evidence supports is the");
say("  agent's job, and the analyst's to check.");
say(`\n  Severity:   ${red(bold("CRITICAL"))} (customer data read, access still active)`);
say("  Confidence: HIGH for the intrusion. UNKNOWN for the gaps above.");
say("  Cause:      guessed password on an old contractor account that had no MFA.");

await phase(6, "DOCUMENTATION & HANDOFF");
say(bold("  DRAFT FINDING (scripted demo, not reviewed by a person)"));
say(`
  At ${clock(entry.eventTime)} someone signed in as ${suspect} after ${bad.failed.length} failed
  passwords. They created a new access key, read ${reads.length} files (${megabytes} MB) from
  ${bucket}, and started ${miners.length} GPU servers that contacted
  a mining pool.

  Do now      Disable ${suspect} and its access key. Isolate, then stop, the ${miners.length} servers.
  This week   Require MFA. Turn on the missing file-access and network logs.
  Later       Remove accounts when contracts end. Alert on unused accounts.

  Trotline only reads evidence. A person decides and acts.
`);
say(dim("  Next: let the AI agent investigate the same evidence. See demo/README.md."));
await client.close();
