# Design: say in the other pages that Okta logs work today

Source: `requirements.md`. Eight documents (one of them `package.json`) and two test files change. No product code changes.

## Overview

1. **The pages get new sentences** in the places that the requirements list. Sections, IDs, labels and styles stay. (AC-1 to AC-6, AC-10)
2. **The guide for a new source names the manual**, and its test checks that. (AC-7)
3. **`guides.test.ts` checks the three first places** for a source outside AWS. (AC-9)

## Existing code this builds on

| Need | Existing code | Use |
|---|---|---|
| The "Today" part of the architecture page | `architectureToday()` in `tools/src/__tests__/guides.test.ts` | Extended: it takes the page as a parameter, and moves out of its `describe` so that both groups of tests use it |
| The description in `package.json` | `GUIDES` in the same file | The same way to read it |
| A test of the second table in step 9 | `adding-a-source-guide.test.ts`, "list each document that names every source or pack" | Its way to find step 9. It stays as it is, and a new test follows it |
| A statement about sources, tested in its own place | `manual-docs.test.ts` | Its pattern: take the name out of one place only, and expect a failure |

No existing test contains one of the sentences that change. That was searched in `tools/src/__tests__` and `evaluation/__tests__`.

## The texts

Each text below is the one to write. Line breaks follow the file.

### `README.md`

| Place | New text | Criterion |
|---|---|---|
| Introduction, first two sentences | "An agentic AI assistant that triages suspected security events. It works from logs that you exported, such as AWS logs and the Okta System Log." Then "Given a reported event, …" as today | AC-1, AC-4 |
| Introduction, second paragraph | "It reads log files that you exported and does not connect to the systems they come from." | AC-1, AC-4 |
| "Works from exported logs" | "Investigate the bundled sample incident, or point the agent at a folder of your own exported logs, such as AWS logs or an Okta System Log. Neither needs access to an AWS account or an Okta tenant." | AC-1, AC-4 |
| Table of files, row `cloudtrail-mgmt.jsonl`, "Required" | "**Yes**, but only in a folder without a `bundle-manifest.json`" | AC-6 |
| Text below the table | "Only `cloudtrail-mgmt.jsonl` is required" becomes "Only `cloudtrail-mgmt.jsonl` is required, and only in a folder without a `bundle-manifest.json`", and the text says that `start.sh` refuses such a folder without the file, while the tool server starts and reports CloudTrail as absent (code-review F2) | AC-6 |
| "Safety", "Local files only" | "so it has no path into the systems that the logs come from" (code-review F6) | AC-1 |
| End of the paragraph "Other file names, several files for one source" | "The rules for Okta follow its public documentation. No real export was tried yet, so a real one can differ: see [how Okta log fields map to OCSF, an open format for security events](./docs/ocsf-okta-mapping.md)." | AC-4 |

### The other descriptions

| Place | New text | Criterion |
|---|---|---|
| `package.json`, `description` | "Agentic AI for security investigation: six-phase, analyst-in-the-loop triage with TTC/MITRE ATT&CK mapping over exported logs, such as AWS logs and the Okta System Log" | AC-2, AC-4 |
| `adapters/claude-code/README.md`, first sentence | "Run Incident Response Agent's investigation of exported security logs in [Claude Code](https://code.claude.com/docs/en/overview)." | AC-2, AC-4 |
| `adapters/claude-code/README.md`, safety list | "**No access to the systems that the logs come from.**" (code-review F6) | AC-2 |
| `AGENTS.md`, description of the project | "The project is an incident response agent for exported security logs: a read-only MCP tool server, …" | AC-2, AC-4 |
| `docs/product/architecture.html`, introduction | "Today it works with exported logs, such as AWS logs and the Okta System Log." The sentences around it stay | AC-3, AC-4 |
| `docs/product/architecture.html`, heading of "Today" | "Today: one analyst, ten tools, exported files" | AC-3 |

### `docs/product/prd.md`

| Place | New text | Criterion |
|---|---|---|
| Section 1, "Today it can only do that for AWS." | "At the baseline of this plan (commit `82ba21a`), it can only do that for AWS. Since 2027-01-01 it also reads exports of the Okta System Log." | AC-5 |
| Section 2, "This agent can only see the AWS part." | "At the baseline, which this section describes, the agent can only see the AWS part. Since 2027-01-01 it also reads exports of the Okta System Log." | AC-5 |
| SRC-001 | "Support a non-AWS identity provider from exported files: the Okta System Log (decision D-2)." | AC-10 |
| D-2, "Proposed" | "**Decided:** Okta System Log. Published examples of Okta-to-OCSF mapping exist. The alternative was Microsoft Entra ID" | AC-10 |
| D-4, "Proposed" | "**Decided:** no. The project is at 0.1.0, and duplicates confuse the model" | AC-10 |

The column keeps its name "Proposed": D-3 and D-5 in it are decided too, and say so in the same way. D-2 and D-4 get no date, because no record shows one.

### `docs/product/manual.html`

Only two cells change, by losing their last sentence, "The PRD still lists it as a proposal". (AC-10, AC-11)

- D-2: "**Decided:** Okta System Log. It works today"
- D-4: "**Decided:** no"

### `docs/adding-a-source.md`, step 9

One new row at the end of the second table (AC-7):

| Document | What to change |
|---|---|
| `docs/product/manual.html` | In "What it is, and what it is not", the row "Evidence", column "Today": add your product to the names marked as working today, and to the sentence about the files that need a manifest |

The sentence "Leave every other place that names Okta as it is" stays. It is still true, because the pages above say "such as". (AC-8)

## The tests

### Three first places (AC-9), in `guides.test.ts`

```ts
/** Sources outside AWS, as the first pages name them. Another product can be added here. */
const OUTSIDE_AWS = ["Okta System Log"];

/** The places that people see first, and how to take each one out of its file. */
const FIRST_PLACES: { place: string; file: string; part: (content: string) => string }[];

/** What is wrong with the place. Empty when nothing is. */
function missing(place: string, text: string): string[];
```

| `place` | `part` |
|---|---|
| the introduction of README.md | The text before the first line that starts with `## `. Empty when there is no such line |
| the description in package.json | `description`, or empty when it is missing |
| the "Today" part of architecture.html | `architectureToday(content)`: from `<h1>` to the section "Target" |

- `missing` joins the lines of the text, and returns one message with the name of the place when none of `OUTSIDE_AWS` is in it. An empty text is therefore reported and never passes.
- One test for each place expects an empty list for the file in the repository.
- One more test for each place takes the name out of that place only, adds it at the end of the file (for `package.json`, in another field), and expects the message. This shows that a mention elsewhere is not enough.

### The guide (AC-7), in `adding-a-source-guide.test.ts`

A new test finds the row of `docs/product/manual.html` in step 9 and expects `"Evidence"` in it. It also expects the manual to have a row with that name, so that the guide cannot point to a row that is gone.

## Data flow

File → `part` → `missing` → a list of messages. Nothing is written.

## Decisions

1. **The pages say "such as" and name two products.** OCSF is a format and not a product, and would need an explanation in each first sentence. The paragraph about the manifest and the manual name it. This follows AC-8.
2. **The test looks for a product and not for "AWS".** The first places may name AWS, so a search for AWS would prove nothing. The test cannot tell whether the sentence around the name is true. The review reads it.
3. **The test does not read the registered sources.** AC-9 asks for one source outside AWS, not for each. `manual-docs.test.ts` already fails when the server no longer has `okta`.
4. **No test for D-2 and D-4.** A person can still answer differently, and fixed sentences would fail on every rewording. T4 compares the two pages by reading.
5. **The README says "does not connect to the systems they come from".** "Does not connect to AWS" beside the name Okta could be read as if it connects to Okta.

None is project-wide. The one entry of the decision register is about reading YAML, which this does not touch. No diagram is drawn, because the shape of the system stays.

## Non-functional requirements

- **Plain language:** short sentences. Only the link to the Okta mapping in the README newly names OCSF. To explain it there, the link text is "how Okta log fields map to OCSF, an open format for security events".
- **Accessibility:** headings, table headers and `data-l` labels stay. The new heading is text. The link text says where the link leads.
- **Security:** no sign-in, credential, connection, stored data or infrastructure changes, so no security confirmation is needed. The texts have no real names and no secrets.

## Risks

| Risk | What limits it |
|---|---|
| An edit of a very long line in the two HTML pages changes something else. | T3 and T4 compare the pages with `git diff --word-diff`. |
| A new sentence matches a pattern for live AWS access. | `guides.test.ts` checks the README, `package.json`, the adapter's README and both HTML pages. |
| The manual names Okta and OCSF in "Use your own evidence" too, and the new row of the guide names only "Evidence". | Accepted: the item asks for that row. The sentence also says "or other file names", and links to the page that a contributor does update. |
| A page becomes outdated in words that no test knows. | Accepted in the requirements. The review reads each changed file in full. |

## Acceptance criteria

| Criterion | Where | Task |
|---|---|---|
| AC-1, AC-6 | `README.md` | T1 |
| AC-2 | The other descriptions | T2 |
| AC-3 | The other descriptions | T3 |
| AC-4 | All texts; the limit for Okta in `README.md` | T1, T2, T3 |
| AC-5, AC-10 | `docs/product/prd.md`, `docs/product/manual.html` | T4 |
| AC-7 | Step 9 and its test | T5 |
| AC-8 | "such as" in the texts; step 9 | T1, T2, T3, T5 |
| AC-9 | Three first places | T6 |
| AC-11 | `docs/product/manual.html`; no existing check is weaker | T4, T6 |

## Open decisions

The design adds none. Whether D-2 and D-4 are decided is question 1 in `requirements-questions.md`, and still waits for a person before the merge.

Nothing open
