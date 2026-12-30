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
