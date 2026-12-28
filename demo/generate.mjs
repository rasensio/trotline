#!/usr/bin/env node
// Generates the synthetic demo incident in evidence/demo-incident/.
//
// Everything here is fictional: a made-up company (Riverbend Supply), placeholder
// account and key IDs, and addresses from the ranges reserved for documentation.
// The same seed always produces the same files.
//
// Usage: node demo/generate.mjs [--out DIR] [--seed N]
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { values: opt } = parseArgs({
  options: {
    out: { type: "string", default: join(root, "evidence", "demo-incident") },
    seed: { type: "string", default: "7" },
  },
});

let state = Number(opt.seed) >>> 0;
const rnd = () => {
  state = (state + 0x6d2b79f5) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (list) => list[int(0, list.length - 1)];
const hex = (n) => Array.from({ length: n }, () => int(0, 15).toString(16)).join("");
const uuid = () => [8, 4, 4, 4, 12].map(hex).join("-");

const ACCOUNT = "444455556666";
const DAY1 = Date.parse("2026-11-16T00:00:00Z");
const MIN = 60_000;
const HOUR = 60 * MIN;
const END = DAY1 + 48 * HOUR;
const iso = (ms) => new Date(ms).toISOString().replace(/\.\d+Z$/, "Z");

const OFFICE = "192.0.2.10";
const HOTEL = "192.0.2.201";
const GUESS_IP = "198.51.100.77";
const SCRIPT_IP = "203.0.113.88";
const POOL_IP = "203.0.113.140";
const POOL = "pool.coinmine.example";
const NEW_KEY = "AKIAEXAMPLE0VENDOR01";
const EXPORTS = "riverbend-customer-exports";
const FINANCE = "riverbend-finance-archive";
const REPORTS = "riverbend-reports";
const BROWSER = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/142.0 Safari/537.36";
const CLI = "aws-cli/2.31.0 os/macos lang/python";
const SCRIPT = "Boto3/1.40.0 os/linux lang/python";

const userArn = (name) => `arn:aws:iam::${ACCOUNT}:user/${name}`;
const user = (name, key) => ({
  type: "IAMUser", arn: userArn(name), accountId: ACCOUNT, userName: name,
  ...(key ? { accessKeyId: key } : {}),
});
const role = (name) => ({
  type: "AssumedRole", arn: `arn:aws:sts::${ACCOUNT}:assumed-role/${name}/session`, accountId: ACCOUNT,
  sessionContext: { sessionIssuer: { type: "Role", arn: `arn:aws:iam::${ACCOUNT}:role/${name}`, userName: name } },
});

const mgmt = [], data = [], dns = [], flows = [], s3 = [];
const READ = /^(Get|List|Describe|Head)/;

function trail(ms, who, ip, agent, event, extra = {}) {
  const [service, eventName] = event.split(":");
  const { region = "us-east-1", dataEvent = false, ...rest } = extra;
  (dataEvent ? data : mgmt).push({
    eventVersion: "1.11", userIdentity: who, eventTime: iso(ms), eventSource: `${service}.amazonaws.com`,
    eventName, awsRegion: region, sourceIPAddress: ip, userAgent: agent, ...rest,
    eventID: uuid(), readOnly: READ.test(eventName), eventType: "AwsApiCall",
    managementEvent: !dataEvent, recipientAccountId: ACCOUNT, eventCategory: dataEvent ? "Data" : "Management",
  });
}
function signIn(ms, name, ip, ok, mfa) {
  trail(ms, user(name), ip, BROWSER, "signin:ConsoleLogin", {
    // As in real CloudTrail, a failed sign-in has an errorMessage but no errorCode.
    ...(ok ? {} : { errorMessage: "Failed authentication" }),
    responseElements: { ConsoleLogin: ok ? "Success" : "Failure" },
    additionalEventData: { MFAUsed: mfa ? "Yes" : "No", MobileVersion: "No" },
  });
}
const denied = (action, name) => ({
  errorCode: "AccessDenied",
  errorMessage: `User: ${userArn(name)} is not authorized to perform: ${action}`,
});
function object(ms, who, ip, agent, bucket, key, operation = "GetObject", bytes = int(20_000, 90_000)) {
  trail(ms, who, ip, agent, `s3:${operation}`, {
    dataEvent: true, requestParameters: { bucketName: bucket, key },
    additionalEventData: { bytesTransferredOut: operation === "GetObject" ? bytes : 0 },
  });
  const d = new Date(ms).toUTCString().split(" "); // Mon, 16 Nov 2026 00:00:00 GMT
  s3.push({
    ms,
    row: {
      bucket, time: `[${d[1]}/${d[2]}/${d[3]}:${d[4]} +0000]`, remote_ip: ip, requester: who.arn,
      request_id: hex(16).toUpperCase(), operation: operation === "GetObject" ? "REST.GET.OBJECT" : "REST.PUT.OBJECT",
      key, http_status: "200", error_code: "-", bytes_sent: operation === "GetObject" ? String(bytes) : "-", user_agent: agent,
    },
  });
}
function lookup(ms, instance, addr, name, region) {
  dns.push({
    version: "1.100000", account_id: ACCOUNT, region, vpc_id: region === "us-east-1" ? "vpc-0demo0000000001" : "vpc-0demo0000000002",
    query_timestamp: iso(ms), query_name: `${name}.`, query_type: "A", query_class: "IN", rcode: "NOERROR",
    answers: [], srcaddr: addr, srcport: String(int(32768, 60999)), transport: "UDP", srcids: { instance },
  });
}
function flow(ms, eni, src, dst, port, bytes, action = "ACCEPT") {
  flows.push({
    version: "2", "account-id": ACCOUNT, "interface-id": eni, srcaddr: src, dstaddr: dst,
    srcport: String(int(32768, 60999)), dstport: String(port), protocol: "6",
    packets: String(Math.max(1, Math.round(bytes / 800))), bytes: String(bytes),
    start: String(Math.floor(ms / 1000)), end: String(Math.floor(ms / 1000) + 60), action, "log-status": "OK",
  });
}

// ---- Two days of normal activity ------------------------------------------
const web = role("web-app"), backup = role("nightly-backup"), pipeline = role("release-pipeline");
for (let t = DAY1; t < END; t += 12 * MIN) {
  const at = t + int(0, 5 * MIN);
  object(at, web, "10.20.1.15", SCRIPT, REPORTS, `templates/page-${int(1, 30)}.json`);
  if (rnd() < 0.35) object(at + 2000, web, "10.20.1.15", SCRIPT, EXPORTS, `outbox/order-${int(1000, 9999)}.csv`, "PutObject");
  lookup(at, "i-0demo0000000web1", "10.20.1.15", pick(["s3.us-east-1.amazonaws.com", "api.payments.example", "time.aws.com"]), "us-east-1");
  flow(at, "eni-0demo0000000web1", "10.20.1.15", pick(["192.0.2.50", "192.0.2.51"]), 443, int(900, 40_000));
}
for (let t = DAY1 + 10 * MIN; t < END; t += 2 * HOUR) {
  trail(t, backup, "10.20.1.40", SCRIPT, "ec2:DescribeVolumes");
  trail(t + 4000, backup, "10.20.1.40", SCRIPT, "ec2:CreateSnapshot", { requestParameters: { volumeId: "vol-0demo0000000001" } });
}
for (const day of [0, 1]) {
  const morning = DAY1 + day * 24 * HOUR + 14 * HOUR; // 14:00 UTC, start of the working day
  for (const name of ["dana.reyes", "lee.morgan"]) {
    const at = morning + int(0, 40 * MIN);
    signIn(at, name, OFFICE, true, true);
    for (let i = 1; i <= 14; i++) {
      trail(at + i * int(9, 30) * MIN, user(name), OFFICE, BROWSER,
        name === "dana.reyes" ? pick(["iam:ListUsers", "iam:GetUser", "iam:ListMFADevices"])
          : pick(["lambda:ListFunctions", "logs:DescribeLogGroups", "ec2:DescribeInstances"]));
    }
  }
  for (let i = 0; i < 4; i++) {
    const at = morning + (i * 100 + int(5, 60)) * MIN;
    trail(at, pipeline, "10.20.1.30", SCRIPT, "sts:GetCallerIdentity");
    trail(at + 5000, pipeline, "10.20.1.30", SCRIPT, "lambda:UpdateFunctionCode", { requestParameters: { functionName: "orders-api" } });
    trail(at + 9000, pipeline, "10.20.1.30", SCRIPT, "lambda:PublishVersion", { requestParameters: { functionName: "orders-api" } });
  }
}

// The decoy: Sam works from the office on day 1 and from a hotel on day 2.
const sam = user("sam.okafor");
signIn(DAY1 + 15 * HOUR, "sam.okafor", OFFICE, true, true);
for (let i = 0; i < 12; i++) object(DAY1 + 15 * HOUR + (i * 11 + 4) * MIN, sam, OFFICE, BROWSER, REPORTS, `weekly/sales-${40 + i}.csv`);
const hotel = DAY1 + 24 * HOUR + 20 * HOUR + 50 * MIN;
signIn(hotel, "sam.okafor", HOTEL, false, false);
signIn(hotel + 25_000, "sam.okafor", HOTEL, false, false);
signIn(hotel + 70_000, "sam.okafor", HOTEL, true, true);
for (let i = 0; i < 9; i++) object(hotel + (i * 6 + 3) * MIN, sam, HOTEL, BROWSER, REPORTS, `weekly/sales-${44 + i}.csv`);

// ---- The incident: evening of day 2 ----------------------------------------
const T0 = DAY1 + 24 * HOUR + 21 * HOUR + 12 * MIN; // 2026-11-17T21:12:00Z
const V = "vendor.support";
for (let i = 0; i < 14; i++) signIn(T0 + i * 21_000, V, GUESS_IP, false, false);
signIn(T0 + 6 * MIN, V, GUESS_IP, true, false);

let t = T0 + 7 * MIN;
const step = (event, extra) => trail((t += int(8, 25) * 1000), user(V), GUESS_IP, BROWSER, event, extra);
step("iam:ListUsers");
step("iam:ListRoles");
step("iam:ListAttachedUserPolicies", { requestParameters: { userName: V } });
step("s3:ListBuckets");
step("ec2:DescribeInstances");
step("ec2:DescribeInstances", { region: "us-west-2" });
step("s3:GetBucketPolicy", { requestParameters: { bucketName: EXPORTS } });
step("s3:GetBucketPolicy", { requestParameters: { bucketName: FINANCE } });
step("organizations:ListAccounts", denied("organizations:ListAccounts", V));
step("iam:CreateUser", { requestParameters: { userName: "svc-monitoring" }, ...denied("iam:CreateUser", V) });
step("cloudtrail:StopLogging", { requestParameters: { name: "riverbend-trail" }, ...denied("cloudtrail:StopLogging", V) });
step("iam:CreateAccessKey", { requestParameters: { userName: V }, responseElements: { accessKey: { userName: V, accessKeyId: NEW_KEY, status: "Active" } } });
const keyCreated = t;

t = T0 + 16 * MIN;
const scripted = user(V, NEW_KEY);
trail(t, scripted, SCRIPT_IP, SCRIPT, "sts:GetCallerIdentity");
for (let i = 1; i <= 40; i++) object((t += int(1, 3) * 1000), scripted, SCRIPT_IP, SCRIPT, EXPORTS, `customers/2026/part-${String(i).padStart(3, "0")}.csv`, "GetObject", int(4_000_000, 9_000_000));

t = T0 + 21 * MIN;
const west = (event, extra = {}) => trail((t += int(4, 12) * 1000), scripted, SCRIPT_IP, SCRIPT, event, { region: "us-west-2", ...extra });
west("ec2:DescribeInstanceTypeOfferings");
west("ec2:CreateSecurityGroup", { requestParameters: { groupName: "default-web-2" } });
west("ec2:AuthorizeSecurityGroupIngress", { requestParameters: { groupId: "sg-0demo000000000099", ipPermissions: { items: [{ fromPort: 22, toPort: 22, cidrIp: "0.0.0.0/0" }] } } });
const miners = [["i-0demo00000000001", "10.40.2.21"], ["i-0demo00000000002", "10.40.2.22"], ["i-0demo00000000003", "10.40.9.23"]];
const started = [];
for (const [id, addr] of miners) {
  west("ec2:RunInstances", {
    requestParameters: { instanceType: "g5.12xlarge", minCount: 1, maxCount: 1 },
    responseElements: { instancesSet: { items: [{ instanceId: id, privateIpAddress: addr }] } },
  });
  started.push(t);
}
const launched = t;
for (let i = 0; i < 2; i++) west("ec2:RunInstances", { region: "eu-west-1", requestParameters: { instanceType: "g5.12xlarge", minCount: 1, maxCount: 4 }, errorCode: "Client.VcpuLimitExceeded", errorMessage: "You have requested more vCPU capacity than your current limit allows." });

for (let m = 4; launched + m * MIN < END; m += 6) {
  miners.forEach(([id, addr], i) => {
    const at = launched + m * MIN + i * 7000;
    lookup(at, id, addr, POOL, "us-west-2");
    // The third instance is in a subnet without flow logs: a deliberate gap.
    if (i < 2) flow(at + 1000, `eni-0demo0000000000${i + 1}`, addr, POOL_IP, 3333, int(40_000, 160_000));
  });
}

// ---- Findings and account state --------------------------------------------
const finding = (ms, type, severity, title, description, region, resource) => ({
  Id: hex(32), AccountId: ACCOUNT, Region: region, Type: type, Severity: severity, Title: title,
  Description: description, CreatedAt: iso(ms), Resource: resource,
});
const findings = [
  finding(launched + 14 * MIN, "CryptoCurrency:EC2/BitcoinTool.B!DNS", 8, "A cryptocurrency domain was queried by an EC2 instance.", `EC2 instance ${miners[0][0]} is querying ${POOL}, a domain associated with cryptocurrency activity.`, "us-west-2", { ResourceType: "Instance", InstanceDetails: { InstanceId: miners[0][0], InstanceType: "g5.12xlarge" } }),
  finding(T0 + 20 * MIN, "UnauthorizedAccess:IAMUser/ConsoleLoginSuccess.B", 5, "Unusual console sign-in.", `A console sign-in for ${V} came from an unusual location, ${GUESS_IP}.`, "us-east-1", { ResourceType: "AccessKey", AccessKeyDetails: { UserName: V } }),
  finding(hotel + 15 * MIN, "InitialAccess:IAMUser/AnomalousBehavior", 2, "Sign-in from a new address.", `A console sign-in for sam.okafor came from an address not seen before, ${HOTEL}.`, "us-east-1", { ResourceType: "AccessKey", AccessKeyDetails: { UserName: "sam.okafor" } }),
];
const person = (id, type, created, mfa, lastSignIn) => ({ id, type, created, mfa_enabled: mfa, password_last_used_before_export_window: lastSignIn });
const accountState = {
  "iam-users": [
    person("dana.reyes", "employee, IT administrator", "2023-02-06T15:00:00Z", true, "2026-11-13T14:09:00Z"),
    person("lee.morgan", "employee, developer", "2024-05-20T15:00:00Z", true, "2026-11-13T14:21:00Z"),
    person("sam.okafor", "employee, sales analyst", "2024-09-03T15:00:00Z", true, "2026-11-13T15:02:00Z"),
    person(V, "contractor, engagement ended 2026-03-31", "2025-10-01T15:00:00Z", false, "2026-03-27T18:40:00Z"),
  ],
  "iam-access-keys": [{ id: V, accessKeyId: NEW_KEY, status: "Active", created: iso(keyCreated) }],
  "iam-roles": ["web-app", "nightly-backup", "release-pipeline"].map((id) => ({ id, created: "2024-01-15T12:00:00Z" })),
  "ec2-instances": [
    { id: "i-0demo0000000web1", region: "us-east-1", type: "t3.large", state: "running", privateIp: "10.20.1.15", launched: "2026-08-04T12:00:00Z" },
    ...miners.map(([id, privateIp], i) => ({ id, region: "us-west-2", type: "g5.12xlarge", state: "running", privateIp, launched: iso(started[i]), subnetFlowLogs: i < 2 })),
  ],
  "s3-buckets": [
    { id: EXPORTS, region: "us-east-1", classification: "confidential", objectLogging: true },
    { id: FINANCE, region: "us-east-1", classification: "confidential", objectLogging: false },
    { id: REPORTS, region: "us-east-1", classification: "internal", objectLogging: true },
  ],
};

const byTime = (field) => (a, b) => (a[field] < b[field] ? -1 : a[field] > b[field] ? 1 : 0);
const lines = (rows) => rows.map((r) => JSON.stringify(r)).join("\n") + "\n";
const files = {
  "cloudtrail-mgmt.jsonl": lines(mgmt.filter((e) => e.eventTime < iso(END)).sort(byTime("eventTime"))),
  "cloudtrail-data.jsonl": lines(data.sort(byTime("eventTime"))),
  "dns-queries.jsonl": lines(dns.sort(byTime("query_timestamp"))),
  "flow-logs.jsonl": lines(flows.sort(byTime("start"))),
  "s3-access.jsonl": lines(s3.sort((a, b) => a.ms - b.ms).map((r) => r.row)),
  "findings.json": JSON.stringify(findings, null, 2) + "\n",
  "account-state.json": JSON.stringify(accountState, null, 2) + "\n",
};
mkdirSync(opt.out, { recursive: true });
for (const [name, text] of Object.entries(files)) writeFileSync(join(opt.out, name), text);
console.log(`Wrote ${mgmt.length + data.length} CloudTrail events, ${dns.length} DNS queries, ${flows.length} flows and ${s3.length} S3 requests to ${opt.out}`);
