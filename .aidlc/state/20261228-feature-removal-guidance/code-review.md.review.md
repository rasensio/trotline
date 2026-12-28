---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at 0bf8e2e
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`:
  - **Trust boundaries:** the change touches none in the product. It adds one Markdown guidance file, three lines in `.aidlc/guidance/index.yaml`, one test file, three knowledge entries and this instance's records. No file under `tools/src/` outside tests, `bin/`, `adapters/`, `workflow/` or `.github/` is in the diff.
  - **File paths:** `tools/src/__tests__/guidance.test.ts:27-30` joins paths taken from the guidance text to the repository root and only checks that they exist. The text is a committed file, the test reads no content from those paths, and nothing is written or run.
  - **Subprocess and query construction, authentication, deserialization:** none in the diff.
  - **Secrets:** none in the diff. The guidance mentions "an account" with no account id, name or credential.
  - **Dependencies:** `package.json` and `package-lock.json` are not in the diff.
- **Suggestion:** None.
- **Re-review:** Read again from the merge base at db672f7; still no finding.
  - **Fix commits:** 69b228e changes one paragraph of the guidance, one assertion in the test, two knowledge files and records. d77ffca and db672f7 change only this instance's records.
  - **File paths:** the test now compares the paths with five literal names before it checks that they exist (`guidance.test.ts:27-37`), so the set it joins to the root is narrower than before. It still reads no content from them.
  - **Secrets and dependencies:** none in the diff; `package.json` and `package-lock.json` are still not in it.
  - **Check result:** `npm audit` on 69b228e, exit 0, 0 vulnerabilities.
- **Status:** open

## F2: The guidance says one source was left off the list; six were [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/guidance/removing-a-feature.md:23-24; the same text in .aidlc/state/20261228-feature-removal-guidance/design.md, "1. The guidance file"
- **Issue:** The file says `compose-prompt.sh` "builds `prompt.md` from several files, and the one left off the list held the leftover text". Checked against the repository:
  - `adapters/claude-code/compose-prompt.sh:20-29` reads seven files: `prompt-preamble.md`, `workflow/system-prompt.md`, four files under `workflow/schemas/` and `workflow/communication-guidelines.md`.
  - AC-10 in `.aidlc/state/20261227-remove-live-aws/requirements.md` named only `prompt-preamble.md` and the generated `prompt.md`.

  So six sources were left off, and one of them, `workflow/system-prompt.md`, held the text. "The one left off" tells the reader that a list with a single gap is the usual failure. The real case supports the instruction more strongly: the list named one source of seven. The sentence also does not name the file, so a reader cannot look the case up. The rest of the paragraph and line 10-11 match `code-review.md.review.md` F3 of that instance.
- **Suggestion:** Write, for example, "builds `adapters/claude-code/prompt.md` from seven files. The list named one of them, and `workflow/system-prompt.md`, which it did not name, held the leftover text." Correct the copy in `design.md` in the same commit. The file stays within AC-3. Docs-only, so no test can show it; the path test then covers the two new paths.
- **Re-review:** Confirmed against 69b228e.
  - **Fix:** `removing-a-feature.md:22-25` now reads "builds `adapters/claude-code/prompt.md` from several files. The list for live AWS named only one of them, and the leftover text was in another, `workflow/system-prompt.md`."
  - **The new claim is true:** `compose-prompt.sh:20-29` reads seven files. AC-10 of `20261227-remove-live-aws` names `prompt-preamble.md` only. F3 of that instance places the leftover text in `workflow/system-prompt.md`.
  - **Copies:** the text in `design.md` is the same, word for word, and was changed in the same commit. The old wording "left off" and the old count "317" remain only in this file's earlier blocks.
  - **Counts:** the file has 45 lines, and the fix adds eight words to 317, which gives the 325 that `design.md`, `code-complete.md` and `test-results.md` now state.
  - **No test:** the reason is valid. A test cannot show that an example is true.
- **Status:** resolved (69b228e) — `design.md` corrected in the same commit. No test can show that the example is true; it is docs only. The path test covers the two new paths.

## F3: The path test does not check `prompt.md`, and passes with one path left [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/guidance.test.ts:26-31; design.md, Risks, row 2; deployment-record.md, "What is released"
- **Issue:** The pattern at line 27 takes only text in backticks that contains a `/`. The guidance names four files; `prompt.md` (line 23) has no `/` and is never checked. The file it means is `adapters/claude-code/prompt.md`. If that file is renamed, the guidance goes stale and the test passes. The guard at line 29 needs only one path, so removing the backticks from two of the three examples also passes. `design.md` and `deployment-record.md` say the test checks "each repository path named in the text", which is wider than what it does. The guidance's own step 3 recommends the other kind of check for a case like this: compare with an expected list.
- **Suggestion:** Write the full path `adapters/claude-code/prompt.md` in the guidance (see F2), and compare `paths` with the expected list of names before checking that each exists. Cite `code-review F3` in the test. Or mark this `accepted-risk`: AC-1 does not ask for the path check at all.
- **Re-review:** Confirmed against 69b228e.
  - **Fix:** `guidance.test.ts:29-35` compares the paths with a list of five names, in the order of the text, and line 28 cites `code-review F3`. The guidance now gives `adapters/claude-code/prompt.md` in full.
  - **Test:** the brief reports the changed case against the text before the fix: 1 failed, 8 passed. With the fix, 9 passed. `npm test` on 69b228e: exit 0, 13 files, 216 tests. That run also shows that all five paths exist.
  - **Records:** `design.md` (AC-1 and Risks, row 2) was corrected in 69b228e. The Coverage row in `test-results.md` was corrected one commit later, in d77ffca; it was not wrong in between.
  - **Limit:** the comment at line 28 says a file named without its folder "is noticed". That holds for the five listed names. A sixth file added to the guidance without a `/` is still not seen by the pattern. This is the same limit the guidance itself gives for a search, and it is not a new finding.
- **Status:** resolved (69b228e) — the test compares the paths with the expected list. It failed on the text before the fix.

## F4: The Linux, audit and trial-merge rows rest on the record alone [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261228-feature-removal-guidance/test-results.md, Results, rows 2, 3 and 6; deployment-record.md, Checklist, rows 1, 2 and 4
- **Issue:** Unconfirmed: the brief says Linux with Node 22, `npm audit` and the trial merge were not run in this session, and the record cites no log or receipt. `npm ci`, `npm run build` and `npm test` in a `node:22` container from `git archive HEAD`, then `npm audit`, then the same build and test on a merge of `main` in a temporary copy, settle them. What can be checked agrees with the record:
  - **macOS:** the brief's `npm run build` and `npm test` on 0bf8e2e, exit 0, 13 files and 216 tests, match row 1.
  - **"The later commit holds only this instance's records":** `git diff --stat 05aa0d8 HEAD` lists six files, all under `.aidlc/state/20261228-feature-removal-guidance/`.
  - **18 test files after the merge:** `main` adds five `ocsf-*.test.ts` files to the branch's 13.
  - **Timing:** `phase-testing.yaml` gives the phase 123 seconds, and `5d98907` was committed 65 seconds before the phase closed. The container run and the merged run of 450 tests fit only if they ran quickly or side by side.

  Two things limit the exposure. The release plan waits for "Build and test" on the pull request, which is Linux with Node 22 (`.github/workflows/ci.yml:14, 24`). And `main` has since moved to `f147482`, which adds only `.aidlc/guidance/lessons.md`, one roadmap inbox file and one retrospective; none of them is read by a test or touched by this branch.
- **Suggestion:** Run the three commands again before the phase closes and add each command, commit and exit code to `test-results.md`, or mark this `accepted-risk` and name the pull request check as the Linux evidence. A record change, so no test can show it.
- **Re-review:** Confirmed against d77ffca, which changes only `test-results.md` and `deployment-record.md`.
  - **Record:** `test-results.md`, "Run again in review", gives each command, the commit `69b228e` and an exit code.
  - **Agrees with the brief:** macOS `npm run build` and `npm test`, exit 0, 13 files, 216 tests. `npm ci`, `npm run build` and `npm test` in `node:22-bookworm-slim` from `git archive HEAD`, exit 0 each. `npm audit`, exit 0, 0 vulnerabilities. The trial merge with `main` at `f147482`, exit 0 each, 18 files, 450 tests.
  - **No test:** the reason is valid for a record change.
  - **Left over:** the trial-merge row names a `main` that has moved again, see F9.
- **Status:** resolved (d77ffca) — all the runs were repeated on 69b228e and pass. It is a record change, so no test can show it.

## F5: `CLAUDE.md` lists every other layer in the index, but not the new one [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** CLAUDE.md:20-26; requirements.md, "Out of scope", fourth bullet; roadmap-item.md, "Cost and risk"
- **Issue:** The generated block in `CLAUDE.md` lists five guidance layers. They are exactly the five entries `index.yaml` has on `main`, and they include `mermaid-diagrams.md`, the other on-demand layer. After this change the index has six and `CLAUDE.md` still has five. `requirements.md` leaves the list out of scope because "phases find layers through the index". That is true of the always-read set (`.aidlc/resources/rules/always-read.md`). An on-demand layer is read only when a phase has a reason, and the index gives its name without the description that says when. `CLAUDE.md` is the one list every session loads, and the roadmap item names "one more file that nobody reads" as the main risk. Nothing fails: AC-2 is met as written. I could not run `aidlc update`, so I cannot say whether it adds the line by itself; if it does, the line will appear later in an unrelated commit.
- **Suggestion:** Run `aidlc update --dry-run` and see whether it proposes the line. If so, run `aidlc update` in this branch and commit the one-line change, with a stop in `unattended-stops.md` because requirements excluded it. Otherwise mark this `accepted-risk`, citing the out-of-scope bullet. Do not edit the block by hand: it sits between `aidlc:begin` and `aidlc:end` markers.
- **Re-review:** The reason holds.
  - **Scope:** `requirements.md`, "Out of scope", fourth bullet, excludes the list, and AC-2 is met as written.
  - **The dry run:** I cannot run `aidlc update`, so the "+75/-28" figure rests on the status line. If it is right, a rewrite of that size does not belong in this change, as the status says.
  - **What remains:** `CLAUDE.md` still lists five layers at db672f7. The pointer in `.aidlc/guidance/lessons.md:37` and the file's own description are what lead a reader to the new layer until `aidlc update` runs.
- **Status:** accepted-risk — `requirements.md` leaves the list in `CLAUDE.md` out of scope. `aidlc update --project-only --dry-run` would rewrite `CLAUDE.md` (+75/-28) and two other framework files, not add one line, so it does not belong in this change.

## F6: Every criterion is met and every hunk traces [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole diff against requirements.md and tasks.md
- **Issue:** Read at 0bf8e2e, with `npm run build` and `npm test` both exit 0 on that commit (13 files, 216 tests).
  - **AC-1:** the three instructions are at `removing-a-feature.md:15`, `:22`, `:31`, `:38` and `:41`. The three paths with a `/` exist. `tools/src/__tests__/ci-workflow.test.ts:94-128` does compare with an expected list, and `tools/src/__tests__/guides.test.ts:69-91` is a word search, as the file says.
  - **AC-2:** `index.yaml` gains three lines with the same field names as the `mermaid-diagrams.md` entry. The diff shows no other change to the index.
  - **AC-3:** counted by hand, the file has 44 lines and 317 words, as `design.md`, `code-complete.md` and `test-results.md` say.
  - **AC-4:** the front matter has the `name`, and the description ends "Read when a feature is removed or renamed."
  - **Tests:** there are 9 cases, as the records say. Each reads the guidance file or its index entry, so each fails with the change removed. The AC-1 phrase cases are a word search and would pass on a negated sentence; `design.md` accepts this.
  - **Hunks:** the guidance file, the index entry and the test trace to T1. The decision entry traces to step 7 of the design skill, the module and relationship entries to the knowledge graph, and the rest are this instance's records. No hunk is untraced.
  - **Record claims that hold:** `lessons.md:37` named the file before this change (rollback text). "Build and test" is the job name in `ci.yml:13`. The repository is `rasensio/trotline` (`package.json:9`). `vitest.config.ts:7` includes the test folder. The two instructions quoted in `unattended-stops.md` entries 3 and 4 match their sources word for word.
  - **Not checked:** the quotes in `unattended-stops.md` entries 1, 6 and 9, and the seven breakages listed in `code-complete.md`.
- **Suggestion:** None.
- **Re-review:** Read again from the merge base at db672f7, with `npm run build` and `npm test` both exit 0 on 69b228e (13 files, 216 tests). Only files under this instance's state directory changed after that commit.
  - **AC-1:** the instructions are now at `removing-a-feature.md:15`, `:22`, `:32`, `:39` and `:42`. The five paths exist. `ci-workflow.test.ts:94-128` and `guides.test.ts:69-91` are still what the file says they are.
  - **AC-2:** `index.yaml` still gains only the three lines.
  - **AC-3:** 45 lines and 325 words, inside 50 and 450.
  - **AC-4:** unchanged.
  - **Tests:** still 9 cases.
  - **Hunks since the first pass:** in 69b228e, the guidance paragraph and the `design.md` copy trace to F2, the test assertion and two `design.md` lines to F3, the decision and relationship entries to F7, and the counts in `code-complete.md` and `test-results.md` to F2. The `**Review:**` line added to entry 9 of `unattended-stops.md` is the autopilot watcher's mark; earlier instances carry the same line in their fix commits. d77ffca traces to F4 and F3. db672f7 changes only this file. No hunk is untraced.
  - **Record claims checked in this pass:** the quotes in `unattended-stops.md` entries 4 to 8 match `.aidlc/resources/rules/unattended.md:74` and `.aidlc/resources/rules/task-agents.md:17`. In entry 9, "where the project writes them" matches step 1 of the code-review skill. `code-complete.md` says the guidance text is the one in `design.md` word for word, and it is.
  - **Still not checked:** the quote in entry 1, the launch prompt quoted in entry 9, and the seven breakages in `code-complete.md`.
  - **One claim no longer current:** the trial merge, see F9.
- **Status:** open

## F7: One design decision is not in the knowledge graph [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/state/20261228-feature-removal-guidance/design.md, "Decisions"; .aidlc/knowledge/decisions/
- **Issue:** Step 7 of `.aidlc/skills/aidlc-design.md` says to "Persist every other accepted decision as a `decision` entity". `design.md` records three decisions and says none is project-wide. The diff adds one entity, `guidance-index-entry-test.yaml`, which covers decisions 2 and 3. Decision 1, naming real repository files as examples, has none. It is the decision a later edit is most likely to undo, by replacing the examples with general advice. The rest of the change follows the rules read:
  - **Style guide:** the test uses 2-space indentation, camelCase names and ungrouped imports, as its neighbours do.
  - **secure-defaults:** dependencies stay pinned by the unchanged lock file.
  - **accessibility, api-conventions:** do not apply; no interface or REST API changes.
  - **lessons-digest:** has no entries.
  - **Constitution and decision register:** neither file exists.
- **Suggestion:** Run `aidlc knowledge add --type decision` for decision 1, or mark this `accepted-risk`: the path test already fails if the examples are removed. A record change, so no test can show it.
- **Re-review:** Confirmed against 69b228e.
  - **Fix:** `.aidlc/knowledge/decisions/guidance-names-real-files.yaml` states decision 1 and the option it rejected, as `design.md` does. A relationship file links it to the `feature-removal-guidance` module.
  - **No test:** the reason is valid for a record change.
  - **Rules, read again:** the changed test lines keep 2-space indentation and camelCase names. `lessons-digest.md` still has no entries. There is still no `.aidlc/context/constitution.md`. The lock file is unchanged, and `npm audit` reports 0 vulnerabilities on 69b228e. No new project-rules finding.
- **Status:** resolved (69b228e) — decision 1 is now `guidance-names-real-files`. It is a record change, so no test can show it.

## F8: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance packs
- **Issue:** `aidlc compliance list`, run in this pass, shows aspice, gdpr, gxp, iso27001, soc2 and sox all "not installed". There is no control to apply and no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Re-review:** Run again in this pass with the same result: all six packs are "not installed".
- **Status:** open

## F9: The trial merge was made with a `main` that has since gained a merged pull request [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261228-feature-removal-guidance/deployment-record.md, Checklist, row 2; test-results.md, "Run again in review", row 4, and Gaps, third bullet
- **Issue:** Unconfirmed: no result shows the build and the tests on this branch merged with the current `main`. `npm ci`, `npm run build` and `npm test` on a merge of `main` at `9fdbdf5`, in a temporary clone, settle it. The brief and both records give the trial merge at `f147482`. In this worktree `main` is three commits past that:
  - **`6efc021`** merges pull request #10, `feat/20261228-update-existing-copy`. Its commit date is 10:55:51, eleven seconds before the fix commit 69b228e (10:56:02), so `main` on GitHub had already moved when the checks were repeated.
  - **`4a284ff` and `9fdbdf5`** close that instance and add its retrospective.

  `git diff --stat f147482 main` lists 27 files. Three are outside `.aidlc/state/`, `.aidlc/knowledge/` and `.aidlc/roadmap/`:
  - **`README.md`:** a new section, 29 lines.
  - **`tools/src/__tests__/guides.test.ts`:** two new cases and one renamed case. The merged suite therefore no longer has the 450 tests the records give.
  - **`.aidlc/guidance/lessons.md`:** eight new lines.

  The exposure is small. This branch changes none of those 27 files, so a conflict is unlikely. `guidance.test.ts` reads only the guidance file and its index entry. `guides.test.ts` skips `.aidlc/` and does not read the new test file's content for any pattern it would match. The guidance still describes `guides.test.ts` correctly: its word search is unchanged. The release plan, step 2, waits for "Build and test" on the pull request.
- **Suggestion:** Run the trial merge again with `main` at `9fdbdf5`, and put the command, the commit, the exit codes and the new test count in `test-results.md` and in row 2 of the checklist. Or mark this `accepted-risk` and name the pull request check as the evidence for the merged state. A record change, so no test can show it.
- **Status:** resolved (961bfb0) — the merge with `main` at `9fdbdf5` has no conflict, and the build and all 452 tests pass. It is a record change, so no test can show it.
