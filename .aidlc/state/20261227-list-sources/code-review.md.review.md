---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (HEAD cbc2d0e, 11 commits, 64 files)
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`. No vulnerability and no secret was found. Trust boundaries the diff touches:
  - **Tool arguments.** `list_sources` is registered through `registerTool` with an empty shape, so `z.strictObject` refuses every argument. `list-sources.test.ts` shows that `{ source: "dns" }` is refused and that a call without arguments answers.
  - **File paths.** `presenceOf` in `tools/src/backends/local-bundle.ts` calls `lstatSync` and `accessSync` only on the fixed file names of `SOURCES` and `account-state.json` under the bundle folder. No path is built from input or from a record.
  - **Error text.** `reasonOf` in `tools/src/backends/load-errors.ts` passes on only the message of an `EvidenceError`, which this code writes. Any other error becomes the file name with an error code that must match `^[A-Z][A-Z0-9_]*$`, or fixed text.
    - `describe-source.test.ts` plants a message and a `code` that hold the folder and a password, and neither reaches the reason.
    - A throwing `describeSource` becomes "The source could not be described."
    - The other tools keep their old error text, as before this change.
  - **Untrusted text in the answer.** Scope IDs are the only text from the evidence in an entry. They go through `foundScopes` (at most ten per source) and `withListedIds` (256 characters per ID, 1000 per list). Snapshot errors name keys from `KIND_OF`, never a key of the file.
  - **Secrets.** The answer leaves through `json()`, so scope IDs, reasons and `absentFiles` are covered. `hide-answers.test.ts` checks all three. The tokens in the tests are the fixtures that were there before.
  - **Scope authorization.** `policy.statusOf` is still called only in `tools/src/tools.ts`. `list-sources.ts` gets a callback and never sees the policy, which keeps decision `scope-status-given-in-tools`.
  - **Deserialization.** `snapshotOf` reads `account-state.json` with `get`, which reads own names only, and refuses a known key that holds neither a list nor an object.
  - **Subprocess, network, dependencies.** None added. `git diff --stat main...HEAD` is empty for `evidence`, `package.json`, `package-lock.json`, `tools/package.json` and `.github`. The brief reports `npm audit` with 0 vulnerabilities. `offline.test.ts` now calls `list_sources` too.
  - **Residual, not from this change.** `backend` in the answer holds the bundle folder as it was configured, so an absolute `SEC_BUNDLE` is in every answer. The other nine tools do the same on `main`, and AC-11 limits only `reason`. The test for a failed source checks `sources` only, for this reason.
- **Suggestion:** None.
- **Status:** open

## F2: The test of AC-20 for the manual passes without the change [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/list-sources-docs.test.ts, "names the tool where it lists the tools", the case for `docs/product/manual.html`
- **Issue:** Unconfirmed: the case would pass with the change to the manual removed. No check result shows it; `npm test` at 787bce2 (2358 of 2358) passes either way.
  - The case asserts only `expect(read(file)).toContain("list_sources")`.
  - On `main` the manual already holds that text. `git log -Slist_sources main -- docs/product/manual.html` names 2ed79f7.
  - The removed side of the diff shows the old row: "Not available" under "Tool today", and `list_sources` under "Planned name".
  - So the test does not show that the manual lists the tool as available. If the row went back to "Not available", it would still pass.
  - The other eight files of the case did not hold the name on `main`, so their cases are real.
  - To settle it: put the manual of `main` in place with `git checkout main -- docs/product/manual.html`, then run `npx vitest run tools/src/__tests__/list-sources-docs.test.ts`.
- **Suggestion:** For the manual, assert the cell itself, for example that the text holds `Tool today"><code>list_sources</code>` and no longer holds "Not available". Cite `code-review F2` in the test.
- **Status:** resolved (315f502). The new test, which cites this finding, fails with the manual of `main`.

## F3: No findings — adversarial, beyond F2 [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change; `requirements.md` AC-1 to AC-22; `tasks.md` T1 to T6
- **Issue:** What was checked:
  - **Read in full.** The source diff, `local-bundle.ts`, `aws-records.ts`, `gaps.ts`, `list-sources.ts`, `load-errors.ts`, the changed part of `tools.ts`, every new test and the diff of every changed test. Also both prompts, README.md, `docs/ARCHITECTURE.md`, the mapping document from "DNS" to its new section, and the stored answer of `sample-incident`. The stored answer of `demo-incident` was not read; `npm test` compares it.
  - **Check results this rests on** (from the brief):
    - `npm run build` at 787bce2 passed, and `npx tsc --noEmit` at cbc2d0e exited 0.
    - `npm test` on macOS at 787bce2: 63 files, 2358 of 2358.
    - Linux, Node 22.24.0, clean `npm ci` of cbc2d0e: 2357 passed, 1 skipped.
    - The count fits `code-complete.md`: 2344 after T6, plus the 14 cases of `list-sources-docs.test.ts`.
  - **Criteria.** AC-1 to AC-22 traced against code and tests. All are met. The paths traced by hand:
    - `presenceOf`, `load` and `describeSource` against the two tables in `design.md`: absent, cannot be opened, link to nothing, folder in place of a file, one of two files absent.
    - `timeRangeOf`: a time is a number or undefined. `readSeconds` and `readDate` never give a time outside the range of a date, so `toISOString` in `eventsEntry` cannot throw.
    - `eventsEntry` and `snapshotEntry`: a source is `empty` only when the number and every count are known and zero, so `not known` never becomes `empty` (AC-13).
    - `loadRecords` counts gaps with `readField` and the same tables as the search tools. `missing-fields.test.ts` compares them for four bundles and checks that the comparison is not of empty lists.
    - `foundScopes` is the old body of `scopesField` with the limit as an argument, so the nine other tools answer as before (AC-21).
    - `FileError` keeps the message of the first error, and `describe-source.test.ts` pins the unchanged error of two other tools.
  - **Tests that would pass with the code removed.** Only F2. The stub tests for AC-13 and AC-14 assert the entry, and the test for AC-17 asserts that the planted scopes are in the answer it measures.
  - **Hunk tracing.** Every hunk traces to T1 to T6 or to the testing phase:
    - `EvidenceError` in `fault()`, `loadList` and the duplicate-ID check: T2.
    - The `_sources` ending in the name pattern of `neutral-prompts.test.ts`: T4.
    - `size()` in `reference-results.test.ts`: T4.
    - The knowledge entries: T6.
    - `docs/product/architecture.html`: T4, as section 5 of `design.md` says.
    - `list-sources-docs.test.ts` and the test edits of 787bce2: testing, AC-20.
    - No untraced hunk, and no option or abstraction that nothing asks for.
  - **Unconfirmed: `npm run benchmark` was not run on cbc2d0e.** The last run is on the code of 787bce2. `git log --stat 787bce2..HEAD` shows only files under `.aidlc/state/20261227-list-sources/`. `npm run benchmark` settles it.
  - **Unconfirmed: the tree merged with `origin/main` (75f52db) was not built.** The brief reports no conflict, and that `main` adds only files under `.aidlc/`. Step 3 of the release plan settles it.
  - **Small points, not defects.**
    - A `findings.json` or `account-state.json` of zero bytes is `failed`, and a log file of zero bytes is `empty`. The tests pin both, and AC-11 covers a file that "is not what it has to be".
    - A known key of the snapshot with the value null counts as a missing type. The mapping document says "the types whose key is not in `account-state.json`".
    - In the manual, every row of the column "Planned name" now says "Same".
    - `unattended-stops.md` has one uncommitted line, the review mark of entry 15.
- **Suggestion:** None.
- **Status:** open

## F4: Three texts say that an answer without `coverage` has no unreadable records, and `list_sources` never has `coverage` [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** README.md lines 180-185; workflow/system-prompt.md lines 62-72 and adapters/claude-code/prompt.md (generated from it); .aidlc/specs/evidence-access.md, "Requirement: Count records that could not be read", against the spec delta in `requirements.md`
- **Issue:** Step 2 of the code-review skill has the reviewer check the docs against the code. This change makes three sentences untrue for the new tool:
  - README.md: "every answer from that source counts it in `coverage.notParsed`" and "An answer without `coverage` means that every record in the files was read."
  - `workflow/system-prompt.md`: "No `coverage` means that every record in the evidence files of that source was read and has a usable time."
  - The spec: "every answer from that source includes `coverage` with the three counts."
  - `list_sources` gives `notParsed`, `unknownKind` and `noUsableTime` in each entry and never returns `coverage`. For `tools/src/__tests__/fixtures/broken-bundle` it answers `notParsed: 3` and `noUsableTime: 2` for `cloudTrail`, in an answer without `coverage`.
  - The new entry for the tool in the prompt names scopes, time range, number of events and missing fields, and not these counts. The spec delta adds a requirement for the tool and leaves the old sentence as it is.
  - The harm is small. The counts are in the answer itself, and the tool description explains them. An agent or reader who applies the general rule to this answer gets a contradiction, not a wrong number.
- **Suggestion:** Fix all three in one commit:
  - **README.** Say that `list_sources` gives the three counts in each entry and has no `coverage`.
  - **Prompt.** Add the same to the `list_sources` entry of `workflow/system-prompt.md`, then generate `adapters/claude-code/prompt.md` again. This changes no step or rule, so AC-20 holds.
  - **Spec delta.** Add a `MODIFIED evidence-access: Count records that could not be read` block with its `Base:` line, by the route F5 settles.
  - **Test.** Add a case to `list-sources-docs.test.ts` that cites `code-review F4` and checks the README and the prompt entry.
- **Status:** resolved (315f502). `workflow/README.md`, `docs/ocsf-aws-mapping.md` and `docs/ARCHITECTURE.md` made the same claim and are corrected too. Six test cases cite this finding and fail on the texts before the fix. The sentence of the spec needs an amendment and is part of the open question in entry 17.

## F5: The spec delta of the completed `requirements.md` was edited in place, and no person has to see it [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/state/20261227-list-sources/requirements.md, "Spec delta" (cbc2d0e adds two `MODIFIED` blocks); unattended-stops.md, entry 15; deployment-record.md, step 4
- **Issue:** `.aidlc/skills/aidlc-requirements.md`, "Amending a Completed Phase", says: "A completed phase's artifact is changed **only through an amendment**." From testing onwards the amendment needs `--confirm`, "which only a person can give".
  - cbc2d0e, in the review phase, adds two `MODIFIED` blocks to `requirements.md`. The file has no amendment section.
  - Entry 15 records the edit with **Type:** `interpretation`, and the autopilot watcher kept it. `.aidlc/resources/rules/unattended.md` keeps `open-question` for what needs a person.
  - `deployment-record.md`, step 4, says "Merge. No question to a person is open."
  - The content is right. Both spec sentences say "nine", the blocks change only that word, no criterion changes, and the brief reports that `aidlc spec fold --dry-run` folds 1 ADDED and 2 MODIFIED. So this is not a departure under `.aidlc/resources/rules/departures.md`.
  - What is wrong is the route. A completed artifact changed after its phase closed, with nothing in the file saying so, and the release plan lets it merge without a person.
  - `20261227-neutral-tools` met the same case. Its findings F26 and F32 were settled by an `open-question` and then by an amendment a person confirmed.
- **Suggestion:** Do one of two things, and say which in the status line:
  - **Open question.** Set entry 15 to **Type:** `open-question` with a "To switch". Name it in step 4 and in the checklist of `deployment-record.md`, so the merge waits for a person.
  - **Amendment.** Have a person record it as an amendment with `Reopens: none`.
  - The same route carries the block that F4 asks for. No test can show this: only records change.
- **Status:** resolved (315f502). The open question was chosen: the edit of `requirements.md` is taken back, entry 17 asks a person, and the release plan waits for the answer before the merge. No test can show this, because only records change.

## F6: The records do not agree on which benchmark runs missed the target [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** docs/ARCHITECTURE.md, "Large bundles", last paragraph on `list_sources`; .aidlc/state/20261227-list-sources/code-complete.md, "What was checked"; test-results.md, "Results"; deployment-record.md, "Checklist"
- **Issue:** AC-19 says that `docs/ARCHITECTURE.md` records the result. Four records describe the runs, and a reader cannot tell from them how many runs there were or how many missed:
  - `code-complete.md`: three runs, and "The first missed the target for searches".
  - `docs/ARCHITECTURE.md`: the same three runs, and "The third missed the target for searches".
  - `test-results.md`: "every target met in the second run: loading 6.7 seconds, slowest search 0.36 seconds". It does not say what the first run of that phase measured.
  - `deployment-record.md`: "At least one earlier run, on a busy laptop, missed the target for searches; `docs/ARCHITECTURE.md` describes it". The document describes the miss of the implementation runs. It holds neither run of the testing phase, and not the figures 6.7 and 0.36 that the release plan gives as the result.
  - AC-19 itself is met in every recorded run: `list_sources` answered in under 0.12 seconds, and loading took at most 56.7 seconds. The slowest search of the missed run (5.7 seconds) is not named, and nothing says it was the new tool.
- **Suggestion:** Correct the records under `.aidlc/state/20261227-list-sources/` in one commit, as step 4 of the code-review skill asks for a corrected claim:
  - In `test-results.md`, give the figures of the first run and say whether it missed a target.
  - In `code-complete.md`, use the wording of `docs/ARCHITECTURE.md` for which run missed.
  - In `deployment-record.md`, give the number of runs and of misses, and say where each is recorded.
  - To put the testing runs into `docs/ARCHITECTURE.md` as well, run `npm test` again, because tests read that file. No test can show the rest: only records change.
- **Status:** resolved (315f502). The figures of the first run in testing were not kept, and the records now say so. No test can show this, because only records and one word of a guide change.

## F7: No findings — project rules, beyond F4 to F6 [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** `.aidlc/guidance/`, `.aidlc/context/style-guide.md`, `.aidlc/knowledge/decisions/`, the instance records, docs, prompts, tool description, spec delta and release plan
- **Issue:** What was checked:
  - **secure-defaults.** See F1.
  - **accessibility.** `docs/product/manual.html` and `docs/product/architecture.html` change in text only. In the drawing, the visible label and the `aria-label` both say ten. Headings, table structure and `data-l` labels are kept.
  - **api-conventions.** Written for REST endpoints, so it does not apply to an MCP tool.
  - **lessons-digest.** A stub without entries.
  - **Style guide.** 2-space indentation, camelCase and ungrouped imports in the new code.
  - **Constitution and decision register.** `.aidlc/context/constitution.md` does not exist, and there is no register file. Decisions are in `.aidlc/knowledge/decisions/`. The four that this change adds describe the code as it is, and `scope-status-given-in-tools` and `hide-secrets-in-finished-answer` are kept.
  - **The tool description against the code.** Each sentence of `LIST_SOURCES_DESCRIPTION` holds: the four states, `absentFiles`, what `events` and the three counts mean, `timeRange`, `missingFields`, `missingTypes` and `not known`. It names no vendor. `SCOPES_OF_ENTRY` says "the whole source of its entry", which is what `scopesOfSource` lists.
  - **Docs and prompts against the code.** README.md, `docs/ARCHITECTURE.md`, `workflow/README.md`, the adapter guide and the new section of `docs/ocsf-aws-mapping.md` say what the code does, except as F4 says. The state table and every row of "Fields returned by `list_sources`" agree with `entryOf`.
  - **AC-20.** `git diff main...HEAD -- workflow/system-prompt.md` shows one new entry in the list of tools and one name in the guardrail, and no step or rule changed. The preamble has the name, and the generated prompt has the same hunks.
  - **Counts of tools.** `git log -i -Snine main` over the guides, adapters, demo and prompts finds no place that this change left at nine. `evidence-honesty-docs.test.ts` now refuses "nine" as well as "eight".
  - **Spec delta.** The `ADDED` text agrees with the code. The two `MODIFIED` blocks keep every other word of their requirements in `.aidlc/specs/agent-instructions.md` and `.aidlc/specs/reference-results.md`. `.aidlc/specs/` itself is unchanged on the branch, as it should be before the fold. Unconfirmed: the two `Base:` values (a7e7ad5a and 6655bbe0); the dry-run fold in the brief accepts them, and `aidlc spec show` settles it.
  - **Release plan.** `deployment-record.md` agrees with the code and the brief on what is released, the four differences people will notice, `main` at 75f52db, the rollback and the checklist, except as F5 and F6 say.
  - **Interpretations in `unattended-stops.md`.** Entries 2, 3, 4, 5, 6, 8, 9 and 12 were kept by the autopilot watcher, not a person. Each chooses within the roadmap item and the criteria. Entry 9 (the name in the guardrail) is needed, because the sentence would otherwise forbid a tool that the list offers. Entry 15 is F5.
- **Suggestion:** None.
- **Status:** open

## F8: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance packs
- **Issue:** No pack is installed, as the brief says, and it carries no compliance check result. There are no controls to apply and no `code-review.md.compliance.md` to write. I ran no compliance command and rely on the brief for this.
- **Suggestion:** None.
- **Status:** open

## F9: No findings — security, second pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (HEAD 714597d); the fix commit 315f502
- **Issue:** Checked again against `.aidlc/guidance/secure-defaults.md`, from the merge base. No vulnerability and no secret was found. F1 still holds for every boundary it names.
  - **The fix commit.** 315f502 changes guides, the prompt, one test file and records. It changes no source file under `tools/src/` outside `__tests__/`, so no boundary moved.
  - **Tool arguments.** `list_sources` is registered through `registerTool` with an empty shape, so `z.strictObject` refuses any argument.
  - **File paths.** `presenceOf`, `load` and `loadState` in `tools/src/backends/local-bundle.ts` join the bundle folder only with the fixed names of `SOURCES` and `account-state.json`.
  - **Error text.** `reasonOf` in `tools/src/backends/load-errors.ts` passes on only the message of an `EvidenceError`. Any other error becomes the file name, with a code only when it matches `^[A-Z][A-Z0-9_]*$`. A throw in `describeSource` becomes fixed text in `listSource`.
  - **Untrusted text.** Scope IDs are the only text from the evidence in an entry. `foundScopes` limits them to ten per source, and `withListedIds` to 256 characters each and 1000 per list. Field names, types and snapshot keys in reasons come from tables in the code.
  - **A planted time cannot make a source fail.** `readSeconds` and `readDate` in `tools/src/aws/` give undefined for a time outside the range of a date, so `toISOString` in `eventsEntry` cannot throw.
  - **Secrets.** The whole answer leaves through `json()`. The tokens in the tests are the fixtures that were there before.
  - **Network, subprocess, dependencies.** None added. The brief reports `npm audit` with 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F10: No findings — adversarial, second pass [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change; `requirements.md` AC-1 to AC-22; `tasks.md` T1 to T6; findings F2, F4, F5, F6 against 315f502
- **Issue:** What was checked:
  - **Resolved findings.**
    - **F2 holds.** The new case in `tools/src/__tests__/list-sources-docs.test.ts` asserts the cell `<td data-l="Tool today"><code>list_sources</code></td>` and refuses `Not available` in that column. The manual at HEAD has the cell, and the removed side of the diff shows the old one. The case cites `code-review F2`.
    - **F4 holds for its own issue.** All six texts now say that `list_sources` has no `coverage` and where its counts are, and six cases cite `code-review F4`. Three of the new sentences say more than is true: see F11.
    - **F5 holds.** `requirements.md` at HEAD has only the `ADDED` block. `git log main..HEAD` for the file shows the edit of cbc2d0e and its reversal in 315f502. Entry 17 is an `open-question`, and step 4 of the release plan waits for it. F12 is about what happened to that question since.
    - **F6 holds.** `code-complete.md`, `test-results.md`, `deployment-record.md` and `docs/ARCHITECTURE.md` now agree: three of five runs met every target, one missed, and the figures of one were not kept.
    - The brief reports that the seven new cases fail on the texts before the fix and pass at 315f502.
  - **Check results this rests on** (from the brief).
    - `npm run build` and `npx tsc --noEmit` at 315f502: exit 0.
    - `npm test` on macOS at 315f502 with `--testTimeout=60000`: exit 0, 2365 of 2365.
    - Linux, Node 22.24.0, clean `npm ci` of 315f502: 2364 passed, 1 skipped.
    - `npm run benchmark` at 714597d: exit 0, loading 6.7 seconds, slowest search 0.77 seconds.
  - **`npm test` with the normal limit failed twice.** The run at 315f502 had one failure: `answer-size.test.ts`, `evidence_search` on `demo-incident`, "Test timed out in 5000ms", at a load average of 34 to 38. This is not a finding against the change:
    - The test was there before the change, and the same commit passes with the longer limit.
    - `test-results.md` and the release plan describe the limit.
    - The first "Build and test" on GitHub can still fail this way. Step 3 of the release plan covers it.
  - **Criteria.** AC-1 to AC-22 were traced again through `list-sources.ts`, `load-errors.ts`, the changed parts of `tools.ts`, `local-bundle.ts`, `aws-records.ts` and `types.ts`, `gaps.ts`, and every new or changed test. All are met.
  - **Tests that would pass with the code removed.** None found.
  - **Hunk tracing.** Every hunk of 315f502 traces to a finding or to step 1 of the review skill:
    - The six guide and prompt texts, and their cases: F4.
    - The case for the manual: F2.
    - `requirements.md` and entries 15 and 17: F5.
    - The benchmark sentences in four files: F6.
    - `deployment-record.md` and entry 16: step 1.
    - 714597d holds only the findings file. The rest is as F3 traced it.
  - **Unconfirmed: the trial merge is one commit behind.** The brief merged with `origin/main` at 75f52db. `git log HEAD..origin/main` now ends at 120addb, which adds one file under `.aidlc/roadmap/backlog/`. The branch touches no path there, so I expect no conflict. Step 1 of the release plan settles it.
- **Suggestion:** None.
- **Status:** open

## F11: Three guides now say that only `list_sources` has no `coverage`, and three other tools never have it [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** README.md lines 184-185; workflow/README.md lines 75-76; docs/ocsf-aws-mapping.md lines 858-859; tools/src/__tests__/list-sources-docs.test.ts, the first three cases of "says where the counts are" (all from 315f502, the fix of F4)
- **Issue:** Step 2 of the code-review skill has the reviewer check the docs against the code. The fix of F4 added this sentence to three guides: "Only `list_sources` never has `coverage`: it gives these counts in the entry of each source instead." The word "Only" is untrue.
  - In `tools/src/tools.ts`, only `list_findings`, `evidence_search`, `evidence_aggregate` and the three log searches add `coverage`. The handlers of `get_original`, `inventory_search` and `catalog_lookup` never do.
  - Each guide says just before it that without `coverage` every record in the files was read. Together the two sentences tell a reader that an answer of `get_original` or `inventory_search` without `coverage` proves a complete source.
  - **`get_original`.** For a record of `tools/src/__tests__/fixtures/broken-bundle` it answers without `coverage`. `describe-source.test.ts` expects `notParsed: 3` and `noUsableTime: 2` for `cloudTrail` of that bundle.
  - **`inventory_search`.** It never has `coverage`. `list_sources` now counts records of the snapshot under unknown keys in `unknownKind`, which no answer of `inventory_search` shows.
  - The claim that every answer from a source holds `coverage` was loose on `main` already. The explicit "Only" is new, and a test now pins it.
  - `docs/ARCHITECTURE.md`, `workflow/system-prompt.md` and the generated prompt do not say "Only", and are right.
  - The harm is small. The prompt, which the agent reads, is right; the three guides are for people.
- **Suggestion:** Fix the three guides in one commit:
  - **Text.** Use the sentence of `docs/ARCHITECTURE.md`, which has no "Only". Or name the others: `get_original`, `inventory_search` and `catalog_lookup` have no `coverage` either.
  - **Test.** Change the three expected texts in `list-sources-docs.test.ts`. Add a case that cites `code-review F11` and refuses "Only `list_sources` never has" in the three files. It fails at 315f502.
  - **Records.** Entry 17 in `unattended-stops.md` and the release plan do not repeat the sentence, so no record changes.
- **Status:** resolved (30d5e00). The three new cases that cite this finding fail on the texts before the fix.

## F12: The release plan still waits for an answer that has been given, and does not say what it was [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/state/20261227-list-sources/deployment-record.md, "Steps, in order" (steps 1, 4 and 6) and "Checklist", row "Questions to a person"; unattended-stops.md, entry 17
- **Issue:** The release plan no longer says what the records show. Step 4 waits "until a person has answered entry 17" and says "The recommendation is yes". The checklist counts one open question.
  - **The answer is on disk, uncommitted.** `git diff HEAD` shows one new line in `unattended-stops.md`, under entry 17: a `**Review:** kept 2026-12-29` mark that names a person, not the watcher.
  - **"Kept" means no amendment.** `.aidlc/skills/aidlc-autopilot.md` has the person "keep, reject or promote each logged decision". The decision of entry 17 is that `requirements.md` stays as it is and the spec keeps the three sentences.
  - **`origin/main` agrees.** `git log HEAD..origin/main` shows 120addb, "add the list_sources spec correction to the backlog". It adds `.aidlc/roadmap/backlog/20261229-spec-text-for-list-sources.md`, which entry 17 asks for when the answer is no.
  - **Unconfirmed: I did not read that backlog item.** It is not in this worktree's tree. `git show 120addb` settles what it covers.
  - **What goes wrong.** Whoever runs the release cannot tell from the plan that the question is settled, or which way.
    - Step 6 will fold one `ADDED` block. `.aidlc/specs/` then still says "nine tools" twice and "every answer from that source includes `coverage`".
    - Nothing in the instance records names the item that tracks those three sentences.
    - A clean checkout of the branch does not have the answer at all.
  - Step 1 says that `main` was three commits ahead at 75f52db. It is now four, at 120addb.
  - F5 stays resolved: the open-question route was taken, and a person answered.
- **Suggestion:** Correct the records in one commit, which touches only `.aidlc/state/20261227-list-sources/`:
  - **The mark.** Commit the review line of entry 17, unless the autopilot commits it itself.
  - **Step 4.** Say that the question was answered on 2026-12-29: no amendment.
  - **Step 6.** Say that the fold adds one requirement, and that the three sentences stay until the backlog item `20261229-spec-text-for-list-sources` corrects them.
  - **Checklist.** Set "Questions to a person" to none open, with the answer.
  - **Step 1.** Name 120addb, or drop the commit id.
  - If "kept" was meant as a yes to the amendment, have the person confirm the amendment instead and say so in step 4.
  - No test can show this: only records change.
- **Status:** resolved (30d5e00). Rodrigo's answer, no amendment before the merge, is confirmed by the backlog item in 120addb. No test can show this, because only records change.

## F13: No findings — project rules, beyond F11 and F12, second pass [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** `.aidlc/guidance/`, `.aidlc/context/style-guide.md`, `.aidlc/knowledge/`, the instance records, docs, prompts, tool description, spec delta and release plan
- **Issue:** What was checked:
  - **Guidance layers.** `.aidlc/guidance/index.yaml` names secure-defaults, accessibility, api-conventions and the lessons digest as always read. I read `secure-defaults.md` and the index in this pass. For accessibility, api-conventions and the lessons digest I rely on F7, because 315f502 changes no HTML, no endpoint and no lesson.
  - **Accessibility.** The word diff of `docs/product/manual.html` and `docs/product/architecture.html` shows text changes only. In the drawing, the visible label and the `aria-label` both say ten.
  - **Style guide.** 2-space indentation, camelCase and ungrouped imports in the new code and in the new test cases.
  - **Constitution and decisions.** There is no constitution and no register file. The four decisions and three module entries that this change adds under `.aidlc/knowledge/` describe the code as it is. `scope-status-given-in-tools` is kept: `policy.statusOf` is called only in `tools/src/tools.ts`.
  - **Tool description.** `LIST_SOURCES_DESCRIPTION` agrees with `entryOf`, `eventsEntry` and `snapshotEntry`, and names no vendor.
  - **Docs and prompts.**
    - The state table and the rows of "Fields returned by `list_sources`" in `docs/ocsf-aws-mapping.md` agree with the code and with the stored answer of `sample-incident`.
    - The prompt gains one sentence in the entry for the tool. No step or rule changes, so AC-20 holds, and the generated prompt has the same hunk.
    - `docs/ARCHITECTURE.md` says "one of 42 searches", as the benchmark in the brief does.
    - The exception is F11.
  - **Spec delta.** One `ADDED` block, which agrees with the code. `.aidlc/specs/` is unchanged on the branch. The brief reports that `aidlc spec fold --dry-run` folds 1 ADDED.
  - **Release plan.** What is released, the four differences people will notice, the rollback and the benchmark row agree with the code and the brief. The exception is F12.
  - **Interpretations.** Entries 2, 3, 4, 5, 6, 8, 9 and 12 are as F7 found them. Entry 15 is replaced by entry 17, and entry 16 is a default that fits the repository.
- **Suggestion:** None.
- **Status:** open

## F14: No findings — compliance, second pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance packs
- **Issue:** `aidlc compliance list` at HEAD shows six packs available and none installed: aspice, gdpr, gxp, iso27001, soc2 and sox. The brief carries no compliance check result. There are no controls to apply and no `code-review.md.compliance.md` to write.
- **Suggestion:** None.
- **Status:** open

## F15: No findings — security, third pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (HEAD be0a6a5, 15 commits, 65 files); the fix commit 30d5e00
- **Issue:** Checked again from the merge base against `.aidlc/guidance/secure-defaults.md`. No vulnerability and no secret was found. F1 and F9 still hold.
  - **The fix commits.** 30d5e00 changes three guides, one test file and three records. be0a6a5 changes only the findings file. No file under `tools/src/` outside `__tests__/` changed after 787bce2, so no boundary moved.
  - **Tool arguments.** `list_sources` is registered through `registerTool` with an empty shape, which `z.strictObject` makes strict. `list-sources.test.ts` shows that `{ source: "dns" }` is refused.
  - **File paths.** `presenceOf`, `load` and `loadState` in `tools/src/backends/local-bundle.ts` join the bundle folder only with the fixed names of `SOURCES` and `account-state.json`. Nothing from an argument or a record reaches a path.
  - **Error text.** `reasonOf` in `tools/src/backends/load-errors.ts` passes on only the message of an `EvidenceError`.
    - Every `EvidenceError` in the diff is built from a file name without its folder, a line or item number, a record ID that is a hash, or a key from `KIND_OF`.
    - Any other error becomes the file name, with a code only when it matches `^[A-Z][A-Z0-9_]*$`.
    - A throw in `describeSource` or in the scope callback becomes fixed text in `listSource`.
  - **Untrusted text.** Scope IDs are the only text from the evidence in an entry. `foundScopes` limits them to ten per source, and `withListedIds` to 256 characters each and 1000 per list. Keys of the snapshot that the code does not know are counted and never named.
  - **Secrets.** The whole answer leaves through `json()`. `hide-answers.test.ts` checks scope IDs, `reason` and `absentFiles`. The tokens in the tests are the fixtures that were there before.
  - **Authorization of scopes.** `policy.statusOf` is still called only in `tools/src/tools.ts`. `tools/src/list-sources.ts` imports only `./types.js`.
  - **The adapter.** `adapters/claude-code/start.sh` allows `mcp__sec_tools__*`, so the new tool needs no new permission. The script is unchanged.
  - **Network, subprocess, dependencies.** None added. The brief reports `npm audit` with 0 vulnerabilities at 714597d and unchanged packages.
  - **Residual, as in F1.** `backend` holds the bundle folder as configured. The other nine tools do the same on `main`.
- **Suggestion:** None.
- **Status:** open

## F16: No findings — adversarial, third pass [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change; `requirements.md` AC-1 to AC-22; `tasks.md` T1 to T6; findings F2, F4, F5, F6 against 315f502, and F11, F12 against 30d5e00
- **Issue:** What was checked:
  - **Resolved findings. All six stay resolved.**
    - **F2 holds.** The case in `tools/src/__tests__/list-sources-docs.test.ts` asserts the cell `<td data-l="Tool today"><code>list_sources</code></td>` and refuses `Not available` in that column. The word diff of `docs/product/manual.html` shows the old cell removed and the new one added. The case cites `code-review F2`.
    - **F4 holds.** The six texts say that `list_sources` has no `coverage` and where its counts are. Six cases cite `code-review F4`, three of them with the text of 30d5e00.
    - **F5 holds.** `requirements.md` at HEAD has one `ADDED` block and no `MODIFIED` block. Entry 17 is an `open-question` with a review mark that names a person.
    - **F6 holds.** `docs/ARCHITECTURE.md`, `code-complete.md`, `test-results.md` and `deployment-record.md` agree: three of five runs met every target, one missed the target for searches, and the figures of one were not kept.
    - **F11 holds.** README.md, `workflow/README.md` and `docs/ocsf-aws-mapping.md` now say that four tools never have `coverage`, and name them.
      - `tools/src/tools.ts` agrees. Only `evidence_search`, `evidence_aggregate`, `list_findings` and `logResult` of the three log searches add `coverage`.
      - Three cases cite `code-review F11` and refuse "Only `list_sources` never has".
      - The brief reports that they fail on the texts of 315f502 and pass now.
    - **F12 holds.** Steps 1, 4 and 5 and the checklist of `deployment-record.md` say that entry 17 was answered on 2026-12-29 without an amendment, and name 120addb and the backlog item.
      - The review mark of entry 17 is committed.
      - `git diff HEAD...origin/main` shows the item `20261229-spec-text-for-list-sources`. It names the same three sentences, and says that Rodrigo chose to merge first and correct the spec later.
      - No test can show this, as the status line says.
  - **Check results this rests on** (from the brief).
    - `npm run build` at be0a6a5 on macOS, Node 24.15.0: exit 0.
    - `npm test` at be0a6a5 on macOS: exit 0 with `--testTimeout=60000` and with the normal limit, 2368 of 2368 in 63 files.
    - Linux, Node 22.24.0, clean `npm ci` of be0a6a5: build exit 0, 2367 passed and 1 skipped.
    - `npm run benchmark` at 714597d: exit 0, loading 6.7 seconds, slowest search 0.77 seconds.
    - The trial merge with `origin/main` at 120addb had no conflict. This settles the point that F10 left unconfirmed.
  - **Read in this pass.** The source diff in full, and at HEAD the changed parts of `local-bundle.ts`, `aws-records.ts` and `tools.ts`, with `gaps.ts` in full. Every new test file and the diff of every changed test. The diff of the guides, prompts and evaluation files, the word diff of both HTML pages, and the stored answer of `demo-incident`.
  - **Not read again.** Lines 1 to 99 of the stored answer of `sample-incident`, the test helpers such as `scope-evidence.ts`, and the normalizers under `tools/src/aws/`. `npm test` compares the stored answers.
  - **Criteria.** AC-1 to AC-22 were traced again through the code and the tests. All are met. Paths followed by hand:
    - **Presence and state.** A missing file, a link to nothing, a folder in place of a file, a file or folder without permission, and one of the two files of `cloudTrail` absent or unopened. Each gives the state of the tables in `design.md`.
    - **The snapshot.** A file that is not an object, a known key that is neither a list nor an object, an item that is not an object, and unknown keys. `describeState` gives `failed` or the right counts, and `inventory_search` answers as on `main`.
    - **Empty against not known.** `eventsEntry` and `snapshotEntry` report `empty` only when every number is known and zero. `listOr` keeps `not known` as it is.
    - **The other nine tools.** `scopesField` gives the same keys in the same order as before. `FileError` keeps the message of the first error. No stored answer of another tool is in the diff.
    - **Counting at loading.** `loadRecords` reads each field with `readField` on the same record that `open()` builds later, so the counts follow the lists of the search tools.
  - **Tests that would pass with the code removed.** None found.
  - **Hunk tracing.** Every hunk of 30d5e00 traces to a finding. be0a6a5 holds only the findings file. The rest is as F3 and F10 traced it.
    - The three guides and the test: F11.
    - `deployment-record.md`, the mark of entry 17 and the last line of `code-complete.md`: F12.
  - **Small point, not a defect.** No test asserts a count other than zero for the sum of missing fields over the two files of `cloudTrail` in `load()`.
    - `missing-fields.test.ts` calls `loadLines` and `sumMissing` itself.
    - The tests through the backend have counts above zero only for sources with one file.
    - The line is right as written. I found this by reading the tests; no check result shows it.
- **Suggestion:** None.
- **Status:** open

## F17: No findings — project rules, third pass [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** `.aidlc/guidance/`, `.aidlc/context/style-guide.md`, `.aidlc/knowledge/`, the instance records, docs, prompts, tool description, spec delta and release plan
- **Issue:** What was checked:
  - **Guidance layers.** I read `index.yaml`, `secure-defaults.md`, `accessibility.md`, `api-conventions.md` and `lessons-digest.md` in this pass.
    - **secure-defaults.** See F15.
    - **accessibility.** Both HTML pages change in text only. In the drawing of `docs/product/architecture.html`, the heading, the `aria-label` and the visible label all say ten. The row of the manual keeps its `data-l` labels.
    - **api-conventions.** Written for REST endpoints. Its one rule that fits is met: `timeRange` is ISO 8601 in UTC.
    - **lessons-digest.** A stub without entries.
  - **Style guide.** 2-space indentation, camelCase and ungrouped imports in the new code and tests.
  - **Constitution and decisions.** There is no constitution and no register file. The four decisions and three module entries that this change adds describe the code as it is. `scope-status-given-in-tools` is kept.
  - **Tool description.** Each sentence of `LIST_SOURCES_DESCRIPTION` agrees with `entryOf`, `eventsEntry` and `snapshotEntry`. It names no vendor.
  - **Docs and prompts against the code.**
    - The state table and the rows of "Fields returned by `list_sources`" in `docs/ocsf-aws-mapping.md` agree with the code and with both stored answers.
    - The three guides and `docs/ARCHITECTURE.md` are right about `coverage` after 30d5e00.
    - `workflow/system-prompt.md` gains one entry and one name in the guardrail. The generated prompt has the same hunks. No step or rule changes, so AC-20 holds.
    - `evaluation/README.md` and `demo/README.md` count no tools and need no change.
  - **Spec delta.** One `ADDED` block, which agrees with the code. The brief reports that `aidlc spec fold --dry-run` folds 1 ADDED. The three outdated sentences are tracked by the backlog item on `main`.
  - **Release plan.** What is released, the four differences, the steps, the rollback and the checklist agree with the code, the brief and entry 17.
  - **Interpretations.** Entries 2, 3, 4, 5, 6, 8, 9 and 12 of `unattended-stops.md` are as F7 found them. Entry 15 is replaced by entry 17, which a person answered.
  - **Small points, not defects.**
    - **Mapping document.** The row for `missingFields` gives `none` and not `no events`, which an entry without events has. The row for `types` does not give `none`. The words explain themselves.
    - **Knowledge.** `tools/src/backends/aws-records.ts` now imports `gaps.js`. The entries have `source-list` use `evidence-gaps`, and no relationship from `aws-records` to it. The decision `list-sources-gaps-counted-at-loading` states the fact.
- **Suggestion:** None.
- **Status:** open

## F18: No findings — compliance, third pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance packs
- **Issue:** `aidlc compliance list` at HEAD shows six packs available and none installed: aspice, gdpr, gxp, iso27001, soc2 and sox. The brief carries no compliance check result. There are no controls to apply and no `code-review.md.compliance.md` to write.
- **Suggestion:** None.
- **Status:** open
