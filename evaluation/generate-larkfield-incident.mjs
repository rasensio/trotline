#!/usr/bin/env node
// Generates the Okta System Log and the manifest of evidence/larkfield-incident/.
//
// Everything here is fictional: a made-up company (Larkfield), made-up people and IDs, and
// addresses and network numbers from the ranges reserved for documentation. The result is always
// the same, because the answer key fits only one result.
//
// Usage: node evaluation/generate-larkfield-incident.mjs [--out DIR]
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { values: opt } = parseArgs({ options: { out: { type: "string", default: join(root, "evidence", "larkfield-incident") } } });

// As in demo/generate.mjs.
let state = 20261209;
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
const DAYS = { mon: "2026-12-07", tue: "2026-12-08", wed: "2026-12-09", thu: "2026-12-10" };
/** A time without seconds gets some. Otherwise normal activity would start on whole minutes, and the attack would not. */
const at = (day, time) => (time.length === 5 ? Date.parse(`${DAYS[day]}T${time}:00Z`) + int(0, 59) * SEC : Date.parse(`${DAYS[day]}T${time}Z`));

// ---- Where people are ------------------------------------------------------
const place = (ip, city, asNumber, asOrg, domain) => ({ ip, city, asNumber, asOrg, domain });
const OFFICE = place("192.0.2.20", "Larkfield", 64496, "Larkfield Trading", "larkfield.example");
const home = (ip, city) => place(ip, city, 64497, "Meadow Broadband", "meadow-broadband.example");
const HOTEL = place("192.0.2.214", "Seabrook", 64499, "Harbour Guest Networks", "harbour-guest.example");
const GUESSES = place("198.51.100.140", "Osterby", 64501, "Osterby Hosting", "osterby-hosting.example");
const TAKEOVER = place("203.0.113.58", "Veldhaven", 64502, "Veldhaven Telecom", "veldhaven-telecom.example");

// ---- Who works there -------------------------------------------------------
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)";
const chrome = (system, version) => `${system} Chrome/${version}.0 Safari/537.36`;
const firefox = (version) => `Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:${version}.0) Gecko/20100101 Firefox/${version}.0`;
// Look up a new name before you add it. Web searches on 2027-01-01 found no product in use with one of these
// names, and an empty project named Fileharbor. The names with Larkfield are the company's own.
const MAIL = "Larkfield Mail", WIKI = "Larkfield Wiki", FILES = "Fileharbor", CRM = "Larkfield CRM", DESK = "Deskbell Tickets", ROOMS = "Roomkeeper", PAYROLL = "Ledgerline Payroll";

const appIds = Object.fromEntries([MAIL, WIKI, FILES, CRM, DESK, ROOMS, PAYROLL, "Okta Admin Console"].map((name) => [name, `app-larkfield-${hex(8)}`]));
const person = (login, agent, apps, athome) => ({
  id: `user-larkfield-${hex(8)}`,
  login: `${login}@larkfield.example`,
  name: login.split(".").map((part) => part[0].toUpperCase() + part.slice(1)).join(" "),
  agent, apps, athome,
});
const ines = person("ines.cabral", chrome(MAC, 143), [MAIL, WIKI, DESK, FILES]);
const priya = person("priya.nair", chrome(WINDOWS, 142), [MAIL, WIKI, DESK]);
const marcus = person("marcus.oyelaran", chrome(WINDOWS, 142), [MAIL, FILES, PAYROLL, WIKI]);
const tomas = person("tomas.lindqvist", firefox(145), [MAIL, CRM, FILES, ROOMS]);
const hanna = person("hanna.brandt", chrome(WINDOWS, 143), [MAIL, CRM, WIKI, ROOMS], home("192.0.2.101", "Larkfield"));
const jonas = person("jonas.weber", chrome(WINDOWS, 142), [MAIL, FILES, WIKI, ROOMS]);
const leila = person("leila.haddad", chrome(MAC, 142), [MAIL, CRM, FILES, WIKI], home("192.0.2.102", "Millbrook"));
const oscar = person("oscar.nilsson", firefox(145), [MAIL, FILES, WIKI, DESK], home("192.0.2.103", "Larkfield"));
const ruth = person("ruth.adeyemi", chrome(WINDOWS, 142), [MAIL, FILES, PAYROLL, WIKI]);
const kenji = person("kenji.mori", chrome(MAC, 143), [MAIL, WIKI, FILES, DESK], home("192.0.2.104", "Millbrook"));
const clara = person("clara.novak", firefox(144), [MAIL, CRM, ROOMS, WIKI], home("2001:db8:40::15", "Ashford Hill"));
const samir = person("samir.patel", chrome(WINDOWS, 143), [MAIL, DESK, WIKI, FILES]);
const emil = person("emil.sorensen", chrome(WINDOWS, 143), [MAIL, CRM, WIKI, ROOMS]);

// ---- Records ---------------------------------------------------------------
const MESSAGES = {
  "user.session.start": "User login to Okta",
  "user.session.end": "User logout from Okta",
  "user.session.clear": "Clear user session",
  "user.session.access_admin_app": "User accessing Okta admin app",
  "user.authentication.sso": "User single sign on to app",
  "user.authentication.auth_via_mfa": "Authentication of user via MFA",
  "user.mfa.okta_verify.deny_push": "User rejected Okta push verify",
  "user.mfa.factor.activate": "Activate factor or authenticator enrollment method for user",
  "user.mfa.factor.reset_all": "Reset all factors or authenticator enrollments for user",
  "user.account.reset_password": "User reset password for Okta (by admin)",
  "user.account.update_password": "User update password for Okta",
  "user.account.privilege.grant": "Grant user privilege",
  "user.lifecycle.create": "Create Okta user",
  "user.lifecycle.activate": "Activate Okta user",
  "group.user_membership.add": "Add user to group membership",
  "policy.evaluate_sign_on": "Evaluation of sign-on policy",
  "system.push.send_factor_verify_push": "Send push notification to verify factor",
};
const userTarget = ({ id, login, name }) => ({ id, type: "User", alternateId: login, displayName: name, detailEntry: null });
const appTarget = (name) => ({ id: appIds[name], type: "AppInstance", alternateId: name, displayName: name, detailEntry: null });
const INVALID = { result: "FAILURE", reason: "INVALID_CREDENTIALS" };

const log = [];
/** One record. `session` has who acts, from where, in which browser, and the ID of the session. */
function write(ms, { who, where, agent, id }, eventType, { outcome = { result: "SUCCESS", reason: null }, target = null, credentialType = null, debugData } = {}) {
  const geographicalContext = { city: where.city, state: null, country: null, postalCode: null, geolocation: null };
  log.push({
    ms,
    record: {
      actor: { id: who.id, type: "User", alternateId: who.login, displayName: who.name, detailEntry: null },
      client: {
        userAgent: {
          rawUserAgent: agent,
          os: /Windows/.test(agent) ? "Windows" : /Mac/.test(agent) ? "Mac OS X" : "Linux",
          browser: /Firefox/.test(agent) ? "FIREFOX" : "CHROME",
        },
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
      ...(debugData && { debugContext: { debugData } }),
      transaction: { type: "WEB", id: hex(24), detail: {} },
      uuid: uuid(),
      version: "0",
      target,
    },
  });
}

const sessionOf = (who, where, agent = who.agent) => ({ who, where, agent, id: `session-larkfield-${hex(12)}` });
const password = (ms, session, outcome) => write(ms, session, "user.session.start", { outcome, credentialType: "PASSWORD" });
const code = (ms, session, outcome) => write(ms, session, "user.authentication.auth_via_mfa", { outcome, credentialType: "OTP", target: [userTarget(session.who)] });
const rejectPush = (ms, session) => write(ms, session, "user.mfa.okta_verify.deny_push", { outcome: INVALID, target: [userTarget(session.who)] });
const addFactor = (ms, session) => write(ms, session, "user.mfa.factor.activate", { target: [userTarget(session.who)] });
const change = (ms, session, eventType, whom, options) => write(ms, session, eventType, { target: [userTarget(whom)], ...options });
const open = (ms, { who, ...session }, app) =>
  write(ms, { who, ...session }, "user.authentication.sso", {
    target: [{ id: `account-larkfield-${hex(8)}`, type: "AppUser", alternateId: who.login, displayName: who.name, detailEntry: null }, appTarget(app)],
  });
const openAdmin = (ms, session) => write(ms, session, "user.session.access_admin_app", { target: [appTarget("Okta Admin Console")] });

/** Signs in with a password and a code. Some first mistype the password, or get a push and type the code all the same. */
function signIn(ms, session, { mistype = 0.15 } = {}) {
  let t = ms;
  if (rnd() < mistype) {
    password(t, session, INVALID);
    t += int(8, 40) * SEC;
  }
  password(t, session);
  if (rnd() < 0.6) write(t + SEC, session, "policy.evaluate_sign_on", { outcome: { result: "CHALLENGE", reason: null } });
  if (rnd() < 0.3) write(t + 2 * SEC, session, "system.push.send_factor_verify_push", { target: [userTarget(session.who)] });
  code(t + int(9, 45) * SEC, session);
}

/** Opens three to seven applications between two times, the mail first, and mostly signs out at the end. */
function work(from, until, session, count = int(3, 7)) {
  const times = Array.from({ length: count }, () => int(from, until)).sort((a, b) => a - b);
  times.forEach((time, i) => open(time, session, i === 0 ? MAIL : pick(session.who.apps)));
  if (rnd() < 0.8) write(until + int(2, 25) * MIN, session, "user.session.end");
}

/** A working day. Returns the session of the morning, for what somebody does besides. */
function workday(day, who, { start = at(day, "07:45") + int(0, 75) * MIN, where = who.athome && rnd() < 0.4 ? who.athome : OFFICE } = {}) {
  const session = sessionOf(who, where);
  signIn(start, session);
  if (rnd() < 0.4) {
    work(start + 3 * MIN, at(day, "11:40"), session, int(2, 4));
    const afternoon = sessionOf(who, where);
    signIn(at(day, "12:50") + int(0, 30) * MIN, afternoon);
    work(at(day, "13:25"), at(day, "16:10"), afternoon, int(2, 3));
  } else {
    work(start + 3 * MIN, at(day, "16:10"), session);
  }
  return session;
}

// ---- Four days of normal activity ------------------------------------------
const STAFF = [hanna, jonas, leila, oscar, ruth, kenji, clara, samir];
for (const day of Object.keys(DAYS)) {
  for (const who of STAFF) workday(day, who);
  if (day !== "mon") workday(day, emil);
  if (day !== "thu") workday(day, marcus);
}
// Some also work in the evening, from home.
for (const [day, time, who] of [["mon", "19:25", kenji], ["tue", "20:10", leila], ["wed", "19:40", oscar], ["wed", "20:15", kenji]]) {
  const session = sessionOf(who, who.athome);
  signIn(at(day, time), session, { mistype: 0 });
  work(at(day, time) + 3 * MIN, at(day, time) + 50 * MIN, session, 3);
}
// A push that was rejected by mistake.
const mistaken = sessionOf(oscar, OFFICE);
password(at("tue", "13:02:10"), mistaken);
rejectPush(at("tue", "13:02:31"), mistaken);
code(at("tue", "13:03:05"), mistaken);

// The IT administrator.
const admin = Object.fromEntries(Object.keys(DAYS).map((day) => [day, workday(day, ines, { start: at(day, "07:22") + int(0, 6) * MIN })]));
for (const day of Object.keys(DAYS)) openAdmin(at(day, "07:34") + int(0, 60) * SEC, admin[day]);
const group = (name) => ({ id: `group-larkfield-${hex(8)}`, type: "UserGroup", alternateId: name, displayName: name, detailEntry: null });
change(at("mon", "09:05"), admin.mon, "user.lifecycle.create", emil);
change(at("mon", "09:06"), admin.mon, "user.lifecycle.activate", emil);
for (const [i, name] of ["Everyone at Larkfield", "Sales staff"].entries()) {
  write(at("mon", "09:08") + i * 40 * SEC, admin.mon, "group.user_membership.add", { target: [userTarget(emil), group(name)] });
}
change(at("tue", "10:15"), admin.tue, "user.account.privilege.grant", samir, { debugData: { privilegeGranted: "Read-only administrator" } });
// The first day of the new employee.
const firstDay = sessionOf(emil, OFFICE);
password(at("mon", "09:41"), firstDay);
change(at("mon", "09:42"), firstDay, "user.account.update_password", emil);
addFactor(at("mon", "09:44"), firstDay);
work(at("mon", "09:50"), at("mon", "16:00"), firstDay, 5);

/** Somebody forgot a password: two failures, a reset, and a new password. */
function forgotten(ms, who, helper) {
  const session = sessionOf(who, OFFICE);
  password(ms, session, INVALID);
  password(ms + int(15, 50) * SEC, session, INVALID);
  change(ms + int(320, 840) * SEC, helper, "user.account.reset_password", who);
  const again = ms + int(900, 1080) * SEC;
  password(again, session);
  change(again + int(20, 70) * SEC, session, "user.account.update_password", who);
  code(again + int(80, 120) * SEC, session);
}
forgotten(at("mon", "13:20"), clara, admin.mon);
forgotten(at("thu", "14:05"), hanna, admin.thu);

// The help desk administrator, on all four days.
const helpDesk = Object.fromEntries(Object.keys(DAYS).map((day) => [day, workday(day, priya, { start: at(day, "08:02") + int(0, 12) * MIN })]));
for (const day of Object.keys(DAYS)) openAdmin(at(day, "08:31") + int(0, 20) * MIN, helpDesk[day]);
forgotten(at("mon", "10:12"), jonas, helpDesk.mon);
forgotten(at("mon", "14:40"), ruth, helpDesk.mon);
forgotten(at("tue", "09:33"), samir, helpDesk.tue);
change(at("tue", "11:04"), helpDesk.tue, "user.mfa.factor.reset_all", jonas);
const jonasAgain = sessionOf(jonas, OFFICE);
password(at("tue", "11:09"), jonasAgain);
addFactor(at("tue", "11:11"), jonasAgain);

// The salesman: the office on Monday, a hotel on Tuesday evening and Wednesday, the office on Thursday.
const monday = sessionOf(tomas, OFFICE);
signIn(at("mon", "08:17"), monday);
tomas.apps.forEach((app, i) => open(at("mon", "08:25") + i * 95 * MIN, monday, app));
const arrived = sessionOf(tomas, HOTEL);
for (const time of ["19:31:12", "19:31:48", "19:33:05"]) password(at("tue", time), arrived, INVALID);
password(at("tue", "19:35:20"), arrived);
code(at("tue", "19:36:02"), arrived, INVALID);
change(at("wed", "07:40"), admin.wed, "user.mfa.factor.reset_all", tomas);
const travelling = sessionOf(tomas, HOTEL);
password(at("wed", "07:52"), travelling);
addFactor(at("wed", "07:54"), travelling);
work(at("wed", "08:00"), at("wed", "15:30"), travelling, 6);
workday("thu", tomas);

// ---- The incident: Wednesday 2026-12-09 ------------------------------------
const GUESSER = "Mozilla/5.0 (X11; Linux x86_64) Chrome/139.0 Safari/537.36";
const VISITOR = chrome(WINDOWS, 141);
// 11 people, each once, and almost four minutes apart.
const tried = [clara, hanna, ines, jonas, kenji, leila, marcus, oscar, priya, ruth, samir];
tried.forEach((who, i) => {
  const session = sessionOf(who, GUESSES, GUESSER);
  password(at("wed", "05:10:22") + (i * 230 + int(0, 9)) * SEC, session, who === priya ? undefined : INVALID);
  if (who === priya) rejectPush(at("wed", "05:42:15"), session);
});

const asPriya = sessionOf(priya, TAKEOVER, VISITOR);
password(at("wed", "19:52:08"), asPriya);
rejectPush(at("wed", "19:53:01"), asPriya);
rejectPush(at("wed", "19:54:26"), asPriya);
code(at("wed", "19:58:40"), asPriya);
openAdmin(at("wed", "20:00:12"), asPriya);
change(at("wed", "20:03:29"), asPriya, "user.account.privilege.grant", priya, {
  outcome: { result: "FAILURE", reason: "INSUFFICIENT_PERMISSIONS" }, debugData: { privilegeGranted: "Super administrator" },
});
change(at("wed", "20:06:17"), asPriya, "user.mfa.factor.reset_all", marcus);
change(at("wed", "20:07:03"), asPriya, "user.session.clear", marcus);
change(at("wed", "20:08:44"), asPriya, "user.account.reset_password", marcus);
// A deliberate gap: the record does not say whose password was reset.
write(at("wed", "20:31:52"), asPriya, "user.account.reset_password");

const asMarcus = sessionOf(marcus, TAKEOVER, VISITOR);
password(at("wed", "20:12:20"), asMarcus);
addFactor(at("wed", "20:14:09"), asMarcus);
open(at("wed", "20:17:33"), asMarcus, PAYROLL);
open(at("wed", "20:24:05"), asMarcus, FILES);
open(at("wed", "20:40:48"), asMarcus, PAYROLL);

// The next morning, the finance manager cannot sign in.
const lockedOut = sessionOf(marcus, OFFICE);
password(at("thu", "08:06:10"), lockedOut, INVALID);
password(at("thu", "08:07:02"), lockedOut, INVALID);
change(at("thu", "08:21"), admin.thu, "user.account.reset_password", marcus);
change(at("thu", "08:22"), admin.thu, "user.mfa.factor.reset_all", marcus);
const backAgain = sessionOf(marcus, OFFICE);
password(at("thu", "08:26"), backAgain);
change(at("thu", "08:27"), backAgain, "user.account.update_password", marcus);
addFactor(at("thu", "08:29"), backAgain);
work(at("thu", "08:35"), at("thu", "16:10"), backAgain, 5);

// ---- Files -----------------------------------------------------------------
const LOG = "okta-system-log.jsonl";
const manifest = { version: 1, files: [{ path: LOG, source: "okta", scope: { type: "tenant", id: "larkfield" } }] };
log.sort((a, b) => a.ms - b.ms);
mkdirSync(opt.out, { recursive: true });
writeFileSync(join(opt.out, LOG), log.map(({ record }) => `${JSON.stringify(record)}\n`).join(""));
writeFileSync(join(opt.out, "bundle-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Wrote ${log.length} records to ${opt.out}`);
