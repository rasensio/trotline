# Code complete: hide a secret whose name has Markdown around it

The tool server now also hides a value when the name before it is in bold or in backticks, such as `**password:** V`.

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | `tools/src/secrets/hide.ts` (`closingMarks`, `codeAt`, `secretSettings`), `hide-markdown-names.test.ts`, `HARMLESS` in `secret-examples.ts` | AC-1 to AC-5, AC-7 to AC-10 |
| T2 | `hide-text.test.ts`, `hide-json.test.ts`, with the pieces in `secret-examples.ts` (`MARKDOWN_PIECES`) | AC-6 |
| T3 | `report-secrets.test.ts` | AC-11, AC-12 |
| T4 | `docs/ARCHITECTURE.md`, "Hiding secrets" | AC-1, AC-2 |

There is no new package.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## Checks

- **Build and tests:** 4,611 tests in 116 files pass on macOS, in three parts at the same time.
- **The new tests fail on the code of before:** with `hide.ts` of `a35fd59`, 89 of the 114 tests in `hide-markdown-names.test.ts` fail. This ran in a copy outside the repository.
- **Stored results (AC-11):** `evaluation/reference-results/` has no change, and the test that compares them passes.
- **Random texts:** about 16 million texts of signs, names and values were compared with the code of before. Texts without signs came out the same. In 15 texts, a value was hidden before and is readable now. In most of them it is joined to an ARN, which stays after a plain name too (AC-9). The others are scrambled texts with `--password` next to backticks. The script is not in the repository.

## Differences from the design

Two details, in entry 10 of `unattended-stops.md`: where a value in backticks ends, and signs that closed already open nothing for the next name.

## What to know when reviewing

- **After a marked name, an ARN stays readable with what is joined to it.** This is the rule for a plain name. A setting behind a comma or `&`, such as `password=V`, is hidden. Since the review this also holds for an ARN in backticks or in quotes, when the text in them has at most 200 characters (code-review F2, F11). Before, the signs in front of the ARN made it look like a secret.
- **More words that are no secret are hidden,** as the requirements accept: `**Password:** guessed` loses "guessed".
- **`**password: ** V` stays readable,** with a blank before the closing signs. That is no bold in Markdown, and no criterion names it.

## Not checked yet

- **Linux with Node 22.** Only macOS was used.
- **`main` has moved on** since this branch began, also in `docs/ARCHITECTURE.md`. The branch was not brought up to date.

## Cross-check

`aidlc cross-check` found one gap before the first task: T4 cited no criterion. It now cites AC-1 and AC-2.

## Dead code

None found that was there before.
