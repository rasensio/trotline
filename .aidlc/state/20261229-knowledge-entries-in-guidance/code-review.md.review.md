---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (6 commits up to 510670e, 19 files)
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`. Nothing was found.
  - **What the change is.** One guidance page, its test, one knowledge entry and the instance records. No code that runs in the product changes.
  - **Trust boundaries.** The diff touches none. It adds no user input, file path built from input, subprocess, query, network call, authentication, authorization or deserialization.
  - **The test code.** `tools/src/__tests__/guidance.test.ts` reads two fixed repository files. The new function `step` builds its pattern from a number typed `1 | 2` that is written in the file, not from input.
  - **Secrets.** None in the page, the test, the knowledge entry or the records. The knowledge entry carries the author's name, as the existing entries do.
  - **Dependencies.** The diff changes no `package.json`, lock file or workflow. `npm audit` on 95254a5 reports 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F2: The new knowledge entry traces to no task, and three records count the change without it [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/knowledge/decisions/guidance-corrected-statement-in-step-one.yaml (new file, commit 7898149)
- **Issue:** The file is the only hunk outside the instance records that neither T1 nor a criterion asks for. It changes no behaviour, and what it says is true of the page and of Decision 1 in `design.md`.
  - **Tracing.** `tasks.md` has one task, T1, which names the test and the page. No criterion in `requirements.md` asks for a knowledge entry. The entry comes from the design phase, as its `source` field says, and earlier instances added theirs the same way.
  - **Records that leave it out.** `design.md`, Summary, says "Two files change". The table "What was built" in `code-complete.md` lists two files. `test-results.md` calls the change "a page of guidance and its test". Only `deployment-record.md` names the entry.
  - **Not read again after the page changed, by the records.** `code-complete.md` says the five entries that `requirements.md` names were read against the new text. This sixth entry also describes the page. Its `lastVerified` (19:30:34) is before the design phase closed (19:31:04), so it was written from the design text before the page changed in 4eeae94.
  - **Why it matters here.** This change tells readers to list the knowledge entries about a feature, and its own records do not list this one.
- **Suggestion:** Add the entry to "What was built" in `code-complete.md`, with one line saying it was read against the page as built. Correct "Two files change" in `design.md` and the sentence in `test-results.md` in the same commit. Or mark this `accepted-risk`, because the entry is accurate and `deployment-record.md` names it. No test can show it: these are records.
- **Status:** resolved (826d0da). No test can show it: only records changed.

## F3: Criteria, tests and record claims checked [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** .aidlc/guidance/removing-a-feature.md, tools/src/__tests__/guidance.test.ts, the records of the instance
- **Issue:** Nothing else was found. What was checked:
  - **AC-1, AC-2, AC-4.** All three are met.
    - AC-1: line 21 of the page, in the list of step 1, names the entries in `.aidlc/knowledge/`.
    - AC-2: lines 30-31, in step 1, hold the sentence on a corrected statement.
    - AC-4: the description (line 3) and the opening (lines 8-9) both name a corrected statement.
  - **AC-3.** Both new tests read only `step(1)`, and the test for AC-1 reads only its lines that start with `- `. When its pattern does not match, `step` returns an empty text, so the tests fail instead of passing empty.
  - **AC-5.** The page has 50 lines. The test keeps both limits, 50 lines and 450 words, and `npm test` on 95254a5 exits 0. The count of 448 words is the records' own; I did not count it.
  - **AC-6.** The file name, the `name` and `.aidlc/guidance/index.yaml` are unchanged.
  - **AC-7.** The earlier phrases are all on the page, and their checks are the same apart from added tags. The step 2 test gives the same pattern to `step(2)` and expects the same text.
  - **Tests with the change removed.** Five of the fifteen would fail on the old page: the two new tests, the opening, the front matter and the list of paths. The old page has none of the new text. This was read, not run; `test-results.md` records the run.
  - **Hunks.** Every hunk in the page and the test traces to T1.
    - The two list lines joined into one, and the two paragraphs of step 2 joined, make room for AC-5; no word is dropped.
    - The function `step` replaces the expression the step 2 test had, and the new tests need it.
    - The file in F2 is the one exception.
  - **Other texts about the page.** A search of the tracked files for the page's name and for the old end of its description found only the page, its test, the six knowledge entries and historical records. `README.md`, `AGENTS.md` and `docs/` do not describe it, as `deployment-record.md` says.
  - **Knowledge entries.** The five that `requirements.md` names are still true of the new page.
  - **`deployment-record.md`.** Its claims match the code.
    - The three released files are the only ones changed outside the instance records.
    - No dependency changes.
    - "Build and test" is the job name in `.github/workflows/ci.yml`, which runs on Node 22.
    - The line quoted for the check after the merge is line 21 of the page.
  - **Check results.** `npm run build` exit 0, `npx tsc --noEmit` exit 0 and `npm test` exit 0 (2749 of 2749), all on 95254a5. Linux with Node 22 has not run.
- **Suggestion:** None.
- **Status:** open

## F4: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD`
- **Issue:** Nothing was found. What was checked:
  - **Always-read layers.** `secure-defaults.md` is covered in F1. `accessibility.md` and `api-conventions.md` do not apply: the change has no interface and no API. `lessons-digest.md` has no entries yet.
  - **`.aidlc/context/style-guide.md`.** The test keeps 2-space indentation and camelCase names (`step`, `oneLine`). `git diff main...HEAD --check` reports no whitespace error.
  - **`AGENTS.md`.** The test is in `tools/src/__tests__/` and changes with the page. It sets no time limit of its own and compares no elapsed time. No generated file, workflow safeguard or tool is touched.
  - **The page's own rule.** `requirements.md` has the list of texts that describe the page, as step 1 asks. F2 covers the one entry added after that list was written.
  - There is no constitution and no decision register.
- **Suggestion:** None.
- **Status:** open

## F5: No pack installed [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. `aidlc compliance list` shows six packs available and none installed, so there is no control to apply and no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open

## F6: No findings — security, second pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (9 commits up to 39aab19, 20 files)
- **Issue:** Read again from the merge base against `.aidlc/guidance/secure-defaults.md`. Nothing was found.
  - **Since the first pass.** Commits 826d0da and 39aab19 change four instance records and nothing else.
  - **Trust boundaries.** The diff touches none. It adds no user input, file path built from input, subprocess, query, network call, authentication, authorization or deserialization.
  - **The test code.** `tools/src/__tests__/guidance.test.ts` reads two fixed repository files. `step` builds its pattern from a number typed `1 | 2` that is written in the file.
  - **Secrets.** None in the page, the test, the knowledge entry or the records.
  - **Dependencies.** The diff changes no `package.json`, lock file or workflow. `npm audit` on 39aab19 reports 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F7: Two sentences of the deployment record still count the change without the knowledge entry [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261229-knowledge-entries-in-guidance/deployment-record.md:28 and :55
- **Issue:** Commit 826d0da corrected the claim that the change is the page and its test in `design.md`, `code-complete.md` and `test-results.md`. It did not touch `deployment-record.md`, which repeats that claim twice.
  - **Rollback, line 28.** "The page and its test go back together." The revert also removes `.aidlc/knowledge/decisions/guidance-corrected-statement-in-step-one.yaml`. The sentence exists to say what must go back together, and this entry must: left behind, it would describe a sentence the page no longer has.
  - **Outcome, line 55.** "the change extends guidance for maintainers and its test". This is the sentence that 826d0da corrected in `test-results.md`.
  - **What limits it.** Line 9 of the same file names the entry under "What is released", so the file is incomplete in these two places, not wrong as a whole. A revert of the merge commit removes the entry whatever the sentence says.
  - **Rules it rests on.** Step 4 of `.aidlc/skills/aidlc-code-review.md` asks a fix that corrects a claim to correct every copy in the instance's records in the same commit. Line 31 of the page under change asks the same.
  - **F2's status.** F2 stays `resolved`: the three records it named are corrected. It said of this file only that it names the entry, so these two sentences are new here.
- **Suggestion:** Name the entry in both sentences, for example "The page, its test and the knowledge entry go back together." Or mark this `accepted-risk`, because line 9 names the entry and the revert removes it either way. No test can show it: this is a record.
- **Status:** resolved (cac8882). No test can show it: only a record changed.

## F8: Resolved findings confirmed; criteria, tests and record claims checked again [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** .aidlc/guidance/removing-a-feature.md, tools/src/__tests__/guidance.test.ts, the records of the instance
- **Issue:** Apart from F7, nothing new was found.
  - **F2, resolved (826d0da): confirmed.** It is the only finding marked `resolved`.
    - The commit changes three files, all instance records.
    - `design.md`, Summary, now names the entry as an added file.
    - `code-complete.md` lists it under "What was built" and says it was read against the page as built.
    - `test-results.md` names it in the test plan and says no test checks it.
    - "No test can show it" holds: only records changed.
    - I read the entry against the page: lines 30-31 of step 1 hold the sentence it describes, and Decision 1 of `design.md` gives the rejection it records.
    - Its `lastVerified` is still the design-phase time (19:30:34); the later reading is recorded only in `code-complete.md`.
  - **Criteria.** AC-1 to AC-7 are met, as F3 describes.
    - AC-1: line 21 of the page. AC-2: lines 30-31. AC-4: lines 3 and 8-9.
    - AC-3: both new tests read only `step(1)`, which returns an empty text when its pattern does not match.
    - AC-5: `wc` on 39aab19 gives 50 lines and 448 words, and the test keeps 50 and 450.
    - AC-6: the file name, the `name` and the entry in `.aidlc/guidance/index.yaml` are unchanged.
    - AC-7: every earlier phrase is on the page.
  - **Tests with the change removed.** Five of the fifteen fail on the old page: the two new tests, the opening, the front matter and the list of paths. This was read, not run; `test-results.md` records the run.
  - **Hunks.** Every hunk in the page and the test traces to T1. The knowledge entry traces to Decision 1 of the design, and the records now say so.
  - **Other texts about the page.** In the tracked files, the page's name appears only in the page, its test, the index, the six knowledge entries, `lessons.md`, roadmap items and instance records. The five earlier entries are still true of the page.
  - **`origin/main`.** Its commits since the merge base do not touch the page, its test or the index, and none adds text that names the page.
  - **`deployment-record.md`.** Its other claims match the code.
    - The three released files are the only ones changed outside the instance records.
    - No dependency file changes.
    - "Build and test" is the job name in `.github/workflows/ci.yml`, on Node 22.
    - The line quoted for the check after the merge is line 21 of the page.
  - **Check results.** `npm run build` exit 0, `npx tsc --noEmit` exit 0 and `npm test` exit 0 (2749 of 2749), all on 39aab19. Linux with Node 22 has not run.
- **Suggestion:** None.
- **Status:** open

## F9: No findings — project rules, second pass [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD`
- **Issue:** Nothing new was found. What was checked:
  - **Always-read layers.** `secure-defaults.md` is covered in F6. `accessibility.md` and `api-conventions.md` do not apply: the change has no interface and no API. `lessons-digest.md` has no entries yet.
  - **`.aidlc/context/style-guide.md`.** The test keeps 2-space indentation and camelCase names. `git diff main...HEAD --check` reports no whitespace error.
  - **`AGENTS.md`.** The test is in `tools/src/__tests__/` and changes with the page. It sets no time limit of its own and compares no elapsed time. No generated file, workflow safeguard or tool is touched.
  - **The page's own rule.** F7 covers the one place where the fix for F2 did not follow it.
  - There is no constitution and no decision register.
- **Suggestion:** None.
- **Status:** open

## F10: No pack installed [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. `aidlc compliance list` still shows six packs available and none installed, so there is no control to apply and no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open

## F11: No findings — security, third pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (12 commits up to 1072249, 20 files)
- **Issue:** Read again from the merge base against `.aidlc/guidance/secure-defaults.md`. Nothing was found.
  - **Since the second pass.** Commits 75833a2, cac8882 and 1072249 change only `deployment-record.md` and `code-review.md.review.md`.
  - **Trust boundaries.** The diff touches none. It adds no user input, file path built from input, subprocess, query, network call, authentication, authorization or deserialization.
  - **The test code.** `tools/src/__tests__/guidance.test.ts` reads two fixed repository files. `step` builds its pattern from a number typed `1 | 2` that is written in the file.
  - **Secrets.** None in the page, the test, the knowledge entry or the records.
  - **Dependencies.** The diff changes no `package.json`, lock file or workflow. `npm audit` on 1072249 reports 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F12: The outcome sentence now says "the knowledge entries", where one entry was added [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261229-knowledge-entries-in-guidance/deployment-record.md:55
- **Issue:** Commit cac8882 changed the outcome to "the change extends guidance for maintainers, its test and the knowledge entries". The plural can be read as saying the change extends the existing entries, and it does not.
  - **What the change does.** It adds one entry, `.aidlc/knowledge/decisions/guidance-corrected-statement-in-step-one.yaml`, and changes none of the five earlier ones.
  - **What the other records say.** Line 9 of the same file says "one design decision". The rollback sentence on line 28, fixed in the same commit, says "the knowledge entry". `requirements.md` puts "Correcting any knowledge entry" out of scope.
  - **What limits it.** The sentence can also be read as "extends the set of entries", which is true. Nothing acts on this sentence: the release steps, rollback and checks are right.
  - **F7's status.** F7 stays `resolved`: both sentences now count the entry. The plural is new in the fix.
- **Suggestion:** Write "its test and one knowledge entry", or "and adds one knowledge entry". Or mark this `accepted-risk`, because line 9 gives the count and nothing depends on the sentence. No test can show it: this is a record.
- **Status:** resolved (addd90d). No test can show it: only a record changed.

## F13: Resolved findings F2 and F7 confirmed; criteria, tests and record claims checked again [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** .aidlc/guidance/removing-a-feature.md, tools/src/__tests__/guidance.test.ts, the records of the instance
- **Issue:** Apart from F12, nothing new was found.
  - **F2, resolved (826d0da): confirmed.**
    - The commit changes `design.md`, `code-complete.md` and `test-results.md`, and nothing else.
    - All three now name the entry.
    - "No test can show it" holds: only records changed.
  - **F7, resolved (cac8882): confirmed.**
    - The commit changes only `deployment-record.md`.
    - Line 28 now reads "The page, its test and the knowledge entry go back together."
    - Line 55 now counts the entry; F12 covers its wording.
    - "No test can show it" holds: only a record changed.
  - **Other copies of the corrected claim.** No record still describes the change as only the page and its test.
    - I read every record in the diff in full: `requirements.md`, `design.md`, `tasks.md`, `code-complete.md`, `test-results.md`, `deployment-record.md`, `roadmap-item.md`, `unattended-stops.md`, `implementation-questions.md` and the phase files.
    - This was a reading, not a word search: `git grep` is refused in this agent.
    - The table "Texts that describe the page" in `requirements.md` still lists five entries, as F4 said. It was written before the sixth existed, and `code-complete.md` records the sixth as read.
  - **Criteria.** AC-1 to AC-7 are met, as F3 and F8 describe.
    - AC-1: line 21 of the page. AC-2: lines 30-31. AC-4: lines 3 and 8-9.
    - AC-3: both new tests read only `step(1)`, which returns an empty text when its pattern does not match.
    - AC-5: the page has 50 lines, and the test keeps 50 lines and 450 words. The count of 448 words is the records' own.
    - AC-6: the file name, the `name` and the entry in `.aidlc/guidance/index.yaml` are unchanged.
    - AC-7: every earlier phrase is on the page.
  - **Tests.** The test file has 15 tests, as `test-results.md` says. Five would fail on the old page; this was read, not run.
  - **Hunks.** Every hunk in the page and the test traces to T1. The knowledge entry traces to Decision 1 of `design.md`, and the records say so.
  - **Knowledge entries.** The six entries about the page are true of it. The new entry's `lastVerified` is still the design-phase time, as F8 noted.
  - **`origin/main`.** Its commits since the merge base add lessons and seven unrelated knowledge entries. They do not touch the page, its test, the index, the six entries or `AGENTS.md`.
  - **`deployment-record.md`.** Its other claims match the code.
    - The three released files are the only ones changed outside the instance records.
    - The line quoted for the check after the merge is line 21 of the page.
  - **Check results.** All on 1072249: `npm run build` (tsc) exit 0 and `npm test` exit 0, 2749 of 2749.
    - The trial merge with origin/main 0f55f93 was made at 510670e: no conflict, build passes, 2967 of 2967 tests.
    - `git diff 510670e HEAD --stat` shows only five instance records changed since, so that result still stands for the code.
    - Linux with Node 22 has not run.
- **Suggestion:** None.
- **Status:** open

## F14: No findings — project rules, third pass [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD`
- **Issue:** Nothing new was found. What was checked:
  - **Always-read layers.** `secure-defaults.md` is covered in F11. `accessibility.md` and `api-conventions.md` do not apply: the change has no interface and no API. `lessons-digest.md` has no entries yet.
  - **`.aidlc/context/style-guide.md`.** The test keeps 2-space indentation and camelCase names. `git diff main...HEAD --check` reports no whitespace error.
  - **`AGENTS.md`.** The test is in `tools/src/__tests__/` and changes with the page. It sets no time limit of its own and compares no elapsed time. No generated file, workflow safeguard or tool is touched.
  - **The page's own rule, and step 4 of `.aidlc/skills/aidlc-code-review.md`.** The fix for F7 corrected both copies that F7 named, in one commit. No other copy is left; F12 is about the wording of one of them.
  - There is no constitution and no decision register.
- **Suggestion:** None.
- **Status:** open

## F15: No pack installed [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. `aidlc compliance list` still shows six packs available and none installed, so there is no control to apply and no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open
