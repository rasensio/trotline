# Design: say in the manual that Okta logs work today

Source: `requirements.md`. One document changes, and one test file is new. No product code changes.

## Overview

1. **`docs/product/manual.html` gets new text** in seven sections and in the description in its `<head>`. The sections, their order, their IDs and the page's style stay. (AC-1 to AC-6, AC-8)
2. **`tools/src/__tests__/manual-docs.test.ts` is new.** It checks that the row "Evidence" names the two sources outside AWS, and that the server has them. (AC-7)

## Existing code this builds on

| Need | Existing code | Use |
|---|---|---|
| The registered sources | `SOURCES` in `tools/src/backends/sources.ts`, with `okta` and `ocsf` | The test reads its names. Not changed |
| Reading a file of the repository in a test | `read` in `tools/src/__tests__/imports.ts` | As in `list-sources-docs.test.ts` |
| A test of one cell of the manual | `list-sources-docs.test.ts`, "lists the tool as available today" | Its pattern: look in the cell, because the name alone proves nothing |
| The marks for today | The class `now` in the manual | Used for the new sources too. The column heading says "Today", so color is not the only sign |
| The link to another document | `../../README.md` in the manual | `../bundle-manifest.md` in the same form |

No test checks which sources the manual names. That test is new.

## The text of the manual

Each text below is the one to write. `code` and links are HTML in the page.

### "What it is", row "Evidence" (AC-1)

| Column | New text |
|---|---|
| Today (0.1.0) | **AWS logs**, the **Okta System Log**, and files of **OCSF** events (a shared format for security events), all from exported files. Okta and OCSF files need a manifest: a small file that lists your files and says what is in each one |
| Planned | More sources, and a live connection to one SIEM or data lake (Stage 5) |

### "The six phases", phase 1 (AC-5)

- What the agent does: "Records what was reported, the time window, the account or tenant, and every clue. (A tenant is a company's own area in a service such as Okta.) Lists the sources of evidence and what each one lacks. Stops if evidence is from another account or tenant, or does not say where it is from."
- What you check: "Is this the right account or tenant, and the right time? Is a log missing that you could still export? Do you accept the sources that do not say where they are from? Answer its questions."

### "Use your own evidence" (AC-2, AC-5)

The first paragraph becomes three (the third, and the sentence about listed files, were added in review, code-review F4 and F5):

> Put your logs in one folder. For AWS logs with the usual file names, only `cloudtrail-mgmt.jsonl` is required. For any other missing file the tools return no records, and the agent treats that as a visibility gap. The [README](../../README.md) lists the files and how to convert an export.
>
> For an Okta System Log, OCSF events or other file names, add a manifest: a file named `bundle-manifest.json` that lists your files, and says what is in each one and where it comes from. Then `cloudtrail-mgmt.jsonl` is not required. With a manifest, only the files it lists are loaded, also for AWS logs. [Describe your files with a manifest](../bundle-manifest.md) has an example and every rule.
>
> [How Okta log fields map to OCSF](../ocsf-okta-mapping.md) says how to prepare an Okta export. Its rules follow Okta’s public documentation. They have not been tried with a real export yet, so a real one can differ.

The example message stays. The paragraph after it becomes:

> Always give the account or tenant, the time window and what was noticed. For an Okta log, name the tenant as you wrote it in the manifest. Some sources never say where they are from, so accept them in the message when you know where the files came from. (The last two sentences stay.)

### "The plan", Stage 4 (AC-6)

"What it adds": "Adds a non-AWS source and an incident with no AWS data. Both exist: the Okta System Log, and a made-up incident in `evidence/larkfield-incident`. Results of test investigations are not published yet, so this stage is not finished."

The column "Finished when" stays. There is no link to the folder, because its README gives the solution of the incident.

### "Decisions" (AC-3, AC-4)

- Heading: "Decisions, made and open". The ID `decide` and the link in the menu stay.
- Introduction: "Where the answer starts with “Decided”, the decision is made. For every other row, the PRD follows the suggested answer until someone decides."
- The second column is called "Answer", in the heading and in each `data-l` label.

| Row | New answer |
|---|---|
| D-2 | **Decided:** Okta System Log. It works today. The PRD still lists it as a proposal (the last sentence: code-review F6) |
| D-3 | **Decided on 2026-12-27:** Elastic |
| D-4 | **Decided:** no. The PRD still lists it as a proposal (the last sentence: code-review F6) |
| D-5 | **Decided on 2026-12-27:** `claude-opus-5-6` in Claude Code |
| D-6 | To be decided after Stage 6. Suggested: only if a real user has no SIEM or data lake |

D-1 and D-7 to D-10 keep their text. The description of the page in its `<head>` says "open decisions" and becomes "decisions".

### "If something goes wrong" (AC-2, AC-5)

| You see | Try this |
|---|---|
| The agent stops and says the account or tenant does not match | Name the account or tenant the evidence comes from, or use the folder with the right logs |
| `No bundle-manifest.json and no cloudtrail-mgmt.jsonl` | Check the folder path. The folder needs a manifest, or, without one, the file `cloudtrail-mgmt.jsonl` |

The second row now has the words that `adapters/claude-code/start.sh` prints.

### "Words used here" (added in review, code-review F7)

Two new rows, "Manifest" and "Tenant". "Scope" also names tenants.

## The test (AC-7)

```ts
/** The sources outside AWS that the manual has to name, by the name the server registers. */
const OUTSIDE_AWS = { okta: "Okta System Log", ocsf: "OCSF" };

/** What is wrong with the statement about today's evidence. Empty when nothing is. */
function missing(manual: string, registered: string[]): string[];
```

- `missing` finds the row whose first cell is `<b>Evidence</b>`, and in it the cell whose `data-l` starts with "Today". The version in that label can change without failing the test. A row or cell that is not found is reported as missing, and never passes.
- It takes the names marked with the class `now` in the cell, then reports each name that is not among them, and each source that is not registered. Each message gives the name. Words outside the marks do not count, because the sentence about the manifest names OCSF too (code-review F2).
- One test calls it with the manual and `Object.keys(SOURCES)`, and expects an empty list.
- Further tests show that it fails: with each name taken out of this cell only, while the rest of the page still has it; with the row missing; and with each source missing from the registered ones.

`new-source.test.ts` runs every test file that names `backends/sources.js`, so it also runs this one. A newly added source does not fail it, as the requirements ask.

## Data flow

`manual.html` and `SOURCES` → `missing` → a list of messages. Nothing is written.

## Decisions

1. **The test reads the cell, not the page.** The list of decisions and the list of words name Okta and OCSF already, so a search of the page would pass with the old text.
2. **Of the text, only the statement about sources gets a test.** AC-7 asks for no more. The testing phase added one for the section IDs and the menu (AC-8). Fixed sentences for the other places would fail on every rewording. Those are checked by reading in the testing phase.
3. **"Answer" replaces "Suggested answer" as the column name.** Two tables, one for made and one for open decisions, would read as well but add structure that the item leaves out.
4. **The planned column names Stage 5.** The PRD plans a live connection. Removing only the words about a first source would leave "Any source", which says nothing about what comes next.

None is project-wide. The one entry of the decision register is about reading YAML, which this does not touch.

## Non-functional requirements

- **Plain language:** short sentences. "Manifest", "OCSF" and "tenant" are explained where they first appear.
- **Accessibility:** every cell keeps its `data-l` label and every heading cell its `scope`. "Decided" is a word, not a color. The link text says where the link leads.
- **Security:** no sign-in, credential, connection, stored data or infrastructure changes, so no security confirmation is needed. The text has no real names and no secrets.

## Risks

| Risk | What limits it |
|---|---|
| `scope-docs.test.ts` takes the first "I accept …" in the manual as the example message. | No new text before the example uses these words. The test itself would fail. |
| An edit of a very long line changes something else. | T1 compares the page word by word with `git diff --word-diff`, and compares the section IDs and links with `main`. |
| The longer cell is hard to read on a small screen. | T1 looks at the page at a width of 375 pixels and at full width. |
| The manual becomes outdated again in other places. | Accepted in the requirements. AC-7 covers the sources only. |

## Acceptance criteria

| Criterion | Where |
|---|---|
| AC-1 | "What it is", row "Evidence" |
| AC-2 | "Use your own evidence"; "If something goes wrong" |
| AC-3, AC-4 | "Decisions" |
| AC-5 | Phase 1; "Use your own evidence"; "If something goes wrong" |
| AC-6 | "The plan", Stage 4 |
| AC-7 | The test |
| AC-8 | Overview; T1 and T2 |

## Open decisions

Nothing open
