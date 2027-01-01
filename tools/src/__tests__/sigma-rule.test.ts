/**
 * What is read from one Sigma rule: its techniques, and the CloudTrail events that it selects.
 *
 * The rules are made up. They are built here as the parser gives them: maps, lists and texts.
 *
 * Verifies: 20261227-sigma-import/AC-4, 20261227-sigma-import/AC-5, 20261227-sigma-import/AC-8,
 *   20261227-sigma-import/AC-10, 20261227-sigma-import/AC-15
 */

import { describe, expect, it } from "vitest";
import { selectedEvents, techniqueTags } from "../../../catalog/sigma-rule.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-sigma-import/AC-${n}`).join(", ");

type Value = string | Value[] | { [key: string]: Value };
const toMap = (value: Value): unknown => {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(toMap);
  return new Map(Object.entries(value).map(([key, item]) => [key, toMap(item)]));
};
const ruleOf = (parts: { [key: string]: Value }) => toMap(parts) as Map<unknown, unknown>;
const CLOUDTRAIL = { product: "aws", service: "cloudtrail" };
const select = (detection: { [key: string]: Value }) => selectedEvents(ruleOf({ title: "Made up", logsource: CLOUDTRAIL, detection }));

/** The events as "service:Name", or the reason why there are none. */
function events(detection: { [key: string]: Value }): string[] | string {
  const selected = select(detection);
  return "reason" in selected ? selected.reason : selected.events.map(({ service, name }) => `${service}:${name}`);
}
function notes(detection: { [key: string]: Value }): Record<string, string[]> {
  const selected = select(detection);
  if ("reason" in selected) throw new Error(selected.reason);
  return Object.fromEntries(selected.events.map((event) => [event.name, event.notes.map((note) => (/beyond/.test(note) ? "more" : /several services/.test(note) ? "pairs" : "inexact"))]));
}

const IAM = "iam.amazonaws.com";
const TRAIL = "cloudtrail.amazonaws.com";
const iam = (...names: string[]) => ({ eventSource: IAM, eventName: names });
const NO_EVENT = "no exact event name: the rule names no event exactly, together with its service";

describe("the techniques of a rule", () => {
  const tags = (value: Value) => techniqueTags(ruleOf({ tags: value }));

  it(`are the tags that name one, in capitals and each once (${ac(8)})`, () => {
    expect(tags(["attack.t1685.002", "ATTACK.T1078", "attack.t1078", "attack.t1496.a007"])).toEqual(["T1685.002", "T1078", "T1496.A007"]);
    expect(tags("attack.t1078")).toEqual(["T1078"]);
  });

  it(`are not its tactics, groups, software or other tags (${ac(8)})`, () => {
    expect(tags(["attack.persistence", "attack.ta0003", "attack.g0016", "attack.s0002", "cve.2021.44228", "tlp.clear", "t1078", "x.attack.t1078"])).toEqual([]);
    expect(tags([["attack.t1078"], { "attack.t1078": "" }])).toEqual([]);
    expect(techniqueTags(ruleOf({}))).toEqual([]);
  });
});

describe("the events of a rule", () => {
  it(`are named by service and event name, one for each name (${ac(4)})`, () => {
    expect(events({ selection: { eventSource: TRAIL, eventName: ["StopLogging", "UpdateTrail", "DeleteTrail"] }, condition: "selection" })).toEqual([
      "cloudtrail:StopLogging", "cloudtrail:UpdateTrail", "cloudtrail:DeleteTrail",
    ]);
    expect(events({ selection: { eventSource: TRAIL, eventName: "StopLogging" }, condition: "selection" })).toEqual(["cloudtrail:StopLogging"]);
    expect(events({ selection: { "eventSource|cased": "IAM.amazonaws.com", "eventName|cased": ["CreateUser", "createuser"] }, condition: "selection" })).toEqual(["iam:CreateUser"]);
  });

  it.each<[string, Value]>([
    ["a pattern", { eventSource: IAM, eventName: "Create*" }],
    ["a pattern with ?", { eventSource: IAM, eventName: "CreateUse?" }],
    ["another modifier", { eventSource: IAM, "eventName|contains": "CreateUser" }],
    ["a modifier after cased", { eventSource: IAM, "eventName|cased|startswith": "CreateUser" }],
    ["no service", { eventName: "CreateUser" }],
    ["a service without its ending", { eventSource: "iam", eventName: "CreateUser" }],
    ["a pattern for the service", { eventSource: "*.amazonaws.com", eventName: "CreateUser" }],
    ["no name", { eventSource: IAM }],
    ["an empty name", { eventSource: IAM, eventName: "" }],
    ["an empty list", { eventSource: IAM, eventName: [] }],
    ["a name with a blank", { eventSource: IAM, eventName: "Create User" }],
    ["a field with the name of an object's part", { eventSource: IAM, constructor: "CreateUser" }],
    ["keywords", ["CreateUser", IAM]],
    ["nothing", {}],
  ])(`are not guessed from %s (${ac(4, 10)})`, (_, selection) => {
    expect(events({ selection, condition: "selection" })).toBe(NO_EVENT);
  });

  it(`are those that every part allows (${ac(4)})`, () => {
    const parts = { source: { eventSource: IAM }, names: { eventName: ["CreateUser", "DeleteUser"] }, fewer: { eventName: ["deleteuser", "Other"] } };
    expect(events({ ...parts, condition: "source and names" })).toEqual(["iam:CreateUser", "iam:DeleteUser"]);
    expect(events({ ...parts, condition: "source and names and fewer" })).toEqual(["iam:DeleteUser"]);
    expect(events({ ...parts, other: { eventSource: TRAIL }, condition: "source and other and names" })).toBe(NO_EVENT);
  });

  it(`come from each way to match (${ac(4)})`, () => {
    const parts = { sel_a: iam("CreateUser"), sel_b: { eventSource: TRAIL, eventName: "StopLogging" }, _hidden: iam("DeleteUser") };
    for (const condition of ["sel_a or sel_b", "sel_a OR sel_b", "1 of sel_*", "any of sel*", "1 of them", "(sel_a) or ((sel_b))"]) {
      expect(events({ ...parts, condition }), condition).toEqual(["iam:CreateUser", "cloudtrail:StopLogging"]);
    }
    expect(events({ ...parts, condition: ["sel_a", "sel_b"] })).toEqual(["iam:CreateUser", "cloudtrail:StopLogging"]);
    expect(events({ ...parts, condition: "1 of _hid*" })).toEqual(["iam:DeleteUser"]);
    expect(events({ selection: [iam("CreateUser"), { eventSource: TRAIL, eventName: "StopLogging" }], condition: "selection" })).toEqual(["iam:CreateUser", "cloudtrail:StopLogging"]);
    expect(events({ sel_a: { eventSource: IAM }, sel_b: { eventName: "CreateUser" }, condition: "all of sel_*" })).toEqual(["iam:CreateUser"]);
    // "and" binds more than "or".
    expect(events({ a: iam("A"), b: iam("B"), c: iam("B", "C"), condition: "a or b and c" })).toEqual(["iam:A", "iam:B"]);
  });

  it.each([
    ["selection and not filter", ["iam:DeleteUser"]],
    ["selection and not (filter or other)", ["iam:DeleteUser"]],
    ["selection and not 1 of f*", ["iam:DeleteUser"]],
    ["selection and not all of f*", ["iam:DeleteUser"]],
    ["not filter and selection", ["iam:DeleteUser"]],
    // Not (not a) is a.
    ["selection and not (not filter)", ["iam:CreateUser"]],
    // No event is both, so nothing is excluded. "Not filter" is the first way to match, and gives DeleteUser.
    ["selection and not (filter and other)", ["iam:DeleteUser", "iam:CreateUser"]],
    ["not selection", NO_EVENT],
    ["filter and not selection", NO_EVENT],
  ])(`do not include what the rule excludes: %s (${ac(5)})`, (condition, expected) => {
    expect(events({ selection: iam("CreateUser", "DeleteUser"), filter: { eventName: "createUSER" }, other: { eventName: "Other" }, condition })).toEqual(expected);
  });

  it(`are excluded with their service only together (${ac(5)})`, () => {
    const selection = { eventSource: [IAM, TRAIL], eventName: ["CreateUser", "StopLogging"] };
    expect(events({ selection, filter: { eventSource: IAM, eventName: "StopLogging" }, condition: "selection and not filter" })).toEqual([
      "iam:CreateUser", "cloudtrail:CreateUser", "cloudtrail:StopLogging",
    ]);
    expect(events({ selection, filter: { eventSource: IAM }, condition: "selection and not filter" })).toEqual(["cloudtrail:CreateUser", "cloudtrail:StopLogging"]);
  });

  it(`stay when they are excluded only under a further condition, with a note (${ac(5)})`, () => {
    expect(notes({ selection: iam("CreateUser"), filter: { eventName: "CreateUser", userAgent: "x" }, condition: "selection and not filter" })).toEqual({ CreateUser: ["more"] });
  });
});

describe("the notes for the reviewer", () => {
  it(`say that the rule has conditions beyond the event name (${ac(5)})`, () => {
    expect(notes({ selection: iam("CreateUser"), condition: "selection" })).toEqual({ CreateUser: [] });
    expect(notes({ selection: { ...iam("CreateUser"), errorCode: "AccessDenied" }, condition: "selection" })).toEqual({ CreateUser: ["more"] });
    expect(notes({ selection: iam("CreateUser"), words: ["root"], condition: "selection and words" })).toEqual({ CreateUser: ["more"] });
    // The second selection needs nothing more, so the event alone is enough.
    expect(notes({ a: { ...iam("CreateUser", "DeleteUser"), errorCode: "x" }, b: iam("CreateUser"), condition: "a or b" })).toEqual({ CreateUser: [], DeleteUser: ["more"] });
    // Excluding another event is no further condition.
    expect(notes({ selection: iam("CreateUser", "DeleteUser"), filter: { eventName: "DeleteUser" }, condition: "selection and not filter" })).toEqual({ CreateUser: [] });
  });

  it(`say that a service may not have the event (${ac(4, 5)})`, () => {
    expect(notes({ selection: { eventSource: [IAM, TRAIL], eventName: ["CreateUser", "StopLogging"] }, condition: "selection" })).toEqual({ CreateUser: ["pairs"], StopLogging: ["pairs"] });
    expect(notes({ selection: { eventSource: [IAM, TRAIL], eventName: "CreateUser" }, condition: "selection" })).toEqual({ CreateUser: [] });
  });

  it(`say that the rule selects more events than it names (${ac(5)})`, () => {
    expect(notes({ selection: { eventSource: IAM, eventName: ["CreateUser", "Delete*"] }, condition: "selection" })).toEqual({ CreateUser: ["inexact"] });
    expect(notes({ a: iam("CreateUser"), b: { errorCode: "x" }, condition: "a or b" })).toEqual({ CreateUser: ["inexact"] });
  });
});

describe("a rule that gives no event", () => {
  const detection = { selection: iam("CreateUser"), condition: "selection" };
  const reasonOf = (parts: { [key: string]: Value }) => (selectedEvents(ruleOf({ title: "Made up", logsource: CLOUDTRAIL, detection, ...parts })) as { reason: string }).reason;

  it.each<[string, Value]>([
    ["another product", { product: "okta", service: "cloudtrail" }],
    ["another service", { product: "aws", service: "guardduty" }],
    ["no service", { product: "aws" }],
    ["no map", "aws"],
  ])(`is for another log: %s (${ac(10)})`, (_, logsource) => {
    expect(reasonOf({ logsource })).toBe("the rule is for another log than AWS CloudTrail");
  });

  it(`is of a kind that is not supported, which is said before the log (${ac(10)})`, () => {
    const logsource = { product: "windows" };
    expect(reasonOf({ logsource, correlation: {} })).toBe("this kind of rule is not supported: it is a correlation");
    expect(reasonOf({ logsource, filter: {} })).toBe("this kind of rule is not supported: it is a filter for other rules");
    for (const condition of ["selection | count() by x > 5", "selection|count() > 5", "selection near other"]) {
      expect(reasonOf({ logsource, detection: { ...detection, condition } }), condition).toBe("this kind of rule is not supported: its condition counts or combines events");
    }
    expect(reasonOf({ detection: { ...detection, condition: "2 of them" } })).toBe('this kind of rule is not supported: its condition has "2 of"');
  });

  it.each([
    ["other", 'its condition names "other", which is not in detection'],
    ["selection and 1 of filter*", 'its condition names "filter*", which is not in detection'],
    ["selection*", 'its condition names "selection*", which is not in detection'],
    ["constructor", 'its condition names "constructor", which is not in detection'],
    ["(selection", "its condition cannot be read"],
    ["selection)", "its condition cannot be read"],
    ["selection selection", "its condition cannot be read"],
    ["selection and", "its condition cannot be read"],
    ["not", "its condition cannot be read"],
    ["1 of", "its condition cannot be read"],
    ["", "it has no condition"],
  ])(`is not a Sigma rule with the condition "%s" (${ac(10)})`, (condition, problem) => {
    expect(events({ selection: iam("CreateUser"), condition })).toBe(`not a Sigma rule: ${problem}`);
  });

  it(`is not a Sigma rule without a condition or a detection (${ac(10)})`, () => {
    expect(events({ selection: iam("CreateUser") })).toBe("not a Sigma rule: it has no condition");
    expect(reasonOf({ detection: "x" })).toBe("not a Sigma rule: it has no detection");
  });
});

describe("a rule that is made to take long (20261227-sigma-import/AC-15)", () => {
  const TOO_LARGE = "this kind of rule is not supported: its condition is too large";
  const selection = iam("CreateUser");
  const repeat = (text: string, times: number, joint: string) => Array(times).fill(text).join(joint);

  it("is refused above 50 levels", () => {
    expect(events({ selection, condition: `${"(".repeat(50)}selection${")".repeat(50)}` })).toEqual(["iam:CreateUser"]);
    for (const condition of [`${"(".repeat(51)}selection${")".repeat(51)}`, `${"not ".repeat(60)}selection`]) {
      expect(events({ selection, condition })).toBe("this kind of rule is not supported: its condition has too many levels");
    }
  });

  it("is refused above 1,000 ways to match, parts or events", () => {
    const list = Array(11).fill(selection);
    expect(events({ a: list, condition: "a and a" })).toEqual(["iam:CreateUser"]);
    expect(events({ a: list, condition: "a and a and a" })).toBe(TOO_LARGE);
    expect(events({ a: Array(1001).fill(selection), condition: "a" })).toBe(TOO_LARGE);
    expect(events({ selection, condition: repeat("selection", 600, " or ") })).toBe(TOO_LARGE);
    expect(events({ selection, condition: Array(1001).fill("selection") })).toBe(TOO_LARGE);
    const many = Object.fromEntries(Array.from({ length: 1001 }, (_, i) => [`s${i}`, selection]));
    expect(events({ ...many, condition: "all of s*" })).toBe(TOO_LARGE);
    const names = Array.from({ length: 501 }, (_, i) => `Event${i}`);
    expect(events({ selection: { eventSource: [IAM, TRAIL], eventName: names }, condition: "selection" })).toBe("this kind of rule is not supported: it names too many events");
  });

  it("is refused when a small rule repeats what it rules out very often (code-review F1)", () => {
    // Such a rule of 21 KB used all memory. An alias repeats a list without making the file larger.
    const list = Array(1000).fill({ eventName: "a" });
    const filters = Object.fromEntries(Array.from({ length: 100 }, (_, i) => [`f${i}`, list]));
    const none = "not 1 of f*";
    const names = Array.from({ length: 1000 }, (_, i) => `Event${i}`);
    const before = process.cpuUsage();
    for (const condition of [`${repeat(none, 99, " and ")} and (${repeat(none, 99, " or ")})`, `selection and ${repeat(none, 190, " and ")}`]) {
      expect(events({ ...filters, selection: iam(...names), condition })).toBe(TOO_LARGE);
    }
    // Many names, compared again for each word.
    expect(events({ a: Array(100).fill(iam(...names)), condition: repeat("a", 2, " and ") })).toBe(TOO_LARGE);
    expect(events({ a: Array(100).fill(iam(...names)), b: iam(...names), condition: `a and ${repeat("b", 490, " and ")}` })).toBe(TOO_LARGE);
    expect(process.cpuUsage(before).user / 1e6).toBeLessThan(4);
  });

  it("does not change what the next rule may use (code-review F1)", () => {
    const detection = { a: { eventSource: IAM, eventName: Array.from({ length: 900 }, (_, i) => `Event${i}`) }, b: { eventName: "Event1" }, condition: "a and not b" };
    for (let i = 0; i < 100; i++) expect(events(detection)).toHaveLength(899);
  });

  it("is not repeated at length in the reason (code-review F3)", () => {
    const long = "x".repeat(10_000);
    for (const condition of [long, `1 of ${long}`, `${long} of them`]) {
      const reason = events({ selection, condition }) as string;
      expect(reason).toContain(`"${"x".repeat(200)}…`);
      expect(reason.length).toBeLessThan(300);
    }
  });

  it("takes no long time for a pattern with many *", () => {
    const name = `${"a".repeat(20_000)}b`;
    const names = Object.fromEntries(Array.from({ length: 1000 }, (_, i) => [`s${i}`, selection]));
    expect(events({ ...names, condition: `1 of ${"*a".repeat(5_000)}` })).toBe(TOO_LARGE);
    expect(events({ [name]: selection, condition: `1 of ${"*a".repeat(5_000)}*c` })).toMatch(/^not a Sigma rule: its condition names/);
    expect(events({ [name]: selection, condition: `1 of ${"*a".repeat(5_000)}*b` })).toEqual(["iam:CreateUser"]);
    for (const [pattern, fits] of [["a*a", false], ["*", true], ["a*", true], ["ab*b", false], ["a*b*c", false]] as const) {
      expect(Array.isArray(events({ ab: selection, condition: `1 of ${pattern}` })), pattern).toBe(fits);
    }
  });
});
