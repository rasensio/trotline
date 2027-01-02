/**
 * The core workflow names no vendor, and nothing that only the logs of one vendor have.
 *
 * Verifies: 20261227-neutral-workflow/AC-1, 20261227-neutral-workflow/AC-2, 20261227-neutral-workflow/AC-3
 * 20261227-neutral-workflow/AC-20
 */

import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { read } from "./imports.js";
import { vendorWordingIn } from "./vendor-names.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-neutral-workflow/AC-${n}`).join(", ");

const PREAMBLE = "adapters/claude-code/prompt-preamble.md";
/** Every file under workflow/, also a new one. Not the guide for developers, and not the guidance for one vendor. */
const WORKFLOW = readdirSync(fileURLToPath(new URL("../../../workflow", import.meta.url)), { recursive: true, encoding: "utf8" })
  .filter((path) => path.endsWith(".md") && path !== "README.md" && !path.startsWith("guidance/"))
  .sort()
  .map((path) => `workflow/${path}`);
const FILES = [...WORKFLOW, PREAMBLE];

interface Approved {
  file: string;
  /** Exactly as in the file. An example or a text that the tools return, never a rule or a step. */
  text: string;
  reason: string;
}
const SCHEMA = "workflow/schemas";
/**
 * At most 10. Each can send the agent to look for what a case cannot have, so these stand only in examples. The list
 * is no longer empty because an example in plain words led to reports in plain words, which nobody can search for.
 */
const APPROVED: Approved[] = [
  ...["indicator-matrix", "technique-coverage", "timeline"].map((name) => ({
    file: `${SCHEMA}/${name}.md`, text: "`UpdateAssumeRolePolicy`", reason: "An example: changes who can use a role.",
  })),
  ...["technique-coverage", "timeline"].map((name) => ({
    file: `${SCHEMA}/${name}.md`, text: "`DeleteLogGroup`", reason: "An example: removes logging.",
  })),
  { file: `${SCHEMA}/technique-coverage.md`, text: "`RequestServiceQuotaIncrease`", reason: "An example: a search that found nothing." },
  { file: `${SCHEMA}/timeline.md`, text: "`UpdateService`", reason: "An example: harmless activity." },
];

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

describe(`the core workflow and the preamble (${ac(1, 3)})`, () => {
  it("are read in full", () => {
    expect(WORKFLOW).toEqual([
      "workflow/communication-guidelines.md", "workflow/schemas/indicator-matrix.md", "workflow/schemas/technique-coverage.md",
      "workflow/schemas/timeline.md", "workflow/schemas/triage-report.md", "workflow/system-prompt.md",
    ]);
  });

  it.each(FILES)("%s has no vendor wording (20270101-practice-answers-in-the-prompt/AC-11)", (file) => {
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
  it("has at most 10 entries, each with a reason and still used (20270101-practice-answers-in-the-prompt/AC-11)", () => {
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

it.each(["workflow/README.md", "docs/ARCHITECTURE.md", "README.md"])("%s says that the examples name operations of a vendor (20270101-practice-answers-in-the-prompt/AC-9, code-review F8)", (file) => {
  expect(read(file).replace(/\s+/g, " ")).toMatch(/names? no vendor outside a few approved examples/);
});

describe(`the generated prompt (${ac(20)})`, () => {
  const prompt = read("adapters/claude-code/prompt.md");

  it("holds every reference file that it names", () => {
    const named = [...new Set([...prompt.matchAll(/`((?:[\w-]+\/)*[\w-]+\.md)`/g)].map(([, path]) => path))];
    const held = [...prompt.matchAll(/^<reference_file path="([^"]+)">$/gm)].map(([, path]) => path);
    // Guards against passing because no name was found.
    expect(named).toEqual(expect.arrayContaining(["schemas/technique-coverage.md", "schemas/triage-report.md", "communication-guidelines.md"]));
    expect(named.filter((name) => !held.some((path) => path === name || path.endsWith(`/${name}`)))).toEqual([]);
    expect(held.map((path) => `workflow/${path}`).sort()).toEqual(WORKFLOW.filter((path) => path !== "workflow/system-prompt.md"));
  });
});
