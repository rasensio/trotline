---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (120addb..fda19ef, 19 files)
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`. Nothing was found.
  - **What the change is.** One guidance page, its test, two knowledge entries and the instance records. No code that runs in the product changes.
  - **Trust boundaries.** The diff touches none. It adds no user input, file path built from input, subprocess, query, network call, authentication, authorization or deserialization.
  - **The test code.** `tools/src/__tests__/guidance.test.ts` reads two fixed repository files. Its two new patterns are fixed text in the file.
  - **Secrets.** None in the page, the test, the knowledge entries or the records. The knowledge entries carry the author's name, as the existing entries do.
  - **Dependencies.** `git diff main...HEAD --stat` is empty for `package.json`, `package-lock.json`, `tools/package.json` and `.github`. `npm audit` on fda19ef exits 0 with 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F2: The check for AC-4 does not look at step 2 [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/guidance.test.ts:26-35, the `it.each` "covers a feature that changes"
- **Issue:** AC-4 says "Step 2 of the page says to look for text that describes how the feature worked before". The check looks for the sentence anywhere on the page.
  - The page meets the criterion today: the sentence is under "## 2. Read each file in full" (lines 36-37).
  - The test would still pass if the sentence moved to step 1 or step 3, or below the last step. `npm test` on fda19ef exits 0 either way.
  - The check for the opening in AC-1 (lines 37-42) does read one part of the page only, so the file already has the means.
  - AC-2 and AC-3 name no place on the page, so a check of the whole page fits them.
- **Suggestion:** Take the text between the heading "## 2." and the next "## " heading, and expect the AC-4 phrase there. Cite `code-review F2` at the test. Or accept the risk and say so: the page is short and the phrase is checked word for word.
- **Status:** resolved (3674aac)

## F3: No findings — adversarial, beyond F2 [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change, 10 commits; `requirements.md` AC-1 to AC-7; `tasks.md` T1
- **Issue:** What was checked:
  - **Check results this rests on** (from the brief).
    - `npm run build` on fda19ef, macOS, Node 24.15.0: exit 0.
    - `npm test` on fda19ef, macOS: exit 0, 58 files, 2220 tests passed.
    - Trial merge of fda19ef with `main` at 402d7f3: no conflict. Build and tests exit 0 on macOS (63 files, 2372 passed) and in arm64 Linux with Node 22.24.0 (2365 passed, 7 skipped).
    - Unconfirmed: Linux on the unmerged branch was not run again in this phase. `test-results.md` records it at 410a170. `git log --stat` shows that the four later commits touch only `.aidlc/state/20261229-changed-feature-guidance/`. The Linux run on the merged tree covers the same page and test.
    - Unconfirmed: x64 Linux was not run. "Build and test" on the pull request settles it, as step 2 of the release plan says.
  - **Criteria, read against the page.**
    - AC-1: the description (line 3) and the opening (lines 7-8) both name the four cases.
    - AC-2: lines 31-32. AC-3: lines 28-29. AC-4: lines 36-37, under step 2.
    - AC-5: the file name and `name` are unchanged, and `.aidlc/guidance/index.yaml` is not in the diff.
    - AC-6: 49 lines. I counted the words of each changed line: 78 more than the 325 before, which gives the 403 that the records state.
    - AC-7: the five instructions are on the page word for word.
  - **Tests.** The file has 13 tests. The three new phrase checks, the opening check and the front matter check fail on the old page, which has none of the new wording. The other eight pass before and after, as fits unchanged behaviour. The pattern of the opening check takes the first paragraph after the title and cannot match inside the front matter.
  - **Claims in the records.**
    - `requirements.md`: the line numbers of the old page are right, and 120addb is the parent of the first branch commit. `retrospective.md` of `20261227-typed-scopes` says at lines 12 and 94 what is quoted. F6, F19, F25 and F26 of `20261227-neutral-tools` say what is quoted.
    - The example on the page, "a search grew from one log to several", agrees with that F6: seven classes from four logs.
    - `code-complete.md` and `test-results.md`: the counts of 13, 5 and 8 tests, 49 lines and 403 words agree with the files. I could not repeat the breakages or the runs against the old page.
    - `deployment-record.md`: `## Outcome` uses the `Nothing deployed — <reason>` form that `.aidlc/skills/aidlc-deployment.md` allows before the merge. "No step needs a person" agrees with `unattended-stops.md`, which has no entry of type `open-question`.
  - **Hunk tracing.** Every hunk traces to T1 or to a lifecycle record.
    - The page: the description, the opening, the two additions to step 1 and the sentence of step 2 trace to AC-1 to AC-4. The new title traces to T1 through `design.md`, component 1. No criterion names it.
    - The test: the new checks and the tags trace to T1. The `$` at the end of the description pattern and the new `describe` title are in `design.md` and `code-complete.md`.
    - The two files under `.aidlc/knowledge/decisions/` record decisions 1 and 2 of `design.md` and agree with them.
    - No option or abstraction that nothing asks for.
  - **`main`.** It moved by 74 files. `git diff HEAD...main --stat` names neither the page, its test nor the index. It does change `adapters/claude-code/prompt.md` and `workflow/system-prompt.md`, which the page names as examples. Both still exist, and the path check passes on the merged tree.
  - **Small points, not defects.**
    - `test-results.md` says the tests were not run on the merged result. That was true when written. The runs in the brief are in no record yet.
    - The release plan does not say that `main` has moved. Step 2 waits for the check on the pull request, which runs the merged tree.
    - Step 2 of the page now says "only if it exists" where it said "only if the feature still exists". The meaning holds.
- **Suggestion:** None.
- **Status:** open

## F4: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** `.aidlc/guidance/` always-read layers, `.aidlc/context/style-guide.md`, `.aidlc/knowledge/decisions/`, `.aidlc/resources/rules/unattended.md`, the page's own rule
- **Issue:** What was checked:
  - **secure-defaults.** See F1.
  - **accessibility and api-conventions.** The change touches no user interface and no endpoint, so neither applies.
  - **lessons-digest.** It holds no entry.
  - **Style guide.** The new test code keeps 2-space indentation, camelCase and ungrouped imports. `git diff main...HEAD --check` reports no whitespace error. The project has no lint command.
  - **Constitution and decision register.** There is neither. Decisions live in `.aidlc/knowledge/decisions/`. The two new ones do not conflict with `guidance-names-real-files` or `guidance-index-entry-test`: the example paths of the page and the index check are unchanged.
  - **The page's own rule, applied to this change.** `requirements.md` lists the texts that describe the page. `git log -S` for the file name, the old description and the old title finds no other live text: only the page, its test, the index, the knowledge entries, `lessons.md` and the records of finished instances and roadmap items.
    - `.aidlc/knowledge/modules/feature-removal-guidance.yaml` describes the three steps and the test. Both remain true.
    - The finished records quote the old wording. They say what was true then, and rightly stay.
  - **Unattended rule.** `unattended-stops.md` has eight entries in the required form. Entries 2 and 8 are interpretations. The autopilot watcher kept entry 2, not a person. Entry 8 has no review mark yet. Both stay inside the roadmap item: AC-4 adds one sentence to the same page, and the project has no blog.
  - **Outside this change, for a person to see.** `CLAUDE.md` lists the on-demand layer `mermaid-diagrams` under "Guidance Layers" and does not list this page. `requirements.md` puts other ways of reaching the page out of scope, so this is no finding.
- **Suggestion:** None.
- **Status:** open

## F5: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance packs
- **Issue:** The brief says no pack is installed and carries no compliance check result. There are no controls to apply and no `code-review.md.compliance.md` to write. I ran no compliance command and rely on the brief for this.
- **Suggestion:** None.
- **Status:** open

## F6: Re-review: F2 is confirmed and nothing new was found [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (120addb..2e2bbd1, 12 commits, 20 files); fix commit 3674aac
- **Issue:** Read again from the merge base, through all four lenses in order. No new finding. Where F1, F3 and F4 give counts or commits from the first pass, the ones here are current.
  - **Check results this rests on** (from the brief, collected after the fix).
    - `npm run build` on 3674aac, macOS, Node 24.15.0: exit 0. It is also the typecheck.
    - `npm test` on 3674aac, macOS: exit 0, 58 files, 2220 passed.
    - The same in an arm64 Linux container, Node 22: exit 0, 58 files, 2219 passed, 1 skipped.
    - `npm audit`: exit 0, 0 vulnerabilities.
    - Trial merge of 3674aac with `main` at 0f959d2: no conflict. Build and tests exit 0 on macOS (67 files, 2489 passed) and arm64 Linux, Node 22 (67 files, 2482 passed, 7 skipped).
    - `git diff 3674aac HEAD` lists three files, all under `.aidlc/state/20261229-changed-feature-guidance/`. So the runs on 3674aac stand for HEAD.
    - `git log main` shows `main` at 0f959d2 in this worktree, the commit of the trial merge.
    - Unconfirmed: x64 Linux was not run. "Build and test" on the pull request settles it, as step 2 of the release plan says.
  - **Security.** Still no finding.
    - 3674aac adds one fixed pattern over one fixed repository file. It takes no input and builds no path, command or query.
    - `git diff main...HEAD --stat` is still empty for `package.json`, `package-lock.json`, `tools/package.json`, `.github`, `.aidlc/guidance/index.yaml` and `.aidlc/config.yaml`.
    - No secret is in the fix commit or in the records added since the first pass.
  - **F2, confirmed against 3674aac.**
    - **Fix:** `tools/src/__tests__/guidance.test.ts:33-39` takes the text between the heading "## 2." and the next "## " heading, and expects the AC-4 sentence there. The comment at line 34 cites `code-review F2`. The AC-4 row left the `it.each`, which now holds AC-2 and AC-3 only.
    - **The pattern, read by hand:** with the sentence moved under step 3, the captured text is the two paragraphs of step 2 without it, so the test fails. With no "## 2." heading, or no heading after it, the match is empty and the test fails too. A "### " heading inside step 2 would not end the capture.
    - **Test:** the brief reports a scratch copy with the sentence moved to the end of step 3. The old test file passes 13 of 13, and the new one fails exactly the AC-4 test. On the real page the new one passes 13 of 13. I cannot run it and rely on the brief for the run.
    - **Copies of the claim:** `design.md`, the AC-4 row and the paragraph below the table, was corrected in the same commit. The other records still hold: the file has 13 tests, five of them for AC-1 to AC-4, and "One phrase check each" in `test-results.md` is still true for AC-4.
    - **The page:** not in 3674aac. The sentence is still at lines 36-37, under step 2.
  - **Criteria, read again against the page.** AC-1 to AC-7 are met, at the lines F3 gives. The page has 49 lines.
  - **Hunks since the first pass.** None is untraced.
    - 3674aac: the test hunk and the two `design.md` lines trace to F2, and through it to AC-4 and T1.
    - 2e2bbd1: this file, the section "Repeated in review" in `test-results.md`, and the `**Review:**` line on entry 8 of `unattended-stops.md`. All are lifecycle records.
  - **Records, checked against the brief and the code.**
    - `test-results.md`, "Repeated in review": every row agrees with the check results above. It says that it replaces the earlier note that the merged result was not tested, which settles the first small point in F3.
    - Entry 8 of `unattended-stops.md` now carries the watcher's mark, which F4 noted as missing.
    - `deployment-record.md` did not change. Its checklist row for macOS and arm64 Linux is true at 3674aac.
  - **`main` at 0f959d2.** `git diff HEAD...main --stat` names neither the page, its test nor the index. It changes three files the page names as examples: `adapters/claude-code/prompt.md`, `workflow/system-prompt.md` and `tools/src/__tests__/guides.test.ts`. All three still exist, and the last is still a word search, as the page says. `main` adds no knowledge entry with the id of either new decision.
  - **Project rules.** Still no finding.
    - The new test lines keep 2-space indentation and camelCase. `git diff main...HEAD --check` prints nothing.
    - `.aidlc/guidance/lessons-digest.md` still has no entry. `.aidlc/context/constitution.md` does not exist.
    - `.aidlc/knowledge/modules/feature-removal-guidance.yaml` still describes the three steps and the test truly. Its name still says "removal" only, which is narrower than the page now, not false.
  - **Compliance.** `aidlc compliance list`, run in this pass, shows aspice, gdpr, gxp, iso27001, soc2 and sox all "not installed". There is no control to apply and no `code-review.md.compliance.md` to write. This replaces the reliance on the brief in F5.
  - **Not checked.** I could not repeat the ten breakages in `code-complete.md`, the runs against the old page, or the reason given for the seven skipped tests on Linux.
- **Suggestion:** None.
- **Status:** open
