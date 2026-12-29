/**
 * CloudTrail events as OCSF. The expected values are written by hand from
 * docs/ocsf-aws-mapping.md. The names of the numbers are written by hand too, and compared with
 * the official names in the OCSF schema copy.
 */

import { describe, expect, it } from "vitest";
import { cloudTrail } from "../aws/cloudtrail.js";
import { ACTS_ON_CALLER, ROLE_CALLS, USER_CALLS } from "../aws/iam-calls.js";
import type { SourceContext } from "../normalizer.js";
import { OCSF_VERSION } from "../ocsf/version.js";
import { NOT_PROVIDED, convertLine, fixtureLines, reasonOf, without, type Converted, type Json } from "./aws-convert.js";
import { read } from "./imports.js";

const TIME = "2026-08-28T12:00:00Z";
const ARN = "arn:aws:sts::111122223333:assumed-role/example-role/session";
const ROLE_ARN = "arn:aws:iam::444455556666:role/example-role";

const apiCall: Json = {
  eventID: "event-1",
  eventTime: TIME,
  eventSource: "ec2.amazonaws.com",
  eventName: "RunInstances",
  awsRegion: "us-east-1",
  sourceIPAddress: "198.51.100.10",
  userAgent: "example-agent/1.0",
  eventCategory: "Management",
  readOnly: false,
  recipientAccountId: "111122223333",
  userIdentity: {
    type: "AssumedRole",
    principalId: "AROAEXAMPLE:session",
    arn: ARN,
    accountId: "444455556666",
    accessKeyId: "ASIAEXAMPLE",
    sessionContext: { sessionIssuer: { arn: ROLE_ARN, userName: "example-role" } },
  },
};
const user = { type: "IAMUser", arn: "arn:aws:iam::111122223333:user/alex", userName: "alex", accountId: "111122223333" };
const iamCall: Json = { ...apiCall, eventSource: "iam.amazonaws.com", eventName: "CreateUser", userIdentity: user };
const signIn: Json = {
  ...apiCall,
  eventSource: "signin.amazonaws.com",
  eventName: "ConsoleLogin",
  userIdentity: user,
  responseElements: { ConsoleLogin: "Success" },
};

const convert = (record: Json) => convertLine(cloudTrail, record);
/** The class, the activity and the official name of the activity. */
const kindOf = ({ event, names }: Pick<Converted, "event" | "names">) => [event.class_uid, event.activity_id, names.activity_id];

const common = (record: Json) => ({
  time: Date.parse(TIME),
  severity_id: 0,
  metadata: {
    version: OCSF_VERSION,
    product: { name: "CloudTrail", vendor_name: "AWS" },
    profiles: ["cloud"],
    original_time: TIME,
  },
  cloud: { provider: "AWS", account: { uid: "111122223333" }, region: "us-east-1" },
  src_endpoint: { ip: "198.51.100.10" },
  http_request: { user_agent: "example-agent/1.0" },
  status_id: 1,
  unmapped: { eventCategory: "Management" },
  raw_data: JSON.stringify(record),
});
const alex = { uid: user.arn, name: "alex", type: "IAMUser", account: { uid: "111122223333" } };

// Official names: 20261228-aws-event-names/AC-1, 20261228-aws-event-names/AC-2, 20261228-aws-event-names/AC-3
describe("a CloudTrail event becomes (20261227-aws-normalizers/AC-3)", () => {
  it("API Activity", () => {
    const result = convert(apiCall);
    expect(result).toEqual({
      event: {
        ...common(apiCall),
        class_uid: 6003,
        category_uid: 6,
        activity_id: 99,
        activity_name: "RunInstances",
        type_uid: 600399,
        api: { operation: "RunInstances", service: { name: "ec2.amazonaws.com" } },
        actor: {
          user: {
            uid: ARN,
            uid_alt: "AROAEXAMPLE:session",
            type: "AssumedRole",
            credential_uid: "ASIAEXAMPLE",
            // The account of the caller, which is not the one where the call was recorded.
            account: { uid: "444455556666" },
          },
          iam_role: { uid: ROLE_ARN, name: "example-role" },
        },
      },
      names: { class_uid: "API Activity", activity_id: "Other", severity_id: "Unknown", status_id: "Success" },
      missing: [],
      scope: { type: "account", id: "111122223333" },
    });
  });

  it("Authentication, for a console sign-in", () => {
    const { event, names } = convert(signIn);
    expect(event).toEqual({
      ...common(signIn),
      class_uid: 3002,
      category_uid: 3,
      activity_id: 1,
      type_uid: 300201,
      api: { operation: "ConsoleLogin", service: { name: "signin.amazonaws.com" } },
      user: alex,
      service: { name: "signin.amazonaws.com" },
    });
    expect(names).toEqual({ class_uid: "Authentication", activity_id: "Logon", severity_id: "Unknown", status_id: "Success" });
  });

  it("User Management, for a change to a user", () => {
    const record = { ...iamCall, requestParameters: { userName: "new-user" } };
    const { event, names } = convert(record);
    expect(event).toEqual({
      ...common(record),
      class_uid: 3007,
      category_uid: 3,
      activity_id: 1,
      type_uid: 300701,
      api: { operation: "CreateUser", service: { name: "iam.amazonaws.com" } },
      actor: { user: alex },
      user: { name: "new-user" },
    });
    expect(names).toEqual({ class_uid: "User Management", activity_id: "Create", severity_id: "Unknown", status_id: "Success" });
  });

  it("Role Management, for a change to a role", () => {
    const record = { ...iamCall, eventName: "AttachRolePolicy", requestParameters: { roleName: "example-role" } };
    const { event, names } = convert(record);
    expect(event).toEqual({
      ...common(record),
      class_uid: 3008,
      category_uid: 3,
      activity_id: 8,
      type_uid: 300808,
      api: { operation: "AttachRolePolicy", service: { name: "iam.amazonaws.com" } },
      actor: { user: alex },
      iam_role: { name: "example-role" },
    });
    expect(names).toEqual({
      class_uid: "Role Management",
      activity_id: "Attach Policies",
      severity_id: "Unknown",
      status_id: "Success",
    });
  });

  it("the class and activity of all 48 IAM calls that the document lists", () => {
    const rows = read("docs/ocsf-aws-mapping.md").split(/^#+ /m).flatMap((section) => {
      const classUid = /^IAM calls that are .*\((\d{4})\)/.exec(section)?.[1];
      const lines = classUid ? section.split("\n").filter((line) => /^\| .*`/.test(line)) : [];
      return lines.filter((line) => /\(\d+\) \|$/.test(line)).flatMap((line) => {
        const [, , calls, activity] = line.split("|");
        const number = Number(/\((\d+)\)/.exec(activity)![1]);
        return [...calls.matchAll(/`(\w+)`/g)].map(([, call]) => [call, Number(classUid), number]);
      });
    });
    expect(rows).toHaveLength(48);
    const actual = rows.map(([eventName]) => [eventName, ...kindOf(convert({ ...iamCall, eventName })).slice(0, 2)]);
    expect(actual).toEqual(rows);
    expect(USER_CALLS.size + ROLE_CALLS.size).toBe(48);
  });

  // One call for each activity. The test above compares the numbers of all 48.
  it.each<[string, number, number, string]>([
    ["CreateUser", 3007, 1, "Create"],
    ["UpdateUser", 3007, 2, "Update"],
    ["DeleteUser", 3007, 3, "Delete"],
    ["ChangePassword", 3007, 8, "Password Change"],
    ["UpdateLoginProfile", 3007, 9, "Password Reset"],
    ["AttachUserPolicy", 3007, 10, "Attach Policies"],
    ["DetachUserPolicy", 3007, 11, "Detach Policies"],
    ["EnableMFADevice", 3007, 12, "Enable MFA Factors"],
    ["DeactivateMFADevice", 3007, 13, "Disable MFA Factors"],
    ["CreateAccessKey", 3007, 18, "Add Programmatic Credentials"],
    ["DeleteAccessKey", 3007, 19, "Remove Programmatic Credentials"],
    ["CreateRole", 3008, 1, "Create"],
    ["UpdateRole", 3008, 2, "Update"],
    ["DeleteRole", 3008, 3, "Delete"],
    ["AttachRolePolicy", 3008, 8, "Attach Policies"],
    ["DetachRolePolicy", 3008, 9, "Detach Policies"],
  ])("for the IAM call %s, class %i with activity %i, %s", (eventName, classUid, activity, name) => {
    expect(kindOf(convert({ ...iamCall, eventName }))).toEqual([classUid, activity, name]);
  });
});

// Official names: 20261228-aws-event-names/AC-2
describe("the class of a CloudTrail event (20261227-aws-normalizers/AC-3, 20261227-aws-normalizers/AC-6)", () => {
  it.each([
    ["an IAM change", { ...iamCall, eventName: "AttachUserPolicy" }],
    ["a role change", { ...iamCall, eventName: "DeleteRole" }],
    ["a sign-in", signIn],
  ])("is API Activity with Read for %s marked read-only", (_name, record) => {
    expect(kindOf(convert({ ...record, readOnly: true }))).toEqual([6003, 2, "Read"]);
  });

  it("depends on the source as well as the name", () => {
    expect(kindOf(convert({ ...iamCall, eventSource: "other.amazonaws.com" }))).toEqual([6003, 1, "Create"]);
    const role = { ...iamCall, eventName: "CreateRole", eventSource: "other.amazonaws.com" };
    expect(kindOf(convert(role))).toEqual([6003, 1, "Create"]);
    expect(kindOf(convert({ ...signIn, eventSource: "other.amazonaws.com" }))).toEqual([6003, 99, "Other"]);
    expect(kindOf(convert({ ...signIn, eventName: "CheckMfa" }))).toEqual([6003, 99, "Other"]);
  });

  it("is the same for a refused attempt", () => {
    expect(kindOf(convert({ ...iamCall, errorCode: "AccessDenied" }))).toEqual([3007, 1, "Create"]);
  });

  it.each([
    [apiCall, 6003],
    [signIn, 3002],
    [iamCall, 3007],
    [{ ...iamCall, eventName: "CreateRole" }, 3008],
  ])("stays, with an Unknown activity, when `readOnly` is absent or no boolean", (record, classUid) => {
    for (const changed of [without(record, "readOnly"), { ...record, readOnly: "false" }]) {
      const result = convert(changed);
      expect(kindOf(result)).toEqual([classUid, 0, "Unknown"]);
      expect(result.missing).toContain("activity_id");
    }
  });
});

// Official names: 20261228-aws-event-names/AC-2
describe("the activity of an API call (20261227-aws-normalizers/AC-3)", () => {
  it.each<[boolean, string, number, string]>([
    [true, "ListBuckets", 5, "List"],
    [true, "DescribeInstances", 5, "List"],
    [true, "GetObject", 2, "Read"],
    [true, "DeleteObject", 2, "Read"], // `readOnly` counts before the name
    [false, "CreateSnapshot", 1, "Create"],
    [false, "UpdateFunctionCode", 3, "Update"],
    [false, "ModifyVolume", 3, "Update"],
    [false, "DeleteObject", 4, "Delete"],
    [false, "PutObject", 99, "Other"],
    [false, "ListBuckets", 99, "Other"],
  ])("with readOnly %s and the name %s is %i, %s", (readOnly, eventName, activity, name) => {
    const result = convert({ ...apiCall, readOnly, eventName });
    expect(kindOf(result)).toEqual([6003, activity, name]);
    expect(result.event.activity_name).toBe(activity === 99 ? eventName : undefined);
  });
});

// Official names: 20261228-aws-event-names/AC-2
describe("the status of a CloudTrail event (20261227-aws-normalizers/AC-3)", () => {
  it("is Failure with the code and message of an error", () => {
    const { event, names } = convert({ ...apiCall, errorCode: "AccessDenied", errorMessage: "Not allowed" });
    expect(event).toMatchObject({ status_id: 2, status_code: "AccessDenied", status_detail: "Not allowed" });
    expect(names.status_id).toBe("Failure");
  });

  it("is Failure for a failed console sign-in without an error code", () => {
    const record = { ...signIn, errorMessage: "Failed authentication", responseElements: { ConsoleLogin: "Failure" } };
    const { event, missing } = convert(record);
    expect(event).toMatchObject({ class_uid: 3002, activity_id: 1, status_id: 2, status_detail: "Failed authentication" });
    expect(event).not.toHaveProperty("status_code");
    expect(missing).toEqual([]);
  });

  it("is Failure for any other failed sign-in event", () => {
    const { event } = convert({ ...signIn, eventName: "CheckMfa", responseElements: { CheckMfa: "Failure" } });
    expect(event).toMatchObject({ class_uid: 6003, status_id: 2 });
  });

  it("is Unknown for a sign-in event that shows no result", () => {
    for (const responseElements of [undefined, null, {}, ["Success"], { ConsoleLogin: "Other" }]) {
      const { event, names, missing } = convert({ ...signIn, responseElements });
      expect([event.status_id, names.status_id]).toEqual([0, "Unknown"]);
      expect(missing).toEqual(["status_id"]);
    }
  });

  it("does not follow the response of another service", () => {
    const { event, names } = convert({ ...apiCall, responseElements: { state: "Failure" } });
    expect([event.status_id, names.status_id]).toEqual([1, "Success"]);
  });
});

describe("the changed user (20261227-aws-normalizers/AC-3)", () => {
  const caller = { uid: user.arn, name: "alex" };
  const unknown = { name: NOT_PROVIDED };
  const change = (eventName: string, more: Json = {}) => {
    const { event, missing } = convert({ ...iamCall, eventName, ...more });
    return { user: event.user, missing };
  };

  it("is the caller for the calls that the document names, and for no other", () => {
    for (const call of USER_CALLS.keys()) {
      const expected = ACTS_ON_CALLER.has(call) ? { user: caller, missing: [] } : { user: unknown, missing: ["user.name"] };
      expect(change(call), call).toEqual(expected);
    }
    expect([...ACTS_ON_CALLER].sort()).toEqual([
      "ChangePassword", "CreateAccessKey", "CreateLoginProfile", "DeactivateMFADevice", "DeleteAccessKey",
      "DeleteLoginProfile", "DeleteServiceSpecificCredential", "DeleteSigningCertificate", "ResetServiceSpecificCredential",
      "UpdateAccessKey", "UpdateServiceSpecificCredential", "UpdateSigningCertificate", "UploadSigningCertificate",
    ]);
  });

  it("is the named user before the caller", () => {
    expect(change("CreateAccessKey", { requestParameters: { userName: "robin" } }).user).toEqual({ name: "robin" });
  });

  it("is not provided when a refused call has no parameters", () => {
    for (const requestParameters of [undefined, null, {}]) {
      expect(change("CreateAccessKey", { errorCode: "AccessDenied", requestParameters })).toEqual({
        user: unknown,
        missing: ["user.name"],
      });
    }
    const refused = { errorCode: "AccessDenied", requestParameters: { accessKeyId: "AKIAEXAMPLE" } };
    expect(change("DeleteAccessKey", refused)).toEqual({ user: caller, missing: [] });
  });

  it("is not provided when the caller is not known either", () => {
    const result = change("CreateAccessKey", { userIdentity: { type: "IAMUser" } });
    expect(result).toEqual({ user: unknown, missing: ["actor.user.name", "actor.user.uid", "user.name"] });
  });

  it("is the caller by name or by ARN alone", () => {
    expect(change("CreateAccessKey", { userIdentity: { userName: "alex" } }).user).toEqual({ name: "alex" });
    expect(change("CreateAccessKey", { userIdentity: { arn: user.arn } }).user).toEqual({ uid: user.arn });
  });
});

describe("the changed role (20261227-aws-normalizers/AC-3, 20261227-aws-normalizers/AC-4)", () => {
  const change = (eventName: string, more: Json = {}) => {
    const { event, missing } = convert({ ...iamCall, eventName, ...more });
    return { iam_role: event.iam_role, missing };
  };

  it("comes from the response for a service-linked role, which the request does not name", () => {
    const more = { requestParameters: { roleName: "wrong" }, responseElements: { role: { roleName: "example-role" } } };
    expect(change("CreateServiceLinkedRole", more)).toEqual({ iam_role: { name: "example-role" }, missing: [] });
    expect(change("DeleteServiceLinkedRole", more).iam_role).toEqual({ name: "wrong" });
  });

  it("is not provided when no role is named", () => {
    expect(change("CreateRole")).toEqual({ iam_role: { name: NOT_PROVIDED }, missing: ["iam_role.name"] });
  });
});

describe("a CloudTrail event with gaps (20261227-aws-normalizers/AC-4)", () => {
  const records = fixtureLines("cloudtrail-mgmt.jsonl").filter((r) => r.eventID !== "unreadable-time");

  it("lists what is missing, for each record of the fixture", () => {
    expect(Object.fromEntries(records.map((r) => [r.eventID, convert(r).missing]))).toEqual({
      "complete-read": [],
      // Refused, without parameters.
      "complete-failed-change": ["user.name"],
      "no-caller": ["actor.user.name", "actor.user.uid"],
      "no-name-region-service-address": ["api.operation", "api.service.name", "cloud.region", "src_endpoint.ip"],
      "no-readonly": ["activity_id"],
      "failed-signin-no-error-code": [],
      "iam-change-marked-readonly": [],
    });
  });

  it("states the gaps in required fields and leaves out the others", () => {
    const { event, names, missing, scope } = convert({ eventTime: TIME, readOnly: false });
    expect(event).toEqual({
      class_uid: 6003,
      category_uid: 6,
      activity_id: 99,
      activity_name: NOT_PROVIDED,
      type_uid: 600399,
      time: Date.parse(TIME),
      severity_id: 0,
      metadata: expect.anything(),
      cloud: { provider: "AWS" },
      api: { operation: NOT_PROVIDED },
      actor: { user: { name: NOT_PROVIDED } },
      src_endpoint: { name: NOT_PROVIDED },
      status_id: 1,
      raw_data: expect.any(String),
    });
    expect(names.activity_id).toBe("Other");
    expect(missing).toEqual([
      "actor.user.name", "actor.user.uid", "api.operation", "api.service.name", "cloud.account.uid", "cloud.region", "src_endpoint.ip",
    ]);
    expect(scope).toBe("unknown");
  });

  it("uses the scope of the caller when the record names no account", () => {
    const context: SourceContext = { scope: { type: "account", id: "777788889999" } };
    const { scope, event } = convertLine(cloudTrail, without(apiCall, "recipientAccountId"), context);
    expect(scope).toEqual(context.scope);
    // The account of the caller does not go here: a caller can come from another account.
    expect(event.cloud).toEqual({ provider: "AWS", region: "us-east-1" });
  });

  it.each<[string, Json, Json, string[]]>([
    ["a user name", { userName: "alex" }, { name: "alex" }, ["uid"]],
    ["a principal ID", { principalId: "EXAMPLEID" }, { name: NOT_PROVIDED, uid_alt: "EXAMPLEID" }, ["name", "uid"]],
    ["a type", { type: "AWSService" }, { name: NOT_PROVIDED, type: "AWSService" }, ["name", "uid"]],
    ["an ARN", { arn: ARN }, { uid: ARN, account: { uid: "111122223333" } }, []],
    ["an ARN without an account", { arn: "arn:aws:iam::aws:x" }, { uid: "arn:aws:iam::aws:x" }, []],
  ])("keeps a caller with only %s", (_name, userIdentity, expected, gaps) => {
    const call = convert({ ...apiCall, userIdentity });
    expect(call.event.actor).toEqual({ user: expected });
    expect(call.missing).toEqual(gaps.map((field) => `actor.user.${field}`));
    const login = convert({ ...signIn, userIdentity });
    expect(login.event.user).toEqual(expected);
    expect(login.missing).toEqual(gaps.map((field) => `user.${field}`));
  });

  it("keeps the role behind a session by ARN or by name alone", () => {
    for (const [issuer, iam_role] of [[{ arn: ROLE_ARN }, { uid: ROLE_ARN }], [{ userName: "r" }, { name: "r" }]]) {
      const userIdentity = { sessionContext: { sessionIssuer: issuer } };
      expect(convert({ ...apiCall, userIdentity }).event.actor).toEqual({ user: { name: NOT_PROVIDED }, iam_role });
      expect(convert({ ...signIn, userIdentity }).event.actor).toEqual({ iam_role });
    }
  });

  it("puts what is no address in `svc_name`", () => {
    for (const source of ["config.amazonaws.com", "AWS Internal", "fe80::1%eth0", "999.1.1.1"]) {
      const { event, missing } = convert({ ...apiCall, sourceIPAddress: source });
      expect(event.src_endpoint).toEqual({ svc_name: source });
      expect(missing).toEqual([]);
    }
    expect(convert({ ...apiCall, sourceIPAddress: "2001:db8::10" }).event.src_endpoint).toEqual({ ip: "2001:db8::10" });
  });

  it("does not take text from inherited names", () => {
    const { event } = convert({ ...iamCall, eventName: "constructor" });
    expect(event).toMatchObject({ class_uid: 6003, activity_id: 99, activity_name: "constructor" });
  });
});

describe("a CloudTrail record that gives no event (20261227-aws-normalizers/AC-5)", () => {
  it.each([undefined, null, "", "not-a-time", 2026, ["2026-08-28"]])("has the unusable time %j", (eventTime) => {
    expect(reasonOf(cloudTrail, JSON.stringify({ ...apiCall, eventTime }))).toBe("the record has no usable time");
  });

  it("reads each time that a time filter reads", () => {
    for (const eventTime of ["2026-08-28T14:00:00+02:00", "2026-08-28T12:00:00.000Z", "28 Aug 2026 12:00:00 GMT"]) {
      const { event } = convert({ ...apiCall, eventTime });
      expect([event.time, event.metadata.original_time]).toEqual([Date.parse(TIME), eventTime]);
    }
  });
});
