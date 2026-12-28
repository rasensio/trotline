/**
 * Compares the stored reference results with those of an earlier commit, without the intended
 * differences of this change (AC-16). Run from the repository root:
 *
 *   node .aidlc/state/20261227-evidence-honesty/compare-answers.mjs [commit]
 *
 * It takes nothing from the tool server, so a fault there cannot hide here. Exit code 1 means
 * that something else differs.
 */

import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BASE = process.argv[2] ?? "80a21ba";
const RESULTS = "evaluation/reference-results";

/** Returned field -> [what the answer held for a gap, every place in the record]. */
const FIELDS = {
  evidence_search: {
    eventTime: ["", "eventTime"], eventSource: ["", "eventSource"], eventName: ["", "eventName"], awsRegion: ["", "awsRegion"],
    sourceIPAddress: ["", "sourceIPAddress"], userAgent: ["", "userAgent"], eventCategory: ["Management", "eventCategory"],
    readOnly: [null, "readOnly"],
    principal: [
      "unknown", "userIdentity.arn", "userIdentity.userName", "userIdentity.sessionContext.sessionIssuer.arn",
      "userIdentity.sessionContext.sessionIssuer.userName", "userIdentity.principalId", "userIdentity.type",
    ],
    recipientAccountId: [null, "recipientAccountId"],
  },
  list_findings: {
    id: ["", "id", "Id"], type: ["", "type", "Type"], severity: [0, "severity", "Severity"], title: ["", "title", "Title"],
    description: ["", "description", "Description"], region: ["", "region", "Region"],
    resource: [null, "resource", "Resource.ResourceType"], createdAt: [null, "createdAt", "CreatedAt"],
  },
  dns_search: {
    queryTimestamp: ["", "query_timestamp"], queryName: ["", "query_name"], queryType: ["", "query_type"], rcode: ["", "rcode"],
    srcAddr: ["", "srcaddr"], region: ["", "region"],
  },
  network_search: {
    start: ["-", "start"], end: ["-", "end"], interfaceId: ["-", "interface-id"], srcAddr: ["-", "srcaddr"], dstAddr: ["-", "dstaddr"],
    srcPort: [null, "srcport"], dstPort: [null, "dstport"], protocol: ["-", "protocol"], packets: [null, "packets"],
    bytes: [null, "bytes"], action: ["-", "action"], logStatus: ["-", "log-status"],
  },
  s3_access_search: {
    time: ["-", "time"], bucket: ["", "bucket"], remoteIp: ["-", "remote_ip"], requester: ["-", "requester"],
    operation: ["-", "operation"], httpStatus: ["-", "http_status"], userAgent: ["-", "user_agent"],
  },
};
const WRITES_DASH = ["network_search", "s3_access_search"];
const WORDS = "not provided by source";

const kinds = new Map(["an `id` on each event", `\`${WORDS}\``, "the list `notProvided`", "new files for `get_original`"].map((k) => [k, new Set()]));
const [ID, GAP, LIST, NEW] = kinds.keys();
const problems = [];
let events = 0;
let gaps = 0;

const at = (raw, path) => path.split(".").reduce((value, name) => value?.[name], raw);

/** Undo the intended differences of one event, and check each one against its record. */
function undo(file, tool, event, before) {
  const problem = (text) => problems.push(`${file}: event ${event.original?.id}: ${text}`);
  events++;
  const { original, notProvided = [], ...rest } = event;
  if (!/^[0-9a-f]{32}$/.test(original?.id) || Object.keys(original).length !== 1) problem("no valid ID");
  kinds.get(ID).add(file);
  if ("notProvided" in event) kinds.get(LIST).add(file);
  const isMissing = (value) => value === undefined || value === null || value === "" || (WRITES_DASH.includes(tool) && value === "-");
  for (const [name, [standIn, ...places]] of Object.entries(FIELDS[tool])) {
    const missing = places.every((place) => isMissing(at(event.raw, place)));
    if (missing !== notProvided.includes(name)) problem(`${name} is ${missing ? "missing and not listed" : "listed and not missing"}`);
    if (!missing) continue;
    gaps++;
    kinds.get(GAP).add(file);
    if (rest[name] !== WORDS) problem(`${name} is missing and does not say so`);
    if (before?.[name] !== standIn) problem(`${name} was ${JSON.stringify(before?.[name])} before, and not ${JSON.stringify(standIn)}`);
    rest[name] = standIn;
  }
  for (const name of notProvided) if (!(name in FIELDS[tool])) problem(`${name} cannot have a gap`);
  return rest;
}

const filesIn = (folder) => readdirSync(folder, { recursive: true, encoding: "utf-8" }).filter((f) => f.endsWith(".json")).sort();
const folder = mkdtempSync(join(tmpdir(), "compare-answers-"));
try {
  const archive = execFileSync("git", ["archive", BASE, RESULTS], { maxBuffer: 2 ** 30 });
  execFileSync("tar", ["-x", "-C", folder], { input: archive });
  const old = join(folder, RESULTS);
  const oldFiles = filesIn(old);
  for (const file of oldFiles) {
    if (!existsSync(join(RESULTS, file))) {
      problems.push(`${file}: removed`);
      continue;
    }
    const tool = file.split("/")[1];
    const before = readFileSync(join(old, file), "utf-8");
    const answer = JSON.parse(readFileSync(join(RESULTS, file), "utf-8"));
    const list = ["events", "findings", "records"].find((name) => tool in FIELDS && name in answer);
    if (list) {
      const earlier = JSON.parse(before)[list];
      answer[list] = answer[list].map((event, i) => undo(file, tool, event, earlier[i]));
    }
    // As text, so that the order of events and of fields counts too. A group with a gap would differ here.
    if (`${JSON.stringify(answer, null, 2)}\n` !== before) problems.push(`${file}: differs in something else`);
  }
  for (const file of filesIn(RESULTS)) {
    if (oldFiles.includes(file)) continue;
    if (file.split("/")[1] === "get_original") kinds.get(NEW).add(file);
    else problems.push(`${file}: new`);
  }
  console.log(`Compared ${oldFiles.length} files with ${BASE}: ${events} events, ${gaps} missing values.`);
} finally {
  rmSync(folder, { recursive: true, force: true });
}

for (const [kind, files] of kinds) {
  console.log(`- ${kind}: ${files.size} files`);
  const tools = Map.groupBy(files, (file) => file.split("/")[1]);
  for (const [tool, found] of tools) console.log(`  - ${tool}: ${found.length}`);
}
if (problems.length) {
  console.log(`${problems.length} other differences:\n${problems.slice(0, 50).join("\n")}`);
  process.exitCode = 1;
} else console.log("No other difference.");
