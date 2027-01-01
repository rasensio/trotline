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
