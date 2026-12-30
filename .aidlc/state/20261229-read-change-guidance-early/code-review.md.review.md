---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (6 commits up to d2cdfab, 20 files)
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`. Nothing was found.
  - **What the change is.** One line removed from `.aidlc/guidance/index.yaml`, one test file, two knowledge entries and the instance records. No code that runs in the product changes.
  - **Trust boundaries.** The diff touches none. It adds no user input, file path built from input, subprocess, query, network call, authentication, authorization or deserialization.
  - **The test code.** `entriesFor` in `tools/src/__tests__/guidance.test.ts` reads one fixed repository file, and its argument is a string written in the test file.
  - **What agents now read.** `.aidlc/guidance/removing-a-feature.md` becomes a page every phase reads. It is unchanged from `main` and holds no instruction that reaches outside the repository.
  - **Secrets.** None in the index, the test, the knowledge entries or the records. The knowledge entries carry the author's name, as the existing entries do.
  - **Dependencies.** The diff changes no `package.json`, lock file or workflow. `npm audit` on d2cdfab reports 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F2: The AC-4 tag is on tests that do not show the page is unchanged [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/guidance.test.ts:33 (the name of the first `it.each`, commit 927923d)
- **Issue:** AC-4 says "The page itself does not change". The tag `20261229-read-change-guidance-early/AC-4` was added to the five wording tests, which pass for any page that still holds five phrases.
  - **What the tests allow.** A rewritten opening, a removed step 3 heading or a new paragraph would all pass.
  - **What does show AC-4.** `git diff main...HEAD` has no hunk for `.aidlc/guidance/removing-a-feature.md`. `test-results.md` names this diff beside the tests, so the record is accurate.
  - **Why it matters.** Anything that counts criteria by test tag reads AC-4 as covered by a test, when only the diff covers it.
- **Suggestion:** Remove the tag and leave AC-4 to the diff, as `test-results.md` already does for part of AC-5. Or mark this `accepted-risk`, because the record names the diff. No test can show a file is unchanged from another branch.
- **Status:** resolved (e7829e1). No test can show it: only the name of a test and a record changed.

## F3: Two hunks in the knowledge entries trace to no task or criterion [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/knowledge/decisions/guidance-read-on-entry.yaml (new file); .aidlc/knowledge/modules/feature-removal-guidance.yaml, the added line `metadata: {}`
- **Issue:** Neither hunk is asked for by T1 or by a criterion in `requirements.md`. Neither changes behaviour, and both are declared in the records.
  - **The decision entry.** It records decision 1 of `design.md`, and what it says is true of the index at d2cdfab. `design.md` (Summary), `code-complete.md` ("What was built"), `test-results.md` and `deployment-record.md` all name it.
  - **`metadata: {}`.** `code-complete.md` says `aidlc knowledge update` added it and that other entries have it. I did not check the other entries.
  - **Everything else traces.** The index line is AC-1. The description of `feature-removal-guidance` is AC-3. The test hunks are AC-1, AC-2 and AC-5: the helper `entriesFor` moved to file scope so that both index tests use it, and the removed helper `fields` has no remaining use.
- **Suggestion:** Mark this `accepted-risk`: both hunks are records, accurate and declared. No test can show it.
- **Status:** accepted-risk. Both hunks are accurate records that change no behaviour, and `code-complete.md` declares them. 19 entries have `metadata: {}`, this one among them.

## F4: No further findings — adversarial [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD`
- **Issue:** Each criterion was checked against the files at d2cdfab. Apart from F2 and F3, nothing was found.
  - **AC-1.** The entry of the page in `.aidlc/guidance/index.yaml` has only `file` and `name`. `.aidlc/resources/rules/always-read.md` excludes only entries with `on_demand: true`, so the rule covers the page.
  - **AC-2.** The test at line 93 compares the whole entry with `toEqual`, so `on_demand: true`, `on_demand: false` or a second entry for the page fails it. Its name no longer says on-demand. `npm test` on d2cdfab: exit 0, 3527 of 3527.
  - **AC-3.** A search of `.aidlc/knowledge/` for "on-demand", "on demand" and `on_demand` in either case finds only `guidance-read-on-entry.yaml`, which says the entry has no such field. I read the five other `guidance-*` decisions in full; none says when the page is read.
  - **AC-4.** The diff has no hunk for the page.
  - **AC-5.** The index diff removes one line. The test at line 84 fails if `mermaid-diagrams.md` loses `on_demand: true` or the page's file or name changes. It passes on the index of `main` too, which is its stated purpose.
  - **Other texts about when the page is read.** `AGENTS.md`, `CLAUDE.md`, `README.md` and `docs/` do not name the page, as `deployment-record.md` says.
  - **Records against code.** The test counts agree: 15 tests in the file after implementation, 16 after testing, 3,526 then 3,527 in the suite. `design.md` and `code-complete.md` describe the index test before the testing phase split it; `test-results.md` records the split.
  - **Release plan.** Its description of the index, the test and the two entries matches the diff. The roadmap file is still in `backlog/` on this branch; earlier instances moved theirs in the close-out commit.
  - **Not confirmed.** The byte counts (2,700 and 13,973) and the hand-run breakage tables in `code-complete.md` and `test-results.md`. No check result shows them. The outcomes in the tables follow from reading the two tests.
- **Suggestion:** None.
- **Status:** open

## F5: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD`
- **Issue:** Checked against the always-read layers of `.aidlc/guidance/index.yaml`, `.aidlc/context/style-guide.md` and the page this change makes always-read. Nothing was found.
  - **No constitution and no decision register.** `.aidlc/context/` holds only `architecture.md` and `style-guide.md`.
  - **Style guide.** The test code uses 2-space indentation and camelCase.
  - **`removing-a-feature.md`, step 1.** `requirements.md` lists the texts that say when the page is read, the knowledge entries among them, and says for each whether it changes.
  - **`removing-a-feature.md`, step 3.** The test compares the entry with an expected list, not with a word search.
  - **Earlier decision `guidance-index-entry-test`.** Kept: the tests check two entries, not the whole index.
  - **`accessibility.md` and `api-conventions.md`.** Not applicable: no interface or API changes.
  - **`lessons-digest.md`.** It has no entries yet.
- **Suggestion:** None.
- **Status:** open

## F6: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief reports that `aidlc compliance list` shows none, so there is no check result and no control to apply.
- **Suggestion:** None.
- **Status:** open

## F7: No findings — security, re-review [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (9 commits up to f0aab77, 21 files)
- **Issue:** The whole change was read again from the merge base against `.aidlc/guidance/secure-defaults.md`. Nothing was found.
  - **Since the first pass.** e7829e1 changes the name of one test and three lines of `test-results.md`. 1a2b5a9 and f0aab77 change only this findings file. None adds code that runs.
  - **Trust boundaries.** Still none touched: no user input, file path built from input, subprocess, query, secret, authentication, authorization or deserialization.
  - **The test code.** `entriesFor` reads `.aidlc/guidance/index.yaml` through a fixed path. Both of its callers pass a string written in the test file.
  - **The page every phase now reads.** `.aidlc/guidance/removing-a-feature.md` has no hunk in the diff. I read it in full: it holds no instruction to run a command, reach a network or handle a credential.
  - **Secrets.** None in any of the 21 files.
  - **Dependencies.** No `package.json`, lock file or workflow is in the diff. `npm audit` on e7829e1 found 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F8: No new findings — adversarial, re-review [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD`; commits e7829e1 and f0aab77 for the earlier findings
- **Issue:** The criteria, the hunks and the two earlier findings were checked again at f0aab77. Nothing new was found.
  - **F2 holds.** e7829e1 removes the AC-4 tag from the name of the wording tests at `tools/src/__tests__/guidance.test.ts:33`. It also corrects the three places in `test-results.md` that named those tests for AC-4: the test plan, the breakage table and the coverage block. No other record of this instance makes that claim. Its commit message cites `code-review F2`, and its status line says why no test can show it.
  - **F3 holds as accepted-risk.** The history of `.aidlc/knowledge/` shows 19 entries with a `metadata` line, `feature-removal-guidance.yaml` among them, as the status line and the brief say.
  - **Build and tests.** On e7829e1: `npm run build` exit 0, `npx tsc --noEmit` exit 0, `npm test` exit 0 with 3527 of 3527 tests in 101 files. Only this findings file changed between e7829e1 and HEAD.
  - **AC-1.** The page's entry in the index is `file` and `name` only, so `.aidlc/resources/rules/always-read.md` covers it.
  - **AC-2.** The brief's hand-run shows it: with the index of `main`, the test "is in the index once, as a layer that every phase reads" fails and the other 15 pass. The name of the test no longer says on-demand.
  - **AC-3.** In the history of `.aidlc/knowledge/`, only `feature-removal-guidance.yaml` and `guidance-read-on-entry.yaml` ever matched "on-demand" or `on_demand`. The first now says "which every phase reads on entry". The second says the entry has no such field.
  - **AC-4.** The diff has no hunk for the page.
  - **AC-5.** The index diff removes one line. The brief's second hand-run shows the test: without `on_demand: true` on `mermaid-diagrams.md`, "keeps its file and name in the index, and leaves the diagrams page on-demand" fails and the other 15 pass.
  - **Overlap in the AC-5 test.** Its first assertion is weaker than the AC-1 test, so on this branch it cannot fail alone. Only its `mermaid-diagrams.md` assertion adds a check. This is as designed, because the test is meant to pass on `main` too.
  - **Hunks.** The test-name hunk and the `test-results.md` hunks of e7829e1 trace to F2. Everything else traces as F3 and F4 say.
  - **Records.** `code-complete.md` and `design.md` describe the single index test as it was before the testing phase split it; `test-results.md` records the split. `deployment-record.md` matches the diff, and its count of 3,527 tests matches the check result.
  - **Not confirmed.** Whether `aidlc update` writes anything from the index that would now differ. No check result shows it, and running `aidlc update` and reading `git status` would settle it. The generated review skill names only `secure-defaults.md`, although other pages were already always-read, which suggests it does not.
  - **Not run.** Linux with Node 22. The pull request's "Build and test" does it, as `deployment-record.md` says.
- **Suggestion:** None.
- **Status:** open

## F9: No findings — project rules, re-review [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD`
- **Issue:** Checked again against the layers the index now makes always-read (`secure-defaults.md`, `accessibility.md`, `api-conventions.md`, `lessons-digest.md` and `removing-a-feature.md`) and `.aidlc/context/style-guide.md`. Nothing was found.
  - **No constitution and no decision register.** I looked for both; the design says the same.
  - **`removing-a-feature.md`, step 1, a corrected statement.** The F2 fix corrected every copy of the claim in one commit, as F8 says.
  - **`removing-a-feature.md`, step 1, the list.** In the history of the repository outside instance state, the page is named by the index, the test, knowledge entries, `.aidlc/guidance/lessons.md` and roadmap items. `requirements.md` accounts for each of these, as changed or as a record of its time.
  - **`removing-a-feature.md`, step 3.** Both index tests compare with an expected list.
  - **Style guide.** 2-space indentation and camelCase in the test file.
  - **Earlier decision `guidance-index-entry-test`.** Kept. Its text is still true: the tests read single entries as text.
  - **`lessons-digest.md`.** No entries.
- **Suggestion:** None.
- **Status:** open

## F10: No findings — compliance, re-review [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief for this pass reports that `aidlc compliance list` shows none, so there is no check result, no control to apply and no compliance file.
- **Suggestion:** None.
- **Status:** open
