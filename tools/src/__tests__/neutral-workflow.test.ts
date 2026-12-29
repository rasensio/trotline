/**
 * The core workflow names no vendor, and nothing that only the logs of one vendor have.
 *
 * Verifies: 20261227-neutral-workflow/AC-1, 20261227-neutral-workflow/AC-2
 */

import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { read } from "./imports.js";
import { vendorWordingIn } from "./vendor-names.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-neutral-workflow/AC-${n}`).join(", ");

const SCHEMAS = readdirSync(fileURLToPath(new URL("../../../workflow/schemas", import.meta.url))).sort().map((name) => `workflow/schemas/${name}`);
const FILES = ["workflow/communication-guidelines.md", ...SCHEMAS];

interface Approved {
  file: string;
  /** Exactly as in the file. An example or a text that the tools return, never a rule or a step. */
  text: string;
  reason: string;
}
/** At most 10. Empty is best: a neutral example does not send the agent to look for what a case cannot have. */
const APPROVED: Approved[] = [];

/** The vendor wording in a file and in its path, without the approved texts. */
function wordingIn(file: string, content: string, approved: Approved[] = APPROVED): string[] {
  const rest = approved.filter((entry) => entry.file === file).reduce((left, { text }) => left.replaceAll(text, " "), content);
  return [...new Set([...vendorWordingIn(file), ...vendorWordingIn(rest)])];
}

/** What is wrong with the list itself. */
const problemsOf = (approved: Approved[], readFile = read): string[] => [
  ...(approved.length > 10 ? ["more than 10 entries"] : []),
  ...approved.flatMap(({ file, text, reason }) => [
    ...(reason.trim() === "" ? [`no reason: ${text}`] : []),
    ...(text !== "" && FILES.includes(file) && readFile(file).includes(text) ? [] : [`not used: ${text}`]),
  ]),
];

describe(`the core workflow (${ac(1)})`, () => {
  it("is read in full", () => {
    expect(SCHEMAS.length).toBeGreaterThanOrEqual(4);
  });

  it.each(FILES)("%s has no vendor wording", (file) => {
    expect(wordingIn(file, read(file))).toEqual([]);
  });

  it.each(["Okta", "TTC", "CreateAccessKey", "us-east-1", "Boto3", "requestParameters"])("fails for %s in any of its files", (name) => {
    for (const file of FILES) expect(wordingIn(file, `${read(file)}\nSearch ${name}.\n`), file).toEqual([name]);
  });

  it("fails for a name in the path of a file", () => {
    expect(wordingIn("workflow/schemas/ttc-coverage.md", "")).toEqual(["TTC"]);
  });
});

describe(`the approved list (${ac(2)})`, () => {
  it("has at most 10 entries, each with a reason and still used", () => {
    expect(problemsOf(APPROVED)).toEqual([]);
  });

  const EXAMPLE: Approved = { file: FILES[0], text: "such as Okta", reason: "An example." };
  const withExample = () => "A sign-in service, such as Okta, records it.";

  it("allows exactly its text, in its file only", () => {
    expect(wordingIn(EXAMPLE.file, withExample(), [EXAMPLE])).toEqual([]);
    expect(wordingIn(EXAMPLE.file, `${withExample()} Search Okta.`, [EXAMPLE])).toEqual(["Okta"]);
    expect(wordingIn(FILES[1], withExample(), [EXAMPLE])).toEqual(["Okta"]);
  });

  it("fails for an entry that is not used or has no reason, and for too many", () => {
    expect(problemsOf([EXAMPLE], withExample)).toEqual([]);
    expect(problemsOf([EXAMPLE], () => "")).toEqual(["not used: such as Okta"]);
    expect(problemsOf([{ ...EXAMPLE, reason: " " }], withExample)).toEqual(["no reason: such as Okta"]);
    expect(problemsOf(Array(11).fill(EXAMPLE), withExample)).toEqual(["more than 10 entries"]);
  });
});
