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
