/**
 * The names of the events in the AWS pack, and the record that compares them with AWS pages
 * (catalog/aws-event-names.md).
 *
 * A test cannot open the pages. That each one shows what the record says is checked by a person or agent.
 *
 * Verifies:
 *   20261229-correct-aws-event-names/AC-1, 20261229-correct-aws-event-names/AC-3,
 *   20261229-correct-aws-event-names/AC-6
 */

import { describe, expect, it } from "vitest";
import type { MappingPack } from "../../../catalog/types.js";
import { CORRECTED } from "./corrected-events.js";
import { read } from "./imports.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261229-correct-aws-event-names/AC-${n}`).join(", ");

/** The services whose events the pack links, as CloudTrail writes them in `eventSource`. Written by hand. */
const SERVICES = [
  "account", "apigateway", "bedrock", "cloudshell", "cloudtrail", "cognito-idp", "ec2", "ec2-instance-connect", "ecs", "eks",
  "guardduty", "iam", "identitystore", "lambda", "logs", "organizations", "rds", "route53", "route53domains", "s3",
  "servicequotas", "ses", "signin", "sns", "ssm", "sso", "sso-directory", "sts", "support",
];

const { entries } = JSON.parse(read("catalog/packs/aws.json")) as MappingPack;
const ttcEvents = [...new Set(Object.values(JSON.parse(read("tools/src/__tests__/fixtures/ttc-events.json")) as Record<string, string[]>).flat())];

/** As the lookup compares names. */
const key = (text: string) => text.trim().toLowerCase();
const serviceOf = (event: string) => (event.includes(":") ? key(event.split(":")[0]) : "");
const wrong = new Map(Object.entries(CORRECTED).map(([old, now]) => [key(old), now]));

/** What is wrong with the names of these events, one line for each problem. */
function nameProblems(events: string[]): string[] {
  return events.flatMap((event) => {
    const problems = [];
    if (!SERVICES.includes(serviceOf(event))) problems.push(`${event} has an unknown service`);
    const now = wrong.get(key(event));
    if (now) problems.push(`${event} is a wrong name. Use ${now}`);
    return problems;
  });
}

/** The rows of the table under a heading of the record, without the two lines of its head. */
function rowsUnder(heading: string): string[][] {
  const section = read("catalog/aws-event-names.md").split(`\n## ${heading}\n`)[1].split("\n## ")[0];
  const lines = section.split("\n").filter((line) => line.startsWith("|"));
  return lines.slice(2).map((line) => line.split("|").slice(1, -1).map((cell) => cell.trim().replace(/^`(.*)`$/, "$1")));
}

describe("the names of the events in the AWS pack", () => {
  it(`have a known service, and none is known to be wrong (${ac(3)})`, () => {
    expect(nameProblems(entries.map(({ event }) => event))).toEqual([]);
  });

  it.each(["madeup:CreateThing", "CreateThing", ":CreateThing", "cloudwatch:PutMetricAlarm"])(`are refused with an unknown service: %s (${ac(3)})`, (event) => {
    expect(nameProblems(["iam:CreateUser", event])).toEqual([`${event} has an unknown service`]);
  });

  it.each(Object.entries(CORRECTED))(`are refused when the wrong name %s comes back (${ac(3)})`, (old, now) => {
    for (const written of [old, ` ${old.toUpperCase()} `]) expect(nameProblems([written])).toContain(`${written} is a wrong name. Use ${now}`);
  });

  it(`are refused for a wrong call of a known service (${ac(3)})`, () => {
    expect(nameProblems(["rds:CopySnapshot", "sts:SwitchRole"])).toEqual([
      "rds:CopySnapshot is a wrong name. Use rds:CopyDBSnapshot", "sts:SwitchRole is a wrong name. Use signin:SwitchRole",
    ]);
  });

  it(`are not explained as wrong by a reason (${ac(6)})`, () => {
    expect(entries.filter(({ reason }) => /by its name|documents (no|this) call/i.test(reason))).toEqual([]);
    const reasonOf = (name: string, id: string) => entries.find(({ event, technique }) => event === name && technique === id)?.reason;
    expect(reasonOf("rds:CopyDBSnapshot", "T1486.A003")).toBe("Copies a database snapshot, and can encrypt the copy with another key.");
    expect(reasonOf("signin:SwitchRole", "T1199.A002")).toBe("Records a change to a role in the Management Console, and the role can be in another account.");
  });
});

describe("the record of the comparison", () => {
  const rows = rowsUnder("Names");
  const PAGE = /\]\(https:\/\/docs\.aws\.amazon\.com\/[^)\s]+\)/;

  it(`has each event of the TTC once, with one of three results, and counts them (${ac(1)})`, () => {
    expect(ttcEvents).toHaveLength(130);
    expect(rows.map(([event]) => event).sort()).toEqual([...ttcEvents].sort());
    const counts = ["right", "wrong", "not confirmed"].map((result) => [result, String(rows.filter((row) => row[1] === result).length)]);
    const text = read("catalog/aws-event-names.md");
    for (const [result, count] of counts) expect(text).toContain(`\n| ${result} | ${count} |\n`);
    expect(counts.reduce((sum, [, count]) => sum + Number(count), 0)).toBe(rows.length);
  });

  it(`links to an AWS page for each right or wrong name, and says what was looked for otherwise (${ac(1)})`, () => {
    for (const [event, result, recorded, source, ...rest] of rows) {
      expect(rest, event).toEqual([]);
      expect(source.replace(/\[[^\]]*\]\([^)]*\)/g, "").trim().length, event).toBeGreaterThan(10);
      if (result !== "not confirmed") expect(source, event).toMatch(PAGE);
      // A lookup ignores letter case.
      if (result === "right") expect(key(recorded), event).toBe(key(event));
      if (result === "not confirmed") expect(recorded, event).toBe("");
    }
  });

  it(`says which corrected names AWS does not fully confirm (code-review F2, ${ac(1)})`, () => {
    const unsure = rows.filter((row) => row[1] === "wrong" && row[3].includes("Not confirmed:")).map((row) => row[2]);
    expect(unsure).toEqual(["cognito-idp:SignUp", "rds:CopyDBSnapshot", "signin:SwitchRole"]);
    const text = read("catalog/aws-event-names.md").replace(/\s+/g, " ");
    expect(text).toContain("it holds the corrected name that the pack has now. For three of these, that is the probable name");
    expect(text).toContain("`cognito-idp:SignUp`, `rds:CopyDBSnapshot` and `signin:SwitchRole`. Their rows say what is missing.");
  });

  it(`has the same wrong names and services as the tests and the pack (${ac(1, 3)})`, () => {
    expect(Object.fromEntries(rows.filter((row) => row[1] === "wrong").map(([event, , recorded]) => [event, recorded]))).toEqual(CORRECTED);
    const services = rowsUnder("Services");
    expect(services.map(([service]) => service)).toEqual(SERVICES);
    expect([...new Set(entries.map(({ event }) => serviceOf(event)))].sort()).toEqual([...SERVICES].sort());
    for (const [service, eventSource, source] of services) {
      expect(eventSource).toBe(`${service}.amazonaws.com`);
      expect(source, service).toMatch(PAGE);
    }
  });
});
