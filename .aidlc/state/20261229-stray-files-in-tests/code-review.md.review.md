---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (0d43caa to f535357)
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`. The change touches test code only: `tools/src/__tests__/stray-files.ts`, its test, and one filter call in each of `workflow-safeguards.test.ts`, `generated-prompts.test.ts` and `evaluation/__tests__/reference-results.test.ts`. The one trust boundary it touches is file paths: each list comes from `readdirSync` on a fixed folder of the repository or on a folder that the test made with `mkdtempSync`. No path comes from user input, and `withoutStrayFiles` reads no file. There is no subprocess, query, secret, sign-in, authorization or deserialization in the diff. `package.json` and the lock file are unchanged; the brief reports `npm audit` with 0 vulnerabilities (exit code not captured). No check is removed: each test expects the same as before, apart from the one exact name. The diff holds no secret.
- **Suggestion:** None.
- **Status:** open

## F2: No automatic test fails when one of the three tests loses the filter, and the design's reason does not hold for AC-3 [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/stray-files.test.ts:6; evaluation/__tests__/reference-results.test.ts:283-290 and :409-419; design.md, "Decisions", 3
- **Issue:** The test at `stray-files.test.ts:6` cites AC-1, AC-2 and AC-3, but it checks only the function. With the three `withoutStrayFiles(...)` calls taken out again, it still passes, and so does the whole suite on a clean checkout and in CI: `npm test` on bd88321, exit code 0, 4029 of 4029, ran with no `.DS_Store` in the folders. So AC-1 to AC-3 rest only on the manual trials in `code-complete.md` and `test-results.md`, which no check result in the brief repeats. From reading the code, the three calls are right. The records name this gap, and `design.md` Decision 3 gives the reason: an automatic check "would have to copy the project and start the three test files again inside a test". That is not so for AC-3. "writes the same files again and removes leftover ones" already writes into a temporary folder (`:410-413`), and `updateReferenceResults` removes only what `compare` calls unexpected, which are `.json` files (`evaluation/update-reference-results.ts:28-30`, `evaluation/reference-results.ts:113`). A `.DS_Store` written into that temporary folder and into its `demo-incident/` would stay there, and the comparison at `:415` would fail without the filter in `filesIn`. That writes nothing to the three real folders, so the data-safety requirement allows it. The effect of the gap is small: a lost filter makes the test fail again on a Mac, and hides nothing.
- **Suggestion:** In that test, write an empty `.DS_Store` into `folder` and into `folder/demo-incident/` before the comparison, and cite `20261229-stray-files-in-tests/AC-3` there. For AC-1 and AC-2, either accept the risk with the reason that `design.md` gives, or correct the citation at `stray-files.test.ts:6` to say that it covers the function. If the test is added, correct Decision 3 in `design.md` and the sentence "No automatic test shows that the three tests use the filter" in `code-complete.md` and `test-results.md` in the same commit.
- **Status:** resolved (bbc6324) — the reference results test now puts a `.DS_Store` into its temporary folder. For AC-1 and AC-2 the gap is accepted: those tests list fixed folders of the repository, as `design.md` decision 3 says, and a lost filter hides nothing.

## F3: Hunks traced and record claims checked [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change; `design.md`, `code-complete.md`, `test-results.md`, `deployment-record.md`, `unattended-stops.md`
- **Issue:** Every code hunk traces to T1: the new function and its test, and an import plus one filter in each of the three tests. The two knowledge entries and the files in the instance's state directory are lifecycle records. No hunk is untraced, and there is no new option or abstraction beyond the function that T1 names.

  Edge cases read:
  - The function compares `basename` with the exact text, so `a.DS_Store`, `.DS_Store.md`, `.ds_store` and `.hidden` stay (AC-4), and the order stays.
  - In `filesIn`, a folder named `.DS_Store` was already left out by `isFile`; files inside such a folder stay.
  - The other uses of `filesIn` (`:316`, `:333`, `:395`, `:441`) lose nothing that they must report: the code under test neither writes nor removes a file of that name.
  - `tsc` compiles the new file to `dist/` beside `imports.ts`; `npx tsc --noEmit` on bd88321, exit code 0.

  Record claims that agree with the code or with the check results:
  - 4027 tests before and 4029 after: two tests were added.
  - The other uses of `filesIn` are as `design.md` describes them.
  - The job is named "Build and test" in `.github/workflows/ci.yml`, and `package.json` names the repository `rasensio/trotline`.
  - `README.md`, `CONTRIBUTING.md`, `AGENTS.md` and `docs/` do not contain `DS_Store` or "stray file".
  - Two more failures in `neutral-workflow.test.ts` with `other.md` in `workflow/schemas/` fit its "are read in full" and "holds every reference file that it names" tests.
  - The counts in the trial tables add up: 4024 + 3, 4026 + 3, and 126 + 9 for the 135 tests of the four files.

  Not confirmed by any result in the brief:
  - the trials with real files;
  - the Linux run (4028 passed, 1 skipped), which would be settled by `npm test` in the container or by "Build and test" on the pull request;
  - the exit codes of `npm run build` and `npm audit`, which were not captured.
- **Suggestion:** None. "Build and test" on the pull request settles the Linux result.
- **Status:** open

## F4: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change
- **Issue:** Checked against the always-read guidance: `secure-defaults.md`, `accessibility.md`, `api-conventions.md`, `removing-a-feature.md`, and `lessons-digest.md`, which has no entries yet. Also checked against `.aidlc/context/style-guide.md`, `.aidlc/decisions/decision-register.md` and the knowledge decisions. There is no constitution.
  - Style: 2-space indentation, camelCase, and the header comment "Only tests use this", as in `imports.ts`.
  - Decision register: ADR-0001 is not touched, and the change adds no dependency, service or one-way door, so no new entry is due. `design.md` says the same.
  - Knowledge: the new entry `tests-skip-only-ds-store` agrees with the code.
  - Accessibility and API conventions: the change has no user interface and no API.
  - Removing a feature: no feature is removed or renamed, and no statement in the docs or prompts changes.
- **Suggestion:** None.
- **Status:** open

## F5: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief reports that `aidlc compliance list` shows none, so no control was applied and there is no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open

## F6: No findings — security, re-review [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (0d43caa to 31a0f1d)
- **Issue:** Read the whole change again against `.aidlc/guidance/secure-defaults.md`. Still only test code and lifecycle records change; no product file, `package.json`, lock file or workflow file is in the diff, and `evaluation/reference-results/` is untouched.

  The one trust boundary is still file paths. The fix commit bbc6324 adds one write: two empty `.DS_Store` files at fixed names (`evaluation/__tests__/reference-results.test.ts:415`). Both go into the folder that the test made with `mkdtempSync`, and the `finally` block removes that folder. Nothing is written to the three real folders, so the data-safety requirement holds. No path comes from user input.

  There is no subprocess, query, secret, sign-in, authorization or deserialization in the diff, and the diff holds no secret. `npm audit` on bbc6324: exit code 0, 0 vulnerabilities. That settles the exit code F1 lacked.
- **Suggestion:** None.
- **Status:** open

## F7: F2 confirmed against bbc6324; hunks traced and record claims checked again [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change; bbc6324; `design.md`, `code-complete.md`, `test-results.md`, `deployment-record.md`, `unattended-stops.md`
- **Issue:** **F2 stays resolved.**
  - The commit does what the finding asked: `reference-results.test.ts:415` writes `.DS_Store` into the temporary folder and into its `demo-incident/` before the comparison at `:417`.
  - The test cites the finding and the criterion: the comment at `:408` says "code-review F2 of 20261229-stray-files-in-tests" and the title at `:409` names `20261229-stray-files-in-tests/AC-3`.
  - The test fails without the code it guards: on a copy of bbc6324 with the `withoutStrayFiles` call removed from `filesIn`, `npx vitest run evaluation/__tests__/reference-results.test.ts` gave exit code 1, with this test the only failure of 102. On bbc6324 itself, `npm test` gave exit code 0, 4029 of 4029.
  - The nested file is needed: it covers "or a folder inside it" in AC-3, and it would catch a filter that compared the whole path instead of the last part.
  - The same commit corrects every copy of the claim: `design.md` line 63 and Decision 3, `code-complete.md` line 29 and `test-results.md` lines 9, 12 and 42. `deployment-record.md`, `requirements.md`, `roadmap-item.md` and the two knowledge entries do not repeat it.
  - For AC-1 and AC-2 the status accepts the gap with the design's reason. That is one of the two options the finding offered, and it is allowed for a `minor` finding.

  **Hunks.** Every code hunk still traces to T1, and the one new hunk (`reference-results.test.ts:408-415`) traces to F2. The test count stays 4029 because F2 extended a test and added none. No hunk is untraced, and nothing is deleted or renamed apart from the test title, which gained the AC-3 citation.

  One record hunk in bbc6324 is not about F2: `unattended-stops.md:18`, "**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)". It is a lifecycle record and changes no behaviour. It says itself that no person approved the reading of AC-3 in stop 2, and nothing on disk shows otherwise.

  **Edge cases read again.**
  - `updateReferenceResults` removes only what `compare` calls unexpected, which are `.json` files (`evaluation/reference-results.ts:113`), so the two stray files are still there at the comparison and the test really uses the filter.
  - The filter sits on both sides of the comparison. A real `.DS_Store` in `evaluation/reference-results/` is therefore skipped too: on a copy of bbc6324 with the five `.DS_Store` files in the real folders, `npx vitest run` on the three changed test files and `stray-files.test.ts` gave exit code 0, 135 of 135.
  - The other uses of `filesIn` (`:316`, `:333`, `:395`, `:443`) are as F3 found them.

  **Record claims.** Those F3 listed still agree with the code. The check results now also confirm the `.DS_Store` trial with real files (above), `npm run build && npx tsc --noEmit` (exit code 0 on bbc6324) and `npm audit` (exit code 0).

  One sentence is less exact since the fix: `code-complete.md:28` says of the three changed tests "Each only filters the list it makes", while the reference results test now also writes two files into its temporary folder. The next bullet in that file says so, so this is not a finding.

  **Not confirmed by any result in the brief:** the trials with other unexpected files (`a.DS_Store`, `.hidden`, `other.md`, a second adapter, a leftover result) on the three real tests. For AC-4 the automatic evidence is `stray-files.test.ts:10-21`, and the three tests compare as before. The Linux run is F8.
- **Suggestion:** None.
- **Status:** open

## F8: The test changed in review has not been run on Linux [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/__tests__/reference-results.test.ts:415; test-results.md:3 and :21; deployment-record.md:40
- **Issue:** Unconfirmed: the brief has no Linux result for bbc6324. `npm test` in the Linux container on bbc6324, or "Build and test" on the pull request, settles it.

  `test-results.md` says "The criteria are tested, on macOS and Linux" and reports 4028 passed and 1 skipped in the container. That run was before bbc6324, which changed the one test that now checks AC-3 automatically. `deployment-record.md:40` repeats the Linux result, under "State when this plan was written". So the compatibility requirement ("the tests give the same result on macOS and on Linux, where CI runs") rests on a run of older test code.

  From reading, nothing in the new line depends on the system: it writes two empty files with `writeFileSync` and `join` into a temporary folder, and `basename` splits on the same separator that `readdirSync` returns. The risk is small, and step 3 of the release plan waits for "Build and test" before the merge.
- **Suggestion:** Either run `npm test` in the Linux container on the current commit and add the result to `test-results.md`, or mark this `accepted-risk` with the reason that "Build and test" runs on Linux before the merge. In both cases, say in `test-results.md:21` that the Linux run was before the review's change to the test.
- **Status:** resolved (a7068c7) — `npm test` passed in a Linux container on the code of bbc6324, and the records say so. No test can show this: only records changed.

## F9: No findings — project rules, re-review [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change
- **Issue:** Checked again against the always-read guidance in `.aidlc/guidance/index.yaml`: `secure-defaults.md`, `accessibility.md`, `api-conventions.md`, `removing-a-feature.md`, and `lessons-digest.md`, which has no entries. Also against `.aidlc/context/style-guide.md`, `.aidlc/decisions/decision-register.md` and the entries in `.aidlc/knowledge/decisions/`. There is no constitution.
  - Style: the new line in bbc6324 has 2-space indentation and camelCase names, and the citation is in the form the file already uses (`// ... code-review F3` at `:423`).
  - Decision register: ADR-0001 is not touched. The change adds no dependency, service or one-way door, so no entry is due.
  - Knowledge: `tests-skip-only-ds-store` and the module entry `stray-files-in-tests` agree with the code after the fix. The fix follows the project's own practice of testing in a temporary folder instead of the real one (`stale-prompt-test-in-copy`, `script-tests-in-compiled-copy`).
  - Removing a feature, "When a statement about a feature is corrected, also after a review finding, look for every other file that repeats it": the corrected claim was changed in every record that held it, in the same commit (F7).
  - Review skill, step 4: F2 names its commit, and the commit's test cites `code-review F2`.
  - Accessibility and API conventions: no user interface and no API.
- **Suggestion:** None.
- **Status:** open

## F10: No findings — compliance, re-review [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief reports that `aidlc compliance list` shows none, so no control was applied and there is no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open
