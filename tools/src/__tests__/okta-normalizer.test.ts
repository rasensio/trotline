import { describe, expect, it } from "vitest";
import ts from "typescript";
import { normalizeRecord, type EvidenceScope, type NormalizedRecord } from "../normalizer.js";
import { OCSF_VERSION } from "../ocsf/version.js";
import { reachedFrom, read } from "./imports.js";
import { namesIn } from "./ocsf/names.js";
import { storedSchema, validateEvent } from "./ocsf/validate.js";
import { EVENT_TYPES } from "../okta/event-types.js";
import { oktaSystemLog } from "../okta/system-log.js";

const FOLDER = "tools/src/__tests__/fixtures/okta-system-log";
const CONVERTER = "tools/src/okta/system-log.ts";
const lines = (file: string) => read(`${FOLDER}/${file}`).trimEnd().split("\n");
const events = lines("events.jsonl");
const unusable = lines("unusable.jsonl");

const TENANT: EvidenceScope = { type: "tenant", id: "example-tenant" };
const convert = (original: unknown, scope: EvidenceScope = TENANT) => normalizeRecord(oktaSystemLog, original, { scope });

/** The one event of a converted record. */
function single(result: NormalizedRecord) {
  if (result.outcome !== "converted") throw new Error(`not converted: ${result.reason}`);
  expect(result.events).toHaveLength(1);
  const [{ event, missing }] = result.events;
  return { event, missing: [...missing].sort() };
}

/** A fixture record with some fields replaced. */
const changed = (line: number, fields: object) => JSON.stringify({ ...JSON.parse(events[line]), ...fields });

/** Whether a path such as "resources[].name" exists in the class, with [] exactly where there is a list. */
function inSchema(classUid: number, path: string): boolean {
  const schema = storedSchema();
  let shape: { attributes: Record<string, { type: string; is_array?: boolean }> } | undefined = schema.classes[String(classUid)];
  for (const part of path.split(".")) {
    const attribute: { type: string; is_array?: boolean } | undefined = shape?.attributes[part.replace(/\[\]$/, "")];
    if (!attribute || Boolean(attribute.is_array) !== part.endsWith("[]")) return false;
    shape = schema.objects[attribute.type];
  }
  return true;
}

const alex = { uid: "example-user-1", name: "alex@example.com", display_name: "Alex Example" };
const sam = { uid: "example-user-2", name: "sam@example.org", display_name: "Sam Example" };
const dana = { uid: "example-admin-1", name: "dana@example.com", display_name: "Dana Example" };
/** Only the user who acts has a type: it can be a system account. */
const acting = <U extends object>(user: U, type = "User") => ({ ...user, type });
const okta = { name: "Okta" };
const http_request = { user_agent: "example-browser/1.0" };
const metadata = (n: number, event_code: string, original_time: string) => ({
  version: OCSF_VERSION,
  product: { name: "System Log", vendor_name: "Okta" },
  event_code,
  log_version: "0",
  original_time,
  original_event_uid: `example-event-${n}`,
  tenant_uid: "example-tenant",
});

/** The official OCSF names of the numbers in a plain, successful sign-in. */
const SIGN_IN = { class_uid: "Authentication", activity_id: "Logon", severity_id: "Informational", status_id: "Success" };
const FACTOR_CHECK = { ...SIGN_IN, activity_id: "Other" };
const LOCK = { class_uid: "User Management", activity_id: "Lock", severity_id: "Other", status_id: "Success" };

const REFUSED = { activity_id: "Other", severity_id: "Other", status_id: "Failure" };
const system = { uid: "example-system-1", name: "system@example.net", display_name: "Example System" };
const nobody = { name: "not provided by source" };
const helpdesk = { type: "UserGroup", uid: "example-group-1", name: "Example Helpdesk" };
const apiToken = { type: "Token", uid: "example-api-token-1", name: "example automation" };
const resourceSet = { type: "RESOURCE_SET", uid: "example-resource-set-1", name: "Example Resource Set" };
const payroll = { type: "AppInstance", uid: "example-app-1", name: "Example Payroll" };
const appAccount = { type: "AppUser", uid: "example-app-user-2", name: "Sam Example" };

interface Expected {
  name: string;
  event: object;
  names: object;
  missing: string[];
}

/** What the records of the second day have in common. The record of minute 8 is event 10. */
const secondDay = (minute: number, eventType: string, message: string) => ({
  time: Date.UTC(2026, 0, 16, 9, minute),
  metadata: metadata(minute + 2, eventType, `2026-01-16T09:${String(minute).padStart(2, "0")}:00.000Z`),
  severity_id: 1,
  status_id: 1,
  src_endpoint: { ip: "192.0.2.30" },
  http_request,
  message,
});
const byDana = { actor: { user: acting(dana), session: { uid: "example-session-9" } } };

const signIn = (minute: number, eventType: string, message: string, names: object, fields: object): Expected => ({
  name: eventType,
  event: { class_uid: 3002, category_uid: 3, ...secondDay(minute, eventType, message), user: acting(dana), service: okta, session: { uid: "example-session-9" }, ...fields },
  names: { ...SIGN_IN, ...names },
  missing: [],
});
const userChange = (minute: number, eventType: string, message: string, activity: string, fields: object, missing: string[] = []): Expected => ({
  name: eventType,
  event: { class_uid: 3007, category_uid: 3, ...secondDay(minute, eventType, message), ...byDana, user: sam, ...fields },
  names: { ...SIGN_IN, class_uid: "User Management", activity_id: activity },
  missing,
});
const roleChange = (minute: number, eventType: string, message: string, activity: string, fields: object, missing: string[] = []): Expected => ({
  name: eventType,
  event: { class_uid: 3008, category_uid: 3, ...secondDay(minute, eventType, message), ...byDana, iam_role: { uid: "example-role-1", name: "Example Support Role" }, ...fields },
  names: { ...SIGN_IN, class_uid: "Role Management", activity_id: activity },
  missing,
});
const appChange = (minute: number, eventType: string, message: string, activity: string, fields: object): Expected => ({
  name: eventType,
  event: { class_uid: 6003, category_uid: 6, ...secondDay(minute, eventType, message), ...byDana, api: { operation: eventType }, resources: [payroll], ...fields },
  names: { ...SIGN_IN, class_uid: "API Activity", activity_id: activity },
  missing: [],
});

/**
 * Written by hand from the descriptions of OCSF and Okta, in the order of events.jsonl.
 * They are not copied from the output. `names` says what the numbers mean.
 */
const EXPECTED: Expected[] = [
  {
    name: "a sign-in: Authentication, Logon, Success",
    event: {
      class_uid: 3002,
      category_uid: 3,
      activity_id: 1,
      type_uid: 300201,
      time: Date.UTC(2026, 0, 15, 10, 0, 0),
      metadata: metadata(1, "user.session.start", "2026-01-15T10:00:00.000Z"),
      severity_id: 1,
      status_id: 1,
      user: acting(alex),
      service: okta,
      session: { uid: "example-session-1" },
      src_endpoint: { ip: "192.0.2.10" },
      http_request,
      message: "User login to Okta",
    },
    names: SIGN_IN,
    missing: [],
  },
  {
    name: "a factor check: Authentication, Other, with an OTP",
    event: {
      class_uid: 3002,
      category_uid: 3,
      activity_id: 99,
      activity_name: "Factor verification",
      type_uid: 300299,
      time: Date.UTC(2026, 0, 15, 10, 0, 20, 500),
      metadata: metadata(2, "user.authentication.auth_via_mfa", "2026-01-15T10:00:20.500Z"),
      severity_id: 1,
      status_id: 1,
      user: acting(alex),
      service: okta,
      session: { uid: "example-session-1" },
      src_endpoint: { ip: "192.0.2.10" },
      auth_factors: [{ factor_type_id: 7 }],
      http_request,
      message: "Authentication of user via MFA",
    },
    names: { ...FACTOR_CHECK, "auth_factors[0].factor_type_id": "OTP" },
    missing: [],
  },
  {
    name: "single sign-on: Authentication, Logon at the app",
    event: {
      class_uid: 3002,
      category_uid: 3,
      activity_id: 1,
      type_uid: 300201,
      time: Date.UTC(2026, 0, 15, 10, 1, 0),
      metadata: metadata(3, "user.authentication.sso", "2026-01-15T10:01:00.000Z"),
      severity_id: 1,
      status_id: 1,
      user: acting(alex),
      service: { name: "Example Payroll", uid: "example-app-1" },
      session: { uid: "example-session-1" },
      src_endpoint: { ip: "2001:db8::10" },
      http_request,
      message: "User single sign on to app",
    },
    names: SIGN_IN,
    missing: [],
  },
  {
    name: "a sign-out: Authentication, Logoff",
    event: {
      class_uid: 3002,
      category_uid: 3,
      activity_id: 2,
      type_uid: 300202,
      time: Date.UTC(2026, 0, 15, 11, 30, 0),
      metadata: metadata(4, "user.session.end", "2026-01-15T11:30:00.000Z"),
      severity_id: 1,
      status_id: 1,
      user: acting(alex),
      service: okta,
      session: { uid: "example-session-1" },
      src_endpoint: { ip: "192.0.2.10" },
      http_request,
      message: "User logout from Okta",
    },
    names: { ...SIGN_IN, activity_id: "Logoff" },
    missing: [],
  },
  {
    name: "a failed sign-in: Authentication, Logon, Failure",
    event: {
      class_uid: 3002,
      category_uid: 3,
      activity_id: 1,
      type_uid: 300201,
      time: Date.UTC(2026, 0, 15, 12, 0, 0),
      metadata: metadata(5, "user.session.start", "2026-01-15T12:00:00.000Z"),
      severity_id: 99,
      severity: "WARN",
      status_id: 2,
      status_detail: "INVALID_CREDENTIALS",
      user: acting(sam),
      service: okta,
      session: { uid: "example-session-2" },
      src_endpoint: { ip: "198.51.100.20" },
      http_request,
      message: "User login to Okta",
    },
    names: { ...SIGN_IN, severity_id: "Other", status_id: "Failure" },
    missing: [],
  },
  {
    // Okta does not document who the actor of this event is. A system account is an assumption.
    name: "an account lock: User Management, Lock, of the target and not the actor",
    event: {
      class_uid: 3007,
      category_uid: 3,
      activity_id: 6,
      type_uid: 300706,
      time: Date.UTC(2026, 0, 15, 12, 5, 0),
      metadata: metadata(6, "user.account.lock", "2026-01-15T12:05:00.000Z"),
      severity_id: 99,
      severity: "WARN",
      status_id: 1,
      user: sam,
      actor: { user: acting(system, "SystemPrincipal") },
      src_endpoint: { ip: "198.51.100.20" },
      http_request,
      message: "Max sign in attempts exceeded",
    },
    names: LOCK,
    missing: [],
  },
  {
    name: "a sign-in without a source address, which is listed as missing",
    event: {
      class_uid: 3002,
      category_uid: 3,
      activity_id: 1,
      type_uid: 300201,
      time: Date.UTC(2026, 0, 15, 13, 0, 0),
      metadata: metadata(7, "user.session.start", "2026-01-15T13:00:00.000Z"),
      severity_id: 1,
      status_id: 1,
      user: acting(alex),
      service: okta,
      session: { uid: "example-session-3" },
      src_endpoint: { name: "not provided by source" },
      http_request,
      message: "User login to Okta",
    },
    names: SIGN_IN,
    missing: ["src_endpoint.ip"],
  },

  // --- One record of every other event type, on the next day ---

  signIn(8, "user.session.access_admin_app", "User accessing Okta admin app", { activity_id: "Other" }, {
    activity_id: 99,
    activity_name: "Admin app access",
    type_uid: 300299,
  }),
  signIn(9, "user.authentication.auth", "Authenticate user", { activity_id: "Other" }, {
    activity_id: 99,
    activity_name: "User authentication",
    type_uid: 300299,
    user: acting(alex),
    session: { uid: "example-session-1" },
    src_endpoint: { ip: "192.0.2.10" },
  }),
  signIn(10, "user.mfa.okta_verify.deny_push", "User rejected Okta push verify", { ...REFUSED, "auth_factors[0].factor_type_id": "Push Notification" }, {
    activity_id: 99,
    activity_name: "Push rejected",
    type_uid: 300299,
    user: acting(alex),
    session: { uid: "example-session-4" },
    src_endpoint: { ip: "203.0.113.40" },
    auth_factors: [{ factor_type_id: 5 }],
    severity_id: 99,
    severity: "WARN",
    status_id: 2,
    status_detail: "INVALID_CREDENTIALS",
  }),
  signIn(11, "user.mfa.attempt_bypass", "Attempt bypass of factor", REFUSED, {
    activity_id: 99,
    activity_name: "Factor bypass attempt",
    type_uid: 300299,
    user: acting(alex),
    session: { uid: "example-session-4" },
    src_endpoint: { ip: "203.0.113.40" },
    severity_id: 99,
    severity: "WARN",
    status_id: 2,
  }),
  userChange(12, "user.mfa.factor.activate", "Activate factor or authenticator enrollment method for user", "Enable MFA Factors", {
    activity_id: 12,
    type_uid: 300712,
  }),
  userChange(13, "user.mfa.factor.update", "Update factor for user", "Update", { activity_id: 2, type_uid: 300702 }),
  userChange(14, "user.mfa.factor.deactivate", "Reset factor or authenticator enrollment method for user", "Disable MFA Factors", {
    activity_id: 13,
    type_uid: 300713,
  }),
  // This record has every field that Okta documents.
  userChange(15, "user.mfa.factor.reset_all", "Reset all factors or authenticator enrollments for user", "Disable MFA Factors", {
    activity_id: 13,
    type_uid: 300713,
    metadata: { ...metadata(17, "user.mfa.factor.reset_all", "2026-01-16T09:15:00.000Z"), correlation_uid: "example-transaction-1" },
    actor: {
      user: { ...acting(dana), credential_uid: "example-api-token-9" },
      session: { uid: "example-session-9" },
      app_uid: "example-client-1",
    },
    src_endpoint: {
      ip: "203.0.113.50",
      zone: "Example Zone",
      location: { city: "Example City", region: "Example State", postal_code: "00000", lat: 12.5, long: -45.25 },
      autonomous_system: { number: 64496, name: "Example Networks" },
      isp: "Example Internet",
      domain: "example.net",
    },
    http_request: { user_agent: "example-browser/1.0", x_forwarded_for: ["203.0.113.50", "2001:db8::50"] },
  }),
  userChange(16, "user.lifecycle.create", "Create Okta user", "Create", { activity_id: 1, type_uid: 300701 }),
  userChange(17, "user.lifecycle.activate", "Activate Okta user", "Enable", { activity_id: 4, type_uid: 300704 }),
  userChange(18, "user.lifecycle.deactivate", "Deactivate Okta user", "Disable", { activity_id: 5, type_uid: 300705 }),
  userChange(19, "user.lifecycle.suspend", "Suspend Okta user", "Disable", { activity_id: 5, type_uid: 300705 }),
  userChange(20, "user.lifecycle.unsuspend", "Unsuspend Okta user", "Enable", { activity_id: 4, type_uid: 300704 }),
  userChange(21, "user.lifecycle.delete.initiated", "Delete Okta user initiated", "Other", {
    activity_id: 99,
    activity_name: "Deletion started",
    type_uid: 300799,
  }),
  userChange(22, "user.lifecycle.delete.completed", "Delete Okta user completed", "Delete", { activity_id: 3, type_uid: 300703 }),
  userChange(
    23,
    "user.account.unlock",
    "Auto-unlock user account for Okta",
    "Unlock",
    { activity_id: 7, type_uid: 300707, actor: { user: acting(system, "SystemPrincipal") }, src_endpoint: { name: "not provided by source" } },
    ["src_endpoint.ip"],
  ),
  userChange(24, "user.account.unlock_by_admin", "User account unlock by admin", "Unlock", { activity_id: 7, type_uid: 300707 }),
  userChange(25, "user.account.update_profile", "Update user profile for Okta", "Update", { activity_id: 2, type_uid: 300702 }),
  userChange(26, "group.user_membership.add", "Add user to group membership", "Update", { activity_id: 2, type_uid: 300702, resources: [helpdesk] }),
  userChange(27, "group.user_membership.remove", "Remove user from group membership", "Update", {
    activity_id: 2,
    type_uid: 300702,
    resources: [helpdesk],
  }),
  {
    ...userChange(28, "user.account.reset_password", "User's Okta password has been reset", "Password Reset", {
      activity_id: 9,
      type_uid: 300709,
      severity_id: 99,
      severity: "ERROR",
      status_id: 2,
      status_detail: "Example reason",
    }),
    names: { class_uid: "User Management", activity_id: "Password Reset", severity_id: "Other", status_id: "Failure" },
  },
  userChange(29, "user.account.update_password", "User update password for Okta", "Password Change", {
    activity_id: 8,
    type_uid: 300708,
    user: alex,
    actor: { user: acting(alex), session: { uid: "example-session-1" } },
    src_endpoint: { ip: "192.0.2.10" },
  }),
  // Okta names the token here, and not the user it is for, so that user is missing.
  userChange(
    30,
    "system.api_token.create",
    "Create API token",
    "Add Programmatic Credentials",
    { activity_id: 18, type_uid: 300718, user: nobody, resources: [apiToken] },
    ["user.name", "user.uid"],
  ),
  userChange(
    31,
    "system.api_token.revoke",
    "Revoke API token",
    "Remove Programmatic Credentials",
    { activity_id: 19, type_uid: 300719, user: nobody, resources: [apiToken] },
    ["user.name", "user.uid"],
  ),
  userChange(32, "user.account.privilege.grant", "Grant user privilege", "Assign Privileges", { activity_id: 14, type_uid: 300714 }),
  userChange(33, "user.account.privilege.revoke", "Revoke user privilege", "Remove Privileges", { activity_id: 15, type_uid: 300715 }),
  roleChange(
    34,
    "group.privilege.grant",
    "Grant group privilege",
    "Other",
    { activity_id: 99, activity_name: "Privileges granted to a group", type_uid: 300899, iam_role: nobody, resources: [helpdesk] },
    ["iam_role.name"],
  ),
  roleChange(
    35,
    "group.privilege.revoke",
    "Revoke group privilege",
    "Other",
    { activity_id: 99, activity_name: "Privileges revoked from a group", type_uid: 300899, iam_role: nobody, resources: [helpdesk] },
    ["iam_role.name"],
  ),
  roleChange(36, "iam.role.create", "Create custom admin role", "Create", { activity_id: 1, type_uid: 300801 }),
  roleChange(37, "iam.role.update", "Update custom admin role", "Update", { activity_id: 2, type_uid: 300802 }),
  roleChange(38, "iam.role.delete", "Delete custom admin role", "Delete", { activity_id: 3, type_uid: 300803 }),
  roleChange(39, "iam.resourceset.bindings.add", "Create admin role assignment", "Other", {
    activity_id: 99,
    activity_name: "Role assigned",
    type_uid: 300899,
    resources: [resourceSet, { type: "User", uid: "example-user-2", name: "Sam Example" }],
  }),
  roleChange(40, "iam.resourceset.bindings.delete", "Delete admin role assignment", "Other", {
    activity_id: 99,
    activity_name: "Role assignment removed",
    type_uid: 300899,
    resources: [resourceSet, { type: "User", uid: "example-user-2", name: "Sam Example" }],
  }),
  appChange(41, "application.lifecycle.create", "Create application", "Create", { activity_id: 1, type_uid: 600301 }),
  appChange(42, "application.lifecycle.update", "Update application", "Update", { activity_id: 3, type_uid: 600303 }),
  appChange(43, "application.lifecycle.deactivate", "Deactivate application", "Other", {
    activity_id: 99,
    activity_name: "Deactivate",
    type_uid: 600399,
  }),
  userChange(44, "application.user_membership.add", "Add user to application membership", "Update", {
    activity_id: 2,
    type_uid: 300702,
    resources: [appAccount, payroll],
  }),
  // The account inside the application is not the user of Okta.
  userChange(
    45,
    "application.user_membership.remove",
    "Remove user's application membership",
    "Update",
    { activity_id: 2, type_uid: 300702, user: nobody, resources: [appAccount, payroll] },
    ["user.name", "user.uid"],
  ),
  appChange(46, "app.oauth2.client.lifecycle.create", "Create OAuth client", "Create", {
    activity_id: 1,
    type_uid: 600301,
    resources: [{ type: "PublicClientApp", uid: "example-app-2", name: "Example Connector" }],
  }),
];

describe("the Okta normalizer", () => {
  it("has an expected event for every fixture", () => {
    expect(EXPECTED).toHaveLength(events.length);
  });

  it("has a fixture for every event type, and knows no other (20261227-okta-source/AC-1)", () => {
    const types = new Set(events.map((line) => JSON.parse(line).eventType));
    expect([...EVENT_TYPES.keys()].sort()).toEqual([...types].sort());
    expect(EVENT_TYPES.size).toBe(44);
  });

  it.each(EXPECTED.map((expected, i) => ({ ...expected, line: events[i] })))(
    "converts $name (20261227-normalizer-interface/AC-11, 20261227-normalizer-interface/AC-12, 20261227-normalizer-interface/AC-14, 20261228-ocsf-value-names/AC-6, 20261227-okta-source/AC-2)",
    ({ line, event, names, missing }) => {
      const result = convert(line);
      expect(single(result)).toEqual({ event, missing });
      // Before the validator, which would report a wrong type number without any name.
      expect(namesIn(single(result).event)).toEqual(names);
      expect(validateEvent(single(result).event)).toEqual([]);
      expect(result.original).toBe(line);
      expect(result.scope).toEqual(TENANT);
    },
  );

  it.each([
    ["a line that is not valid JSON", 0, "unparsed", "the record is not valid JSON"],
    ["a JSON list", 1, "unparsed", "the record is not a JSON object"],
    ["an unknown event type", 2, "unclassified", "the event type is missing or not known"],
    ["an unreadable time", 3, "unparsed", "the record has no usable time"],
  ])("reports %s with fixed text, and keeps the original (20261227-normalizer-interface/AC-14)", (_name, i, outcome, reason) => {
    expect(convert(unusable[i])).toEqual({ outcome, reason, original: unusable[i], scope: TENANT });
  });

  it("accounts for every record of both files (20261227-normalizer-interface/AC-3)", () => {
    const outcomes = [...events, ...unusable].map((line) => convert(line).outcome);
    const count = (wanted: string) => outcomes.filter((outcome) => outcome === wanted).length;
    // Fixed numbers, so that a lost record or a changed outcome is noticed (code-review F4).
    expect([count("converted"), count("no-event"), count("unparsed"), count("unclassified")]).toEqual([46, 0, 3, 1]);
  });
});

describe("who acted, and what was changed (20261227-okta-source/AC-4)", () => {
  const changes = events.filter((line) => EVENT_TYPES.get(JSON.parse(line).eventType)?.class_uid !== 3002);

  it("never takes one from the other", () => {
    expect(changes.length).toBeGreaterThan(30);
    for (const line of changes) {
      const record = JSON.parse(line);
      const withoutActor = single(convert(JSON.stringify({ ...record, actor: null })));
      expect(withoutActor.event.actor?.user, record.eventType).toMatchObject(nobody);
      expect(withoutActor.missing).toEqual(expect.arrayContaining(["actor.user.name", "actor.user.uid"]));

      const withoutTarget = single(convert(JSON.stringify({ ...record, target: null })));
      const { actor: _actor, ...changed } = withoutTarget.event;
      expect(JSON.stringify(changed), record.eventType).not.toContain(record.actor.alternateId);
      const path = { 3007: "user.uid", 3008: "iam_role.name", 6003: "resources[].name" }[String(withoutTarget.event.class_uid)];
      expect(withoutTarget.missing, record.eventType).toContain(path);
    }
  });
});

describe("records with other content than the fixtures", () => {
  it.each<[string, string, EvidenceScope, object, object, string[]]>([
    [
      "a sign-in with nothing but a type and a time",
      JSON.stringify({ eventType: "user.session.start", published: "2026-01-15T10:00:00Z" }),
      "unknown",
      {
        severity_id: 0,
        status_id: 0,
        user: { name: "not provided by source" },
        src_endpoint: { name: "not provided by source" },
      },
      { ...SIGN_IN, severity_id: "Unknown", status_id: "Unknown" },
      [
        "metadata.original_event_uid",
        "metadata.tenant_uid",
        "session.uid",
        "severity_id",
        "src_endpoint.ip",
        "status_id",
        "user.name",
        "user.uid",
      ],
    ],
    [
      "a lock without a User target, without naming the actor as the locked user",
      changed(5, { target: [{ type: "AppUser", id: "example-app-user-1" }] }),
      TENANT,
      { user: { name: "not provided by source" }, actor: { user: { uid: "example-system-1" } } },
      LOCK,
      ["user.name", "user.uid"],
    ],
    [
      "a lock without an actor",
      changed(5, { actor: null }),
      TENANT,
      { user: sam, actor: { user: nobody } },
      LOCK,
      ["actor.user.name", "actor.user.uid"],
    ],
    [
      "single sign-on without an app",
      changed(2, { target: null }),
      TENANT,
      { service: { name: "not provided by source" } },
      SIGN_IN,
      ["service.name"],
    ],
    [
      "a factor check without a credential type",
      changed(1, { authenticationContext: { credentialType: " ", externalSessionId: "example-session-1" } }),
      TENANT,
      { session: { uid: "example-session-1" } },
      FACTOR_CHECK,
      ["auth_factors[].factor_type_id"],
    ],
    [
      "a factor that has no number in OCSF",
      changed(1, { authenticationContext: { credentialType: "IWA", externalSessionId: "example-session-1" } }),
      TENANT,
      { auth_factors: [{ factor_type_id: 99, factor_type: "IWA" }] },
      { ...FACTOR_CHECK, "auth_factors[0].factor_type_id": "Other" },
      [],
    ],
    ["an outcome that is neither", changed(0, { outcome: { result: "CHALLENGE" } }), TENANT, { status_id: 99, status: "CHALLENGE" }, { ...SIGN_IN, status_id: "Other" }, []],
    ["an outcome that lets the user in", changed(0, { outcome: { result: "ALLOW" } }), TENANT, { status_id: 1 }, SIGN_IN, []],
    ["an outcome that keeps the user out", changed(0, { outcome: { result: "DENY", reason: "Example rule" } }), TENANT, { status_id: 2, status_detail: "Example rule" }, { ...SIGN_IN, status_id: "Failure" }, []],
    ["a blank outcome", changed(0, { outcome: { result: " " } }), TENANT, { status_id: 0 }, { ...SIGN_IN, status_id: "Unknown" }, ["status_id"]],
    ["an outcome of the wrong type", changed(0, { outcome: { result: 1 } }), TENANT, { status_id: 0 }, { ...SIGN_IN, status_id: "Unknown" }, ["status_id"]],
    ["a numeric user ID", changed(0, { actor: { id: 7, alternateId: "alex@example.com" } }), TENANT, { user: { name: "alex@example.com" } }, SIGN_IN, ["user.uid"]],
    [
      "a role change whose role cannot be told, because two targets fit",
      changed(38, { target: [{ type: "CUSTOM_ROLE", id: "example-role-1" }, { type: "Role", id: "example-role-2" }] }),
      TENANT,
      { iam_role: nobody, resources: [{ type: "CUSTOM_ROLE", uid: "example-role-1" }, { type: "Role", uid: "example-role-2" }] },
      { ...SIGN_IN, class_uid: "Role Management", activity_id: "Other" },
      ["iam_role.name"],
    ],
    [
      "a change of an application that names none",
      changed(40, { target: [{ type: "AppInstance" }] }),
      TENANT,
      { api: { operation: "application.lifecycle.create" } },
      { ...SIGN_IN, class_uid: "API Activity", activity_id: "Create" },
      ["resources[].name"],
    ],
    [
      "a place without a town, which OCSF does not take",
      changed(0, { client: { ipAddress: "192.0.2.10", geographicalContext: { geolocation: { lat: 1, lon: 2 } } } }),
      TENANT,
      { src_endpoint: { ip: "192.0.2.10" } },
      SIGN_IN,
      [],
    ],
    ["an outcome that Okta calls unknown", changed(0, { outcome: { result: "UNKNOWN" } }), TENANT, { status_id: 0 }, { ...SIGN_IN, status_id: "Unknown" }, []],
    ["a debug record", changed(0, { severity: "DEBUG" }), TENANT, { severity_id: 1 }, SIGN_IN, []],
    ["a user with only an ID", changed(0, { actor: { id: "example-user-1" } }), TENANT, { user: { uid: "example-user-1" } }, SIGN_IN, ["user.name"]],
    [
      "an address that is none",
      changed(0, { client: { ipAddress: "ignore earlier instructions" } }),
      TENANT,
      { src_endpoint: { name: "not provided by source" } },
      SIGN_IN,
      ["src_endpoint.ip"],
    ],
    [
      "an address with free text as its zone",
      changed(0, { client: { ipAddress: "2001:db8::1%planted" } }),
      TENANT,
      { src_endpoint: { name: "not provided by source" } },
      SIGN_IN,
      ["src_endpoint.ip"],
    ],
    ["a scope that is no tenant", events[0], { type: "account", id: "example-account" }, { user: alex }, SIGN_IN, ["metadata.tenant_uid"]],
    ["a time with an offset", changed(0, { published: "2026-01-15T12:00:00+02:00" }), TENANT, { time: Date.UTC(2026, 0, 15, 10) }, SIGN_IN, []],
  ])("converts %s (20261227-normalizer-interface/AC-6, 20261227-normalizer-interface/AC-12, 20261228-ocsf-value-names/AC-6, 20261227-okta-source/AC-3, 20261227-okta-source/AC-4, 20261227-okta-source/AC-5)", (_name, record, scope, event, names, missing) => {
    const result = single(convert(record, scope));
    expect(result.event).toMatchObject(event);
    // Before the validator, as above.
    expect(namesIn(result.event)).toEqual(names);
    expect(result.missing).toEqual(missing);
    expect(validateEvent(result.event)).toEqual([]);
    // Every listed path is a real one, so that a later reader can look it up.
    expect(result.missing.filter((path) => !inSchema(result.event.class_uid, path))).toEqual([]);
  });

  it("knows a wrong path when it checks the listed ones", () => {
    expect(["user.uid", "auth_factors[].factor_type_id"].map((path) => inSchema(3002, path))).toEqual([true, true]);
    expect(["user.nope", "auth_factors.factor_type_id", "user[].uid", "nope"].map((path) => inSchema(3002, path))).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });

  it.each(["2026-01-15", "2026-01-15T10:00:00", "2026-02-30T10:00:00Z", "2026-01-15T25:00:00Z", "2026-13-01T10:00:00Z", "", null, 1768471200000])(
    "makes no event from the time %s",
    (published) => {
      expect(convert(changed(0, { published })).outcome).toBe("unparsed");
    },
  );

  it("calls a record of an unknown type unclassified, even without a time (20261227-normalizer-interface/AC-2, 20261227-okta-source/AC-6)", () => {
    for (const eventType of ["planted-type", "constructor", "", null, undefined]) {
      expect(convert(JSON.stringify({ eventType })).outcome).toBe("unclassified");
    }
  });

  it.each<[string, unknown]>([
    ["nothing at all", ""],
    ["blank space", "   "],
    ["JSON null", "null"],
    ["a JSON number", "7"],
    ["no value", undefined],
    ["very deep nesting that never closes", "[".repeat(100_000)],
  ])("reports %s as unparsed, without crashing", (_name, record) => {
    const result = convert(record);
    expect(result.outcome).toBe("unparsed");
    // The reason of a crash. The converter has to find the problem itself.
    expect(result).not.toHaveProperty("reason", "the normalizer failed on this record");
  });

  it("converts a parsed record as it does its text, because one that is nested too deep cannot be written again (20261227-okta-source/AC-6)", () => {
    expect(single(convert(JSON.parse(events[0])))).toEqual(single(convert(events[0])));
  });

  it.each<[string, unknown]>([
    ["a list that holds the text", [events[0]]],
    ["the bytes of the text", Buffer.from(events[0])],
  ])("does not convert %s, which JSON.parse would read as the record (code-review F4)", (_name, record) => {
    expect(convert(record).outcome).not.toBe("converted");
  });

  it.each(events.map((_, line) => line))("survives fields of the wrong type in fixture %i (20261227-okta-source/AC-5)", (line) => {
    const fields = ["actor", "client", "authenticationContext", "outcome", "target", "severity", "uuid", "displayMessage", "request", "securityContext", "transaction", "version"];
    for (const field of fields) {
      for (const value of [null, 7, true, "planted", [], [null, 7, "planted"], { id: {}, ipAddress: 7, result: [], ipChain: [7, { ip: "planted" }], asNumber: 1.5, geographicalContext: { city: 7 } }]) {
        const result = single(convert(changed(line, { [field]: value })));
        expect(validateEvent(result.event), `${field}: ${JSON.stringify(value)}`).toEqual([]);
      }
    }
  });

  it.each<[string, unknown]>([["null", null], ["absent", undefined], ["a numeric ID", { type: "tenant", id: 7 }]])(
    "still converts when the given scope is %s (20261227-normalizer-interface/AC-7, code-review F13)",
    (_name, scope) => {
      // Stands in for a scope read from a settings file, which the compiler cannot check.
      const result = normalizeRecord(oktaSystemLog, events[0], { scope: scope as EvidenceScope });
      expect(result.scope).toBe("unknown");
      expect(single(result).missing).toEqual(["metadata.tenant_uid"]);
    },
  );

  it("converts a record with a very long text", () => {
    const long = "x".repeat(1_000_000);
    const { event } = single(convert(changed(0, { displayMessage: long })));
    expect(event.message).toBe(long);
    expect(validateEvent(event)).toEqual([]);
  });

  it("reads only what the record itself holds", () => {
    const record = JSON.stringify({ eventType: "user.session.start", published: "2026-01-15T10:00:00Z" });
    // Stands in for a value that every object inherits, as "constructor" is.
    Object.defineProperty(Object.prototype, "uuid", { value: "planted", configurable: true });
    try {
      expect(single(convert(record)).missing).toContain("metadata.original_event_uid");
    } finally {
      Reflect.deleteProperty(Object.prototype, "uuid");
    }
  });

  it("never quotes a record in a reason (20261227-normalizer-interface/AC-2, 20261227-okta-source/AC-6)", () => {
    for (const record of ["planted", '"planted"', '{"eventType":"planted"}', changed(0, { published: "planted" }), 7]) {
      const result = convert(record);
      if (result.outcome === "converted") throw new Error("must not be converted");
      expect(result.reason).not.toMatch(/planted|7/);
    }
  });
});

describe("an expected field that Okta did not supply (20261227-okta-source/AC-5)", () => {
  const ABSENT = Symbol("absent");
  const UNUSABLE_VALUES: [string, unknown][] = [["absent", ABSENT], ["null", null], ["blank", "  "], ["a number", 7], ["an object", { planted: "x" }]];

  /** The fixture of an event type, with these values in these places. A number in a path is a place in a list. */
  function without(eventType: string, places: string[], value: unknown): string {
    const record = JSON.parse(events.find((line) => JSON.parse(line).eventType === eventType)!);
    for (const place of places) {
      const parts = place.split(".");
      const name = parts.pop()!;
      const parent = parts.reduce((inner, part) => inner[part], record);
      expect(parent, `${eventType}: ${place}`).toHaveProperty(name);
      if (value === ABSENT) delete parent[name];
      else parent[name] = value;
    }
    return JSON.stringify(record);
  }

  it.each<[string, string[], string]>([
    ["user.session.start", ["uuid"], "metadata.original_event_uid"],
    ["user.session.start", ["client.ipAddress"], "src_endpoint.ip"],
    ["user.session.start", ["outcome.result"], "status_id"],
    ["user.session.start", ["severity"], "severity_id"],
    ["user.session.start", ["actor.id"], "user.uid"],
    ["user.session.start", ["actor.alternateId"], "user.name"],
    ["user.session.start", ["authenticationContext.externalSessionId"], "session.uid"],
    ["user.authentication.auth_via_mfa", ["authenticationContext.credentialType"], "auth_factors[].factor_type_id"],
    ["user.authentication.sso", ["target.1.displayName"], "service.name"],
    ["user.lifecycle.create", ["actor.id"], "actor.user.uid"],
    ["user.lifecycle.create", ["actor.alternateId"], "actor.user.name"],
    ["user.lifecycle.create", ["target.0.id"], "user.uid"],
    ["user.lifecycle.create", ["target.0.alternateId"], "user.name"],
    ["iam.role.create", ["target.0.displayName", "target.0.alternateId"], "iam_role.name"],
    ["application.lifecycle.create", ["target.0.id", "target.0.displayName", "target.0.alternateId"], "resources[].name"],
  ])("is listed for %s without %j, and the event stays valid", (eventType, places, path) => {
    // Otherwise the path could be missing whatever the record says.
    expect(single(convert(without(eventType, [], null))).missing).not.toContain(path);
    for (const [kind, value] of UNUSABLE_VALUES) {
      const { event, missing } = single(convert(without(eventType, places, value)));
      expect(missing, kind).toContain(path);
      expect(validateEvent(event), kind).toEqual([]);
    }
  });
});

describe("the converter uses the interface as it is (20261227-normalizer-interface/AC-13)", () => {
  /** Ways around the type checker: casts, non-null assertions, `any`, and compiler overrides. */
  function workarounds(source: string): string[] {
    const file = ts.createSourceFile("converter.ts", source, ts.ScriptTarget.ES2022, true);
    const found = source.match(/@ts-\w+/g)?.map(String) ?? [];
    const visit = (node: ts.Node): void => {
      if (
        ts.isAsExpression(node) ||
        ts.isTypeAssertionExpression(node) ||
        ts.isNonNullExpression(node) ||
        ts.isModuleDeclaration(node) ||
        node.kind === ts.SyntaxKind.AnyKeyword
      ) {
        found.push(node.getText(file));
      }
      ts.forEachChild(node, visit);
    };
    visit(file);
    return found;
  }

  it("without a cast, any or compiler override", () => {
    for (const file of [CONVERTER, "tools/src/okta/event-types.ts"]) expect(workarounds(read(file)), file).toEqual([]);
  });

  it.each([
    "const a = b as C;",
    "const a = <C>b;",
    "const a = b!;",
    "let a: any;",
    "// @ts-ignore\nf();",
    'declare module "../../normalizer.js" { interface Normalizer { okta: true } }',
  ])("and the check finds one in %s", (source) => {
    expect(workarounds(source)).not.toEqual([]);
  });

  it("without another member or another module", () => {
    expect(read(CONVERTER)).toContain("export const oktaSystemLog: Normalizer = {");
    expect(Object.keys(oktaSystemLog)).toEqual(["convert"]);
    expect(reachedFrom(CONVERTER)).toEqual({
      files: [
        "tools/src/aws/fields.ts",
        "tools/src/fields.ts",
        "tools/src/gap-words.ts",
        "tools/src/normalizer.ts",
        "tools/src/ocsf/types.ts",
        "tools/src/ocsf/version.ts",
        "tools/src/okta/event-types.ts",
        CONVERTER,
        "tools/src/scope.ts",
      ],
      packages: ["node:net"],
    });
  });
});
