#!/usr/bin/env node
// Generates the Okta System Log, the CloudTrail log and the manifest of evidence/wexcombe-incident/.
//
// Everything here is fictional: a made-up company (Wexcombe), made-up people and IDs, a placeholder
// account, and addresses and network numbers from the ranges reserved for documentation. The result
// is always the same, because the answer key fits only one result.
//
// Usage: node evaluation/generate-wexcombe-incident.mjs [--out DIR]
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { values: opt } = parseArgs({ options: { out: { type: "string", default: join(root, "evidence", "wexcombe-incident") } } });

// As in generate-larkfield-incident.mjs, whose test allows no import of a shared file.
let state = 20261216;
const rnd = () => {
  state = (state + 0x6d2b79f5) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (list) => list[int(0, list.length - 1)];
// Starts with a letter, so that no ID looks like an account number of 12 digits.
const hex = (n) => int(10, 15).toString(16) + Array.from({ length: n - 1 }, () => int(0, 15).toString(16)).join("");
const uuid = () => [8, 4, 4, 4, 12].map(hex).join("-");

const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN;
const DAYS = { mon: "2026-12-14", tue: "2026-12-15", wed: "2026-12-16", thu: "2026-12-17" };
/** A time without seconds gets some. Otherwise normal activity would start on whole minutes, and the attack would not. */
const at = (day, time) => (time.length === 5 ? Date.parse(`${DAYS[day]}T${time}:00Z`) + int(0, 59) * SEC : Date.parse(`${DAYS[day]}T${time}Z`));

// ---- Where people are ------------------------------------------------------
const place = (ip, city, asNumber, asOrg, domain) => ({ ip, city, asNumber, asOrg, domain });
const OFFICE = place("192.0.2.20", "Wexcombe", 64496, "Wexcombe Tools", "wexcombe.example");
const home = (ip, city) => place(ip, city, 64497, "Meadow Broadband", "meadow-broadband.example");
const HOTEL = place("192.0.2.214", "Seabrook", 64499, "Harbour Guest Networks", "harbour-guest.example");
const FIRST = place("203.0.113.77", "Veldhaven", 64502, "Veldhaven Telecom", "veldhaven-telecom.example");
// These two are only in the AWS log, which has no city and no network.
const SECOND = { ip: "198.51.100.23" };
const SERVERS = { ip: "192.0.2.150" };

// ---- Who works there -------------------------------------------------------
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)";
const chrome = (system, version) => `${system} Chrome/${version}.0 Safari/537.36`;
const firefox = (version) => `Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:${version}.0) Gecko/20100101 Firefox/${version}.0`;
// Look up a new name before you add it. These are the names of the Larkfield incident, which were looked
// up for it. The names with Wexcombe are the company's own.
const MAIL = "Wexcombe Mail", WIKI = "Wexcombe Wiki", FILES = "Fileharbor", DESK = "Deskbell Tickets", ROOMS = "Roomkeeper", PAYROLL = "Ledgerline Payroll", AWS = "Wexcombe AWS";

const appIds = Object.fromEntries([MAIL, WIKI, FILES, DESK, ROOMS, PAYROLL, AWS, "Okta Admin Console"].map((name) => [name, `app-wexcombe-${hex(8)}`]));
/** `number` is the employee number, which Okta sends to AWS as the name of the session. */
const person = (login, agent, apps, { athome, number } = {}) => ({
  id: `user-wexcombe-${hex(8)}`,
  login: `${login}@wexcombe.example`,
  name: login.split(".").map((part) => part[0].toUpperCase() + part.slice(1)).join(" "),
  agent, apps, athome, number,
});
const TOOLS = [MAIL, WIKI, DESK, FILES];
const imogen = person("imogen.tarrant", chrome(MAC, 143), TOOLS, { number: "wx20417" });
const callum = person("callum.reyes", chrome(WINDOWS, 142), TOOLS, { number: "wx20388" });
const petra = person("petra.lindholm", firefox(145), TOOLS, { number: "wx20395", athome: home("192.0.2.101", "Wexcombe") });
const dario = person("dario.fontana", chrome(MAC, 142), TOOLS, { number: "wx20402" });
const sofia = person("sofia.almeida", chrome(MAC, 143), TOOLS);
const agnes = person("agnes.muller", chrome(WINDOWS, 142), [MAIL, FILES, PAYROLL, WIKI]);
const bruno = person("bruno.keller", firefox(145), [MAIL, FILES, WIKI, ROOMS], { athome: home("192.0.2.102", "Millbrook") });
const chloe = person("chloe.martin", chrome(WINDOWS, 143), [MAIL, WIKI, ROOMS, FILES]);
const david = person("david.okoye", chrome(WINDOWS, 142), [MAIL, FILES, DESK, WIKI]);
const elif = person("elif.demir", chrome(MAC, 143), [MAIL, WIKI, ROOMS, FILES], { athome: home("192.0.2.103", "Ashford Hill") });
const farah = person("farah.nasser", firefox(144), [MAIL, FILES, PAYROLL, WIKI]);
const gareth = person("gareth.pryce", chrome(WINDOWS, 143), [MAIL, DESK, WIKI, ROOMS]);
const helen = person("helen.strand", chrome(WINDOWS, 142), [MAIL, FILES, WIKI, DESK], { athome: home("192.0.2.104", "Millbrook") });

// ---- Records of Okta -------------------------------------------------------
const MESSAGES = {
  "user.session.start": "User login to Okta",
  "user.session.end": "User logout from Okta",
  "user.session.access_admin_app": "User accessing Okta admin app",
  "user.authentication.sso": "User single sign on to app",
  "user.authentication.auth_via_mfa": "Authentication of user via MFA",
  "user.mfa.okta_verify.deny_push": "User rejected Okta push verify",
  "user.mfa.factor.activate": "Activate factor or authenticator enrollment method for user",
  "user.mfa.factor.reset_all": "Reset all factors or authenticator enrollments for user",
  "user.account.reset_password": "User reset password for Okta (by admin)",
  "user.account.update_password": "User update password for Okta",
  "group.user_membership.add": "Add user to group membership",
};
const userTarget = ({ id, login, name }) => ({ id, type: "User", alternateId: login, displayName: name, detailEntry: null });
const appTarget = (name) => ({ id: appIds[name], type: "AppInstance", alternateId: name, displayName: name, detailEntry: null });
const INVALID = { result: "FAILURE", reason: "INVALID_CREDENTIALS" };

const log = [];
/** One record. `session` has who acts, from where, in which browser, and the ID of the session. */
function write(ms, { who, where, agent, id }, eventType, { outcome = { result: "SUCCESS", reason: null }, target = null, credentialType = null } = {}) {
  const geographicalContext = { city: where.city, state: null, country: null, postalCode: null, geolocation: null };
  log.push({
    ms,
    record: {
      actor: { id: who.id, type: "User", alternateId: who.login, displayName: who.name, detailEntry: null },
      client: {
        userAgent: { rawUserAgent: agent, os: /Windows/.test(agent) ? "Windows" : "Mac OS X", browser: /Firefox/.test(agent) ? "FIREFOX" : "CHROME" },
        zone: null, device: "Computer", id: null, ipAddress: where.ip, geographicalContext,
      },
      authenticationContext: {
        authenticationProvider: null, credentialProvider: null, credentialType, issuer: null, interface: null,
        authenticationStep: 0, externalSessionId: id,
      },
      displayMessage: MESSAGES[eventType],
      eventType,
      outcome,
      published: new Date(ms).toISOString(),
      securityContext: { asNumber: where.asNumber, asOrg: where.asOrg, isp: where.asOrg, domain: where.domain, isProxy: false },
      severity: outcome.result === "FAILURE" ? "WARN" : "INFO",
      transaction: { type: "WEB", id: hex(24), detail: {} },
      uuid: uuid(),
      version: "0",
      target,
    },
  });
}

const sessionOf = (who, where, agent = who.agent) => ({ who, where, agent, id: `session-wexcombe-${hex(12)}` });
const password = (ms, session, outcome) => write(ms, session, "user.session.start", { outcome, credentialType: "PASSWORD" });
/** A passed factor check. Not every record names the factor. */
const factor = (ms, session, credentialType = null) => write(ms, session, "user.authentication.auth_via_mfa", { credentialType, target: [userTarget(session.who)] });
const rejectPush = (ms, session) => write(ms, session, "user.mfa.okta_verify.deny_push", { outcome: INVALID, target: [userTarget(session.who)] });
const addFactor = (ms, session) => write(ms, session, "user.mfa.factor.activate", { target: [userTarget(session.who)] });
const change = (ms, session, eventType, whom) => write(ms, session, eventType, { target: [userTarget(whom)] });
const open = (ms, session, app) =>
  write(ms, session, "user.authentication.sso", {
    target: [{ id: `account-wexcombe-${hex(8)}`, type: "AppUser", alternateId: session.who.login, displayName: session.who.name, detailEntry: null }, appTarget(app)],
  });
const openAdmin = (ms, session) => write(ms, session, "user.session.access_admin_app", { target: [appTarget("Okta Admin Console")] });

/** Signs in with a password and a factor. Some first mistype the password. */
function signIn(ms, session, { mistype = 0.15 } = {}) {
  let t = ms;
  if (rnd() < mistype) {
    password(t, session, INVALID);
    t += int(8, 40) * SEC;
  }
  password(t, session);
  factor(t + int(9, 45) * SEC, session, rnd() < 0.6 ? "OTP" : null);
}

/** Opens some applications between two times, the mail first, and mostly signs out at the end. */
function work(from, until, session, count = int(3, 7)) {
  const times = Array.from({ length: count }, () => int(from / SEC, until / SEC) * SEC).sort((a, b) => a - b);
  times.forEach((time, i) => open(time, session, i === 0 ? MAIL : pick(session.who.apps)));
  if (rnd() < 0.8) write(until + int(120, 1500) * SEC, session, "user.session.end");
}

/** A working day. Returns the sessions of the morning and of the afternoon, which can be the same. */
function workday(day, who, { start = at(day, "07:45") + int(0, 75) * MIN, where = who.athome && rnd() < 0.4 ? who.athome : OFFICE, mistype } = {}) {
  const morning = sessionOf(who, where);
  signIn(start, morning, { mistype });
  if (rnd() < 0.4) {
    work(start + 3 * MIN, at(day, "11:40"), morning, int(2, 4));
    const afternoon = sessionOf(who, where);
    signIn(at(day, "12:50") + int(0, 30) * MIN, afternoon, { mistype });
    work(at(day, "13:25"), at(day, "16:10"), afternoon, int(2, 3));
    return { start, morning, afternoon };
  }
  work(start + 3 * MIN, at(day, "16:10"), morning);
  return { start, morning, afternoon: morning };
}

// ---- Records of CloudTrail -------------------------------------------------
const ACCOUNT = "222233334444", REGION = "eu-west-1";
const DATABASE = "wexcombe-orders", DATABASE_GROUP = "sg-0wexcombe0000db01", WORKER_GROUP = "sg-0wexcombe0000wk01";
/** The first stands beside the database. */
const INSTANCES = ["i-0wexcombe0000db01", "i-0wexcombe0000wk01", "i-0wexcombe0000wk02"];
const RESTART = "Wexcombe-RestartWorkers";
const SHELL = "AWS-RunShellScript";

const trail = [];
const READ = /^(?:Get|List|Describe)/;
/** One record. `caller` has the identity, the address and the program of one session. */
function record(ms, { identity, where, agent, fromConsole }, event, { requestParameters = null, responseElements = null, error } = {}) {
  const [service, eventName] = event.split(":");
  trail.push({
    ms,
    record: {
      eventVersion: "1.11", userIdentity: identity, eventTime: new Date(ms).toISOString().replace(".000Z", "Z"), eventSource: `${service}.amazonaws.com`,
      eventName, awsRegion: REGION, sourceIPAddress: where.ip, userAgent: agent, ...error,
      requestParameters, responseElements, requestID: uuid(), eventID: uuid(), readOnly: READ.test(eventName), eventType: "AwsApiCall",
      managementEvent: true, recipientAccountId: ACCOUNT, eventCategory: "Management", ...(fromConsole && { sessionCredentialFromConsole: "true" }),
    },
  });
}

const ROLE_IDS = { "platform-engineer": "AROAEXAMPLE0WEXPLATF1", "deploy-pipeline": "AROAEXAMPLE0WEXDEPLY1", "nightly-backup": "AROAEXAMPLE0WEXBACKP1", "metrics-reader": "AROAEXAMPLE0WEXMETRC1" };
let keys = 0;
/** Looks random, so that the order of this script does not show in the log. No two numbers give the same text. */
const keyText = (number) => ((number * 7_368_787 + 1_299_709) % 36 ** 5).toString(36).toUpperCase().padStart(5, "0");
/** A session of a role, with an access key of its own. */
const roleSession = (role, name, created) => ({
  type: "AssumedRole", principalId: `${ROLE_IDS[role]}:${name}`, arn: `arn:aws:sts::${ACCOUNT}:assumed-role/${role}/${name}`, accountId: ACCOUNT,
  accessKeyId: `ASIAEXAMPLE0WEX${keyText(++keys)}`,
  sessionContext: {
    sessionIssuer: { type: "Role", principalId: ROLE_IDS[role], arn: `arn:aws:iam::${ACCOUNT}:role/${role}`, accountId: ACCOUNT, userName: role },
    attributes: { creationDate: new Date(created).toISOString().replace(".000Z", "Z"), mfaAuthenticated: "false" },
  },
});
/** Opens the AWS application in Okta. The session in AWS begins a few seconds later, in the same browser. */
function openAws(ms, session, seconds = int(2, 5)) {
  open(ms, session, AWS);
  return { identity: roleSession("platform-engineer", session.who.number, ms + seconds * SEC), where: session.where, agent: session.agent, fromConsole: true };
}
const rule = (groupId, port, ip) => ({
  groupId,
  ipPermissions: { items: [{ ipProtocol: "tcp", fromPort: port, toPort: port, groups: {}, ipRanges: { items: [{ cidrIp: `${ip}/32` }] }, ipv6Ranges: {}, prefixListIds: {} }] },
});
const addRule = (ms, caller, ...of) => record(ms, caller, "ec2:AuthorizeSecurityGroupIngress", { requestParameters: rule(...of), responseElements: { requestId: uuid(), _return: true } });
const removeRule = (ms, caller, ...of) => record(ms, caller, "ec2:RevokeSecurityGroupIngress", { requestParameters: rule(...of), responseElements: { requestId: uuid(), _return: true } });
/** AWS does not show the parameters of a command. */
const sendCommand = (ms, caller, instance, documentName) =>
  record(ms, caller, "ssm:SendCommand", {
    requestParameters: { documentName, instanceIds: [instance], parameters: "HIDDEN_DUE_TO_SECURITY_REASONS", interactive: false },
    responseElements: { command: { commandId: uuid(), documentName, instanceIds: [instance], status: "Pending", parameters: "HIDDEN_DUE_TO_SECURITY_REASONS" } },
  });
const snapshots = { requestParameters: { dBInstanceIdentifier: DATABASE } };
const denied = (caller, action, resource) => ({
  error: { errorCode: "AccessDenied", errorMessage: `User: ${caller.identity.arn} is not authorized to perform: ${action} on resource: ${resource}` },
});

/** What a platform engineer looks at on any day. */
const LOOKS = [
  "ec2:DescribeInstances", "ec2:DescribeInstances", "ec2:DescribeSecurityGroups", "ec2:DescribeVolumes", "rds:DescribeDBInstances", "rds:DescribeDBSnapshots",
  "monitoring:DescribeAlarms", "logs:DescribeLogGroups", "ssm:DescribeInstanceInformation", "cloudformation:DescribeStacks",
];
function look(from, until, caller, count) {
  for (const time of Array.from({ length: count }, () => int(from / SEC, until / SEC) * SEC).sort((a, b) => a - b)) {
    const event = pick(LOOKS);
    record(time, caller, event, event === "rds:DescribeDBSnapshots" ? snapshots : {});
  }
}

// ---- Four days of normal activity in Okta ----------------------------------
const STAFF = [agnes, bruno, chloe, david, elif, farah, gareth, helen];
for (const day of Object.keys(DAYS)) for (const who of STAFF) workday(day, who);
// Some also work in the evening, from home.
for (const [day, time, who] of [["mon", "19:25", elif], ["tue", "20:40", bruno], ["wed", "18:31", helen], ["wed", "19:12", elif]]) {
  const session = sessionOf(who, who.athome);
  signIn(at(day, time), session, { mistype: 0 });
  work(at(day, time) + 3 * MIN, at(day, time) + 50 * MIN, session, 3);
}
// A push that was rejected by mistake.
const mistaken = sessionOf(david, OFFICE);
password(at("thu", "13:02:10"), mistaken);
rejectPush(at("thu", "13:02:31"), mistaken);
factor(at("thu", "13:03:05"), mistaken, "OTP");

// The IT administrator.
const admin = Object.fromEntries(Object.keys(DAYS).map((day) => [day, workday(day, sofia, { start: at(day, "07:22") + int(0, 6) * MIN, where: OFFICE }).morning]));
for (const day of Object.keys(DAYS)) openAdmin(at(day, "07:34") + int(0, 60) * SEC, admin[day]);
write(at("mon", "10:05"), admin.mon, "group.user_membership.add", {
  target: [userTarget(farah), { id: `group-wexcombe-${hex(8)}`, type: "UserGroup", alternateId: "Payroll staff", displayName: "Payroll staff", detailEntry: null }],
});
// Two people get a new phone.
for (const [day, time, who] of [["mon", "11:20", gareth], ["tue", "09:50", chloe]]) {
  change(at(day, time), admin[day], "user.mfa.factor.reset_all", who);
  const session = sessionOf(who, OFFICE);
  password(at(day, time) + 5 * MIN, session);
  addFactor(at(day, time) + 7 * MIN, session);
}
// Two people forget their password.
for (const [day, time, who] of [["tue", "13:20", agnes], ["thu", "09:05", farah]]) {
  const session = sessionOf(who, OFFICE);
  const first = at(day, time);
  password(first, session, INVALID);
  password(first + int(15, 50) * SEC, session, INVALID);
  change(first + int(320, 540) * SEC, admin[day], "user.account.reset_password", who);
  const again = first + int(700, 900) * SEC;
  password(again, session);
  change(again + int(20, 70) * SEC, session, "user.account.update_password", who);
  factor(again + int(80, 120) * SEC, session, "OTP");
}

// ---- The platform engineers, in Okta and then in AWS -----------------------
/** The AWS session of each engineer in the morning of each day. */
const visits = {};
for (const day of Object.keys(DAYS)) {
  for (const [i, who] of [imogen, callum, petra, dario].entries()) {
    // Not two of them in the same minutes.
    // The logs show no wrong password of hers: how the attacker knew it stays open.
    const mistype = who === imogen ? 0 : undefined;
    const { start, morning, afternoon } = workday(day, who, { start: at(day, "07:50") + (i * 17 + int(0, 8)) * MIN, mistype });
    const opened = start + int(240, 420) * SEC;
    const caller = openAws(opened, morning);
    look(opened + int(30, 90) * SEC, opened + 150 * MIN, caller, int(7, 12));
    visits[`${who.number} ${day}`] = { caller, opened };
    if (rnd() < 0.6) {
      const later = at(day, "13:30") + (i * 17 + int(0, 8)) * MIN;
      look(later + int(30, 90) * SEC, later + 110 * MIN, openAws(later, afternoon), int(4, 8));
    }
  }
}
const during = (who, day, minutes) => [visits[`${who.number} ${day}`].opened + minutes * MIN + int(0, 59) * SEC, visits[`${who.number} ${day}`].caller];
addRule(...during(petra, "mon", 32), DATABASE_GROUP, 5432, OFFICE.ip);
sendCommand(...during(callum, "mon", 41), INSTANCES[1], RESTART);
addRule(...during(dario, "tue", 25), WORKER_GROUP, 8443, OFFICE.ip);
sendCommand(...during(petra, "tue", 52), INSTANCES[0], SHELL);
sendCommand(...during(imogen, "tue", 48), INSTANCES[2], SHELL);
removeRule(...during(dario, "wed", 37), WORKER_GROUP, 8443, OFFICE.ip);
sendCommand(...during(dario, "wed", 61), INSTANCES[2], RESTART);
addRule(...during(imogen, "wed", 44), WORKER_GROUP, 443, OFFICE.ip);
removeRule(...during(petra, "thu", 29), DATABASE_GROUP, 5432, OFFICE.ip);
sendCommand(...during(dario, "thu", 55), INSTANCES[1], SHELL);

// ---- The programs in AWS ---------------------------------------------------
const PROGRAM = "Boto3/1.40.0 os/linux lang/python";
const program = (role, ms) => ({ identity: roleSession(role, role, ms - int(2, 9) * SEC), where: SERVERS, agent: PROGRAM });
for (const day of Object.keys(DAYS)) {
  const midnight = Date.parse(`${DAYS[day]}T00:00:00Z`);
  for (let hour = 0; hour < 24; hour++) {
    const start = midnight + hour * HOUR + int(120, 200) * SEC;
    const reader = program("metrics-reader", start);
    record(start, reader, "monitoring:GetMetricData");
    record(start + int(2, 9) * SEC, reader, "rds:DescribeDBInstances");
    if (hour === 6) record(start + 12 * SEC, reader, "logs:DescribeLogGroups", denied(reader, "logs:DescribeLogGroups", `arn:aws:logs:${REGION}:${ACCOUNT}:log-group:*`));
  }
  const night = at(day, "02:10");
  const backup = program("nightly-backup", night);
  record(night, backup, "rds:DescribeDBInstances");
  record(night + 4 * SEC, backup, "rds:CreateDBSnapshot", { requestParameters: { dBInstanceIdentifier: DATABASE, dBSnapshotIdentifier: `${DATABASE}-${DAYS[day]}` } });
  record(night + 9 * SEC, backup, "ec2:DescribeVolumes");
  for (const i of [1, 2]) record(night + (11 + i * 3) * SEC, backup, "ec2:CreateSnapshot", { requestParameters: { volumeId: `vol-0wexcombe0000wk0${i}` } });
  record(night + 14 * MIN, backup, "rds:DescribeDBSnapshots", snapshots);
  for (const time of ["10:20", "12:15", "15:05"]) {
    const start = at(day, time) + int(0, 20) * MIN;
    const pipeline = program("deploy-pipeline", start);
    record(start, pipeline, "cloudformation:DescribeStacks");
    record(start + 6 * SEC, pipeline, "cloudformation:UpdateStack", { requestParameters: { stackName: "wexcombe-workers" } });
    for (const i of [1, 2, 3]) record(start + i * 40 * SEC, pipeline, "cloudformation:DescribeStacks");
    record(start + 150 * SEC, pipeline, "ec2:DescribeInstances");
  }
}

// ---- On call at a hotel, Tuesday evening -----------------------------------
const onCall = sessionOf(callum, HOTEL);
password(at("tue", "19:47:18"), onCall);
rejectPush(at("tue", "19:47:52"), onCall);
factor(at("tue", "19:49:07"), onCall, "OTP");
const fromHotel = openAws(at("tue", "19:51:26"), onCall);
record(at("tue", "19:52:40"), fromHotel, "monitoring:DescribeAlarms");
record(at("tue", "19:54:13"), fromHotel, "ec2:DescribeInstances");
addRule(at("tue", "19:58:31"), fromHotel, WORKER_GROUP, 8443, OFFICE.ip);
sendCommand(at("tue", "20:03:47"), fromHotel, INSTANCES[1], RESTART);
record(at("tue", "20:21:05"), fromHotel, "monitoring:DescribeAlarms");
removeRule(at("tue", "20:38:36"), fromHotel, WORKER_GROUP, 8443, OFFICE.ip);

// ---- The incident: Wednesday 2026-12-16 ------------------------------------
const asImogen = sessionOf(imogen, FIRST, chrome(WINDOWS, 141));
password(at("wed", "18:42:09"), asImogen);
for (const time of ["18:43:41", "18:44:27", "18:46:11", "18:49:35"]) rejectPush(at("wed", time), asImogen);
// A deliberate gap: the record does not name the factor.
factor(at("wed", "18:51:20"), asImogen);
addFactor(at("wed", "18:53:44"), asImogen);
const inAws = openAws(at("wed", "18:55:13"), asImogen, 3);
record(at("wed", "18:57:08"), inAws, "rds:DescribeDBInstances");
record(at("wed", "18:58:41"), inAws, "rds:DescribeDBSnapshots", snapshots);
record(at("wed", "19:01:26"), inAws, "ec2:DescribeSecurityGroups");
record(at("wed", "19:04:03"), inAws, "ec2:DescribeInstances");
// The same session, from another address.
const moved = { ...inAws, where: SECOND };
addRule(at("wed", "19:12:37"), moved, DATABASE_GROUP, 5432, SECOND.ip);
sendCommand(at("wed", "19:16:22"), moved, INSTANCES[0], SHELL);
sendCommand(at("wed", "19:21:49"), moved, INSTANCES[0], SHELL);
const TRAIL = `arn:aws:cloudtrail:${REGION}:${ACCOUNT}:trail/wexcombe-trail`;
record(at("wed", "19:27:15"), moved, "cloudtrail:StopLogging", { requestParameters: { name: TRAIL }, ...denied(moved, "cloudtrail:StopLogging", TRAIL) });

// ---- Files -----------------------------------------------------------------
const files = [
  { path: "okta-system-log.jsonl", source: "okta", scope: { type: "tenant", id: "wexcombe" }, entries: log },
  { path: "cloudtrail.jsonl", source: "cloudTrail", scope: { type: "account", id: ACCOUNT }, entries: trail },
];
mkdirSync(opt.out, { recursive: true });
for (const { path, entries } of files) {
  entries.sort((a, b) => a.ms - b.ms);
  writeFileSync(join(opt.out, path), entries.map((entry) => `${JSON.stringify(entry.record)}\n`).join(""));
}
const manifest = { version: 1, files: files.map(({ entries, ...file }) => file) };
writeFileSync(join(opt.out, "bundle-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Wrote ${files.map(({ path, entries }) => `${entries.length} records to ${path}`).join(" and ")} in ${opt.out}`);
