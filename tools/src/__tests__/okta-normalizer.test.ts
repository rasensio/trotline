import { describe, expect, it } from "vitest";
import ts from "typescript";
import { normalizeRecord, type EvidenceScope, type NormalizedRecord } from "../normalizer.js";
import { OCSF_VERSION } from "../ocsf/version.js";
import { reachedFrom, read } from "./imports.js";
import { namesIn } from "./ocsf/names.js";
import { storedSchema, validateEvent } from "./ocsf/validate.js";
import { oktaSystemLog } from "./okta/normalizer.js";

const FOLDER = "tools/src/__tests__/fixtures/okta-system-log";
const CONVERTER = "tools/src/__tests__/okta/normalizer.ts";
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
const okta = { name: "Okta" };
const metadata = (n: number, event_code: string, original_time: string) => ({
  version: OCSF_VERSION,
  product: { name: "System Log", vendor_name: "Okta" },
  event_code,
  original_time,
  original_event_uid: `example-event-${n}`,
  tenant_uid: "example-tenant",
});

/** The official OCSF names of the numbers in a plain, successful sign-in. */
const SIGN_IN = { class_uid: "Authentication", activity_id: "Logon", severity_id: "Informational", status_id: "Success" };
const FACTOR_CHECK = { ...SIGN_IN, activity_id: "Other" };
const LOCK = { class_uid: "User Management", activity_id: "Lock", severity_id: "Other", status_id: "Success" };

/**
 * Written by hand from the descriptions of OCSF and Okta, in the order of events.jsonl.
 * They are not copied from the output. `names` says what the numbers mean.
 */
const EXPECTED: { name: string; event: object; names: object; missing: string[] }[] = [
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
      user: alex,
      service: okta,
      session: { uid: "example-session-1" },
      src_endpoint: { ip: "192.0.2.10" },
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
      user: alex,
      service: okta,
      session: { uid: "example-session-1" },
      src_endpoint: { ip: "192.0.2.10" },
      auth_factors: [{ factor_type_id: 7 }],
      message: "Authentication of user via MFA",
    },
    names: { ...FACTOR_CHECK, "auth_factors[0].factor_type_id": "OTP" },
    missing: ["is_mfa"],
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
      user: alex,
      service: { name: "Example Payroll", uid: "example-app-1" },
      session: { uid: "example-session-1" },
      src_endpoint: { ip: "2001:db8::10" },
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
      user: alex,
      service: okta,
      session: { uid: "example-session-1" },
      src_endpoint: { ip: "192.0.2.10" },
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
      user: sam,
      service: okta,
      session: { uid: "example-session-2" },
      src_endpoint: { ip: "198.51.100.20" },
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
      actor: { user: { uid: "example-system-1", name: "system@example.net", display_name: "Example System" } },
      src_endpoint: { ip: "198.51.100.20" },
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
      user: alex,
      service: okta,
      session: { uid: "example-session-3" },
      src_endpoint: { name: "not provided by source" },
      message: "User login to Okta",
    },
    names: SIGN_IN,
    missing: ["src_endpoint.ip"],
  },
];

describe("the trial on Okta events", () => {
  it("has an expected event for every fixture", () => {
    expect(EXPECTED).toHaveLength(events.length);
  });

  it.each(EXPECTED.map((expected, i) => ({ ...expected, line: events[i] })))(
    "converts $name (20261227-normalizer-interface/AC-11, 20261227-normalizer-interface/AC-12, 20261227-normalizer-interface/AC-14, 20261228-ocsf-value-names/AC-6)",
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
    expect([count("converted"), count("no-event"), count("unparsed"), count("unclassified")]).toEqual([7, 0, 3, 1]);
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
      { user: sam, actor: { user: { name: "not provided by source" } } },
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
      ["auth_factors[].factor_type_id", "is_mfa"],
    ],
    [
      "a factor that has no number in OCSF",
      changed(1, { authenticationContext: { credentialType: "IWA", externalSessionId: "example-session-1" } }),
      TENANT,
      { auth_factors: [{ factor_type_id: 99, factor_type: "IWA" }] },
      { ...FACTOR_CHECK, "auth_factors[0].factor_type_id": "Other" },
      ["is_mfa"],
    ],
    ["an outcome that is neither", changed(0, { outcome: { result: "CHALLENGE" } }), TENANT, { status_id: 99, status: "CHALLENGE" }, { ...SIGN_IN, status_id: "Other" }, []],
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
  ])("converts %s (20261227-normalizer-interface/AC-6, 20261227-normalizer-interface/AC-12, 20261228-ocsf-value-names/AC-6)", (_name, record, scope, event, names, missing) => {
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

  it("calls a record of an unknown type unclassified, even without a time (20261227-normalizer-interface/AC-2)", () => {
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
    ["a parsed record instead of its text", JSON.parse(events[0])],
    ["very deep nesting that never closes", "[".repeat(100_000)],
  ])("reports %s as unparsed, without crashing", (_name, record) => {
    const result = convert(record);
    expect(result.outcome).toBe("unparsed");
    // The reason of a crash. The converter has to find the problem itself.
    expect(result).not.toHaveProperty("reason", "the normalizer failed on this record");
  });

  it.each<[string, unknown]>([
    ["a list that holds the text", [events[0]]],
    ["the bytes of the text", Buffer.from(events[0])],
  ])("does not convert %s, which JSON.parse would read as the record (code-review F4)", (_name, record) => {
    expect(convert(record)).toMatchObject({ outcome: "unparsed", reason: "the record is not text" });
  });

  it.each([0, 1, 2, 3, 4, 5, 6])("survives fields of the wrong type in fixture %i", (line) => {
    const fields = ["actor", "client", "authenticationContext", "outcome", "target", "severity", "uuid", "displayMessage"];
    for (const field of fields) {
      for (const value of [null, 7, true, "planted", [], [null, 7, "planted"], { id: {}, ipAddress: 7, result: [] }]) {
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

  it("never quotes a record in a reason (20261227-normalizer-interface/AC-2)", () => {
    for (const record of ["planted", '"planted"', '{"eventType":"planted"}', changed(0, { published: "planted" }), 7]) {
      const result = convert(record);
      if (result.outcome === "converted") throw new Error("must not be converted");
      expect(result.reason).not.toMatch(/planted|7/);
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
    expect(workarounds(read(CONVERTER))).toEqual([]);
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
      files: [CONVERTER, "tools/src/normalizer.ts", "tools/src/ocsf/types.ts", "tools/src/ocsf/version.ts", "tools/src/scope.ts"],
      packages: ["node:net"],
    });
  });
});
