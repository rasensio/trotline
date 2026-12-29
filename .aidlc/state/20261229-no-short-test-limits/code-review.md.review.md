## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at 84535b0
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`. Trust boundaries the diff touches: file paths only. `testFiles` passes the `include` patterns of the repository's own `vitest.config.ts` to `globSync` with `cwd: ROOT`, and `read` joins the results to `ROOT`; no pattern or path comes from a user or the environment. `vitest.config.ts` and `tools/run-limit.mjs` are loaded with `import()` by a fixed path, as `run-tests.test.ts` already does. The test files are parsed with `noLib` and `noResolve` and never run. The diff adds no subprocess, query, network call, secret, authentication or deserialization of outside data. `package.json` and the lock file are not in the diff; `npm audit` at 84535b0 reports 0 vulnerabilities. The removed per-test limits weaken no safeguard: `RUN_LIMIT_MS = 60_000` on the started programs in `start-server.test.ts` is unchanged.
- **Suggestion:** None.
- **Status:** open

## F2: AGENTS.md promises a failure that the check gives only for the forms it can read [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** AGENTS.md:24-25; tools/src/__tests__/time-limits.ts (`report`, `numberOf`, `calledName`); .aidlc/state/20261229-no-short-test-limits/code-complete.md, "What the check does not see"
- **Issue:** `AGENTS.md` says without condition: "Do not give a test or its setup a shorter limit of its own: `npm test` fails and names the file and line." `report` returns silently whenever `numberOf` gives `undefined`, so the check passes for any limit it cannot read. `code-complete.md` lists an imported constant, a `let`, a function result and a spread. Read from the code, not run, these also pass unreported although the value stands in the same file:
  - a conditional, such as `}, process.env.CI ? 30_000 : 60_000)`;
  - an enum member, or a constant taken by destructuring;
  - element access, such as `LIMITS["short"]` or `it["only"](...)`;
  - a computed key, `{ ["timeout"]: 30_000 }`;
  - a number after a test function imported from a helper of the project that exports `test.extend(...)`. `time-limits.test.ts` ("a function that is not from Vitest") asserts that nothing is reported there, under AC-3.

  A setup function with a limit in a helper file that `include` does not match is not read either (`design.md`, Risks). None of these exists in the repository today: the three helpers that import `vitest` (`compiled-server.ts`, `search-growth.ts`, `aws-convert.ts`) import only `expect`. The requirements put unreadable limits out of scope, so no criterion fails. The claim in `AGENTS.md` and the list in `code-complete.md` are wider than the code.
- **Suggestion:** Either qualify the sentence in `AGENTS.md` ("for a limit written as a number or a constant of the same file") and complete the list in `code-complete.md`, or make the check fail closed: report an argument in a limit position that is neither a function nor an object and whose value cannot be read.
- **Status:** resolved (1e1868a) — words only, in `AGENTS.md` and `code-complete.md`, so no test can show it

## F3: The AC-5 test pins values that this change never touches, against the intent of AC-4 [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/time-limits.test.ts, "the common limit and the limit of the whole run keep their values" (the test before "compares with the common limits that it is given")
- **Issue:** The test expects `[testTimeout, hookTimeout, RUN_LIMIT_MS]` to equal `[120_000, 120_000, 420_000]`. It passes with every line of this change removed, because neither `vitest.config.ts` nor `tools/run-limit.mjs` is in the diff; the diff itself already shows AC-5. From now on a deliberate change of the common limit fails a test in the file of the check, while AC-4 says "a change there needs no change in the check". It also does not cover the third value AC-5 names, `RUN_LIMIT_MS` in `start-server.test.ts`, which `test-results.md` confirms by hand. Its one real effect is indirect: `shortLimits` reports nothing when `common[kind]` is `undefined`, because `ms < undefined` is false, so without this pin a removed `testTimeout` would make the repository check pass silently.
- **Suggestion:** Replace the pinned values with what the check needs: that `config.test.testTimeout` and `config.test.hookTimeout` are positive numbers, or make `shortLimits` throw when one is not. Otherwise mark this `accepted-risk` and say that the pin is intended.
- **Status:** resolved (1e1868a)

## F4: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change
- **Issue:** Checked the always-read layers of `.aidlc/guidance/index.yaml` (`secure-defaults`, `accessibility`, `api-conventions`, and `lessons-digest`, which has no entries), `.aidlc/context/style-guide.md`, the decision register and the conventions in `AGENTS.md`. There is no constitution. The new files use 2-space indentation, camelCase names and ungrouped imports. No user interface or API changes. The new decision `time-limits-read-from-syntax` and the module entry `test-time-limits-check` agree with `design.md` and the code, and no earlier decision conflicts; `whole-run-test-limit` still holds, with 2 minutes for a test and 7 for the run. The behaviour change comes with tests. No test compares elapsed time with a fixed number. Record claims checked against the code and the check results in the brief:
  - 48 tests in `time-limits.test.ts`, and 2,698 + 48 = 2,746, the count of `npm test` at 84535b0 (exit 0);
  - `LISTING_LIMIT_MS` and the limits at `start-server.test.ts:516` and `workflow-safeguards.test.ts:126` are gone, and nothing else changed in those two files;
  - `NO_LIMIT` has the four extra methods that `code-complete.md` names as a difference from the design;
  - `engines.node >= 22` covers `globSync`;
  - every hunk traces to T1, T2 or a phase record.

  The Linux run in `test-results.md` was not repeated in this phase; the full suite there predates the three tests added in testing, which the record states.
- **Suggestion:** None.
- **Status:** open

## F5: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief states that no compliance pack is installed, so no compliance check was run, no control was applied and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open

## F6: No findings — security, second pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at 498a4e8; the fix in 1e1868a
- **Issue:** Read the whole change again from the merge base against `.aidlc/guidance/secure-defaults.md`. The only trust boundary is still file paths. `testFiles` gives the `include` patterns of the repository's own `vitest.config.ts` to `globSync` with `cwd: ROOT`. No pattern or path comes from a user or the environment. The test files are parsed with `noLib` and `noResolve` and never run. The fix adds one guard in `shortLimits` that throws when a common limit is not a number above 0. Its message holds only the name of the setting and its value. The fix adds no subprocess, query, network call, secret, authentication or deserialization. `package.json` and the lock file are not in the diff. `npm audit` at 1e1868a reports 0 vulnerabilities. The guard makes the check fail closed where it passed silently before.
- **Suggestion:** None.
- **Status:** open

## F7: F2 and F3 are confirmed against 1e1868a [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** commit 1e1868a: `AGENTS.md:24-26`; `.aidlc/state/20261229-no-short-test-limits/code-complete.md`, "What the check does not see"; `tools/src/__tests__/time-limits.ts` (`shortLimits`, first lines); `tools/src/__tests__/time-limits.test.ts`, "fails when the configuration has no %s"
- **Issue:** **F2 is confirmed.** `AGENTS.md` now says that `npm test` "finds one that is written as a number or as a constant of the same file", which is the wording of AC-1. `code-complete.md` now lists every case that F2 names. Each was traced through `numberOf`, `constant`, `property` and `calledName`, and each returns `undefined` there:
  - a conditional, an `enum` member, and a constant taken by destructuring;
  - a name in brackets, on a value, on a test function or as an option key;
  - a test function imported from a file of the project, and a helper that is not a test file.

  The reason given for no test holds: the commit changes words only for this finding.

  **F3 is confirmed.** The test that fixed `[120_000, 120_000, 420_000]` is gone. `shortLimits` now throws `<kind> is not a number above 0` for a limit that is `undefined`, 0, negative or `NaN`. The two new tests cite `code-review F3` in the comment above them. The brief states that both failed on `time-limits.ts` from before the fix and that the other 47 passed. The counts agree: 48 - 1 + 2 = 49 in the file, and 2,746 - 1 + 2 = 2,747, the count of `npm test` at 1e1868a (exit 0). `npx tsc --noEmit` at 1e1868a is exit 0, so the test's `[kind]: undefined` compiles. The imports of the removed test are still used by the test of the repository.

  **Also checked in this pass:**
  - The guard does not reach the planted cases, which all give both limits.
  - A `testTimeout` of 0 in `vitest.config.ts` now fails the check with a clear message. Vitest reads 0 as no limit, so the stricter result is the safe one.
  - Every hunk of the fix traces to F2 or F3. Every other hunk traces to T1, T2 or a phase record, as in the first pass.
  - AC-5 is shown by the diff: `vitest.config.ts` and `tools/run-limit.mjs` are not in it, and `RUN_LIMIT_MS` in `start-server.test.ts` is untouched.
  - Linux with Node 22 was not run after the fix. `deployment-record.md` says so.
- **Suggestion:** None.
- **Status:** open

## F8: The knowledge entry of the check still has the wide claim that F2 corrected [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/knowledge/modules/test-time-limits-check.yaml, `description`
- **Issue:** The entry says that `time-limits.ts` "reports each limit of a test, group or setup function below testTimeout or hookTimeout", and names only two exceptions: "Values from another file or from a function call are not read." This is the claim F2 found in `AGENTS.md` and `code-complete.md`. Commit 1e1868a corrected those two and left this copy. A reader of the entry concludes that a conditional, an `enum` member, a destructured constant, a name in brackets and a test function imported from a project helper are reported. `code-complete.md` now says that they are not. The entry also does not say that the check fails when `vitest.config.ts` gives no `testTimeout` or `hookTimeout` above 0, which the same commit added. The file is outside `.aidlc/state/20261229-no-short-test-limits/`, so the search that step 4 of the skill requires did not reach it. No code or test depends on it.
- **Suggestion:** Reword the description: the check reports a limit written as a number or as a constant of the same file, `code-complete.md` lists what it does not read, and it fails when a common limit is missing. The file is outside the instance state directory, so a change to it means steps 6 to 9 again. Otherwise mark this `accepted-risk` and say that `code-complete.md` and `AGENTS.md` are the records to read.
- **Status:** resolved (899b71c) — words only, so no test can show it

## F9: Two records cite `code-review.md` for the runs after the fix, and that file does not exist yet [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261229-no-short-test-limits/deployment-record.md, Checklist, row "Build and tests, macOS, Node 24.15"; .aidlc/state/20261229-no-short-test-limits/test-results.md, "Changed in review", last sentence
- **Issue:** `deployment-record.md` gives "pass, 2,747 tests, `code-review.md`", and `test-results.md` says "`code-review.md` names the runs after this change." At 498a4e8 there is no `code-review.md` in the instance directory. Step 8 of the skill writes it, and what that step lists for it does not include test runs: the diff range, the model, the counts per lens and one line per finding. The number is true: `npm test` at 1e1868a is exit 0 with 78 files and 2,747 tests, as the brief states. Only the citation has nothing behind it. If `code-review.md` is written as step 8 describes, both records point to a file that does not hold the result.
- **Suggestion:** When writing `code-review.md`, add the checks: `npm run build`, `npx tsc --noEmit`, `npm test` (78 files, 2,747 tests) and `npm audit`, each with commit 1e1868a and exit code 0, on macOS with Node 24. Add that Linux with Node 22 was not run after the fix. This stays inside the instance state directory, so it needs no new test run.
- **Status:** resolved (dd4a6ce) — records only, so no test can show it

## F10: No findings — project rules, second pass [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change at 498a4e8
- **Issue:** Checked again: the always-read layers of `.aidlc/guidance/index.yaml` (`secure-defaults`, `accessibility`, `api-conventions`, and `lessons-digest`, which has no entries), `.aidlc/context/style-guide.md`, the decision register and the conventions in `AGENTS.md`. There is no constitution. The fix keeps 2-space indentation, camelCase names and ungrouped imports. The one change of behaviour in the fix, the guard in `shortLimits`, comes with two tests, as `AGENTS.md` asks ("Add or update a test with every change in behavior"). No test compares elapsed time with a fixed number. The decision `time-limits-read-from-syntax` still agrees with the code. `whole-run-test-limit` still holds: `vitest.config.ts` and `tools/run-limit.mjs` are unchanged. No user interface or API changes. The module entry of the knowledge base is covered by F8.
- **Suggestion:** None.
- **Status:** open

## F11: No findings — compliance, second pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief states that no compliance pack is installed, so no compliance check was run, no control was applied and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open

## F12: No findings — security, third pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at f7c1e6c
- **Issue:** Read the whole change again from the merge base against `.aidlc/guidance/secure-defaults.md`. The only trust boundary is still file paths. `testFiles` gives the `include` patterns of the repository's own `vitest.config.ts` (`tools/src/**/*.test.ts` and `evaluation/**/*.test.ts`) to `globSync` with `cwd: ROOT`. No pattern or path comes from a user or the environment. `vitest.config.ts` is loaded with `import()` by a fixed path. The test files are parsed with `noLib` and `noResolve`, `writeFile` of the compiler host does nothing, and no file that is read is run. The message of the guard in `shortLimits` holds only the name of the setting and its value. The diff has no subprocess, query, network call, secret, authentication or deserialization of outside data. `package.json` and the lock file are not in the diff, and `npm audit` at 899b71c reports 0 vulnerabilities. The two commits after 1e1868a that are not review bookkeeping change one knowledge entry (899b71c) and add `code-review.md` (dd4a6ce); neither holds code or a secret. `RUN_LIMIT_MS` on the programs that `start-server.test.ts` starts is unchanged.
- **Suggestion:** None.
- **Status:** open

## F13: F2, F3, F8 and F9 are confirmed, and nothing new was found [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** commits 1e1868a, 899b71c and dd4a6ce; whole change at f7c1e6c
- **Issue:** **F2 is confirmed (1e1868a).** `AGENTS.md:24-26` now says that `npm test` "finds one that is written as a number or as a constant of the same file". "What the check does not see" in `code-complete.md` lists every form that F2 names. Each was traced again through `numberOf`, `constant`, `property` and `calledName`, and each gives `undefined` there. The reason for no test holds: for this finding the commit changes words only.

  **F3 is confirmed (1e1868a).** The test that fixed `[120_000, 120_000, 420_000]` is gone. `shortLimits` throws `<kind> is not a number above 0` before it parses anything. The two tests "fails when the configuration has no %s" stand under a comment that cites `code-review F3`. Without the guard, `check("")` returns `[]` and both `toThrow` expectations fail. The brief states that both failed on `time-limits.ts` from before the fix and that the other 47 passed. `npm test` at 899b71c is exit 0 with 78 files and 2,747 tests, and `npx tsc --noEmit` at 899b71c is exit 0.

  **F8 is confirmed (899b71c).** The description in `.aidlc/knowledge/modules/test-time-limits-check.yaml` now says three things: a limit is reported "when it is written as a number or as a constant of the same file", other forms are not reported and `code-complete.md` lists them, and the check fails when a common limit is missing. The commit touches only this entry and the findings file, so the reason for no test holds.

  **F9 is confirmed (dd4a6ce).** `code-review.md` now exists. Its section "Checks on the final code" gives `npm run build`, `npx tsc --noEmit`, `npm test` (78 files, 2,747 tests) and `npm audit` at 899b71c on macOS with Node 24.15, and says that Linux with Node 22 was not run after the fixes. The row in `deployment-record.md` and the last sentence of "Changed in review" in `test-results.md` now point to a file that holds the result. The numbers agree with the check results in the brief. Records only, so the reason for no test holds.

  **Stale copies of the corrected claims.** None found in what the diff adds or changes:
  - `requirements.md` (AC-1 and the spec delta), `design.md` step 4 and the first bullet of `deployment-record.md` all carry the condition "a number or a constant of the same file".
  - `time-limits-read-from-syntax.yaml` says only that the check "reports limits below vitest.config.ts", as the reason for reading syntax; it does not claim "each".
  - "2,743 tests" and "45 new ones" in `code-complete.md`, and "2,746" in `test-results.md`, are dated to their phases; "Changed in review" gives 2,747.
  - Files outside the diff could not be searched with the commands this reviewer may run. `deployment-record.md` says that no page in `docs/` describes the time limits of tests.

  **Also read again.**
  - Every hunk traces to T1, T2, a finding (F2, F3, F8, F9) or a phase record. `start-server.test.ts` and `workflow-safeguards.test.ts` lose only limits and `LISTING_LIMIT_MS`.
  - AC-1 to AC-4 each have tests that fail with `shortLimits` or `testFiles` removed. AC-5 is shown by the diff: `vitest.config.ts` and `tools/run-limit.mjs` are not in it.
  - Read from the code, not run: a constant that refers to itself would make `numberOf` recurse without end. `tsc` refuses such a constant in the build, and the check would fail and not pass, so this is not a finding.
  - `code-review.md` says "four minor points. All four are fixed"; that still holds after this pass.
  - Linux with Node 22 was not run in this phase. `code-review.md` and `deployment-record.md` both say so.
- **Suggestion:** None.
- **Status:** open

## F14: No findings — project rules, third pass [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change at f7c1e6c
- **Issue:** Checked again: the always-read layers of `.aidlc/guidance/index.yaml` (`secure-defaults`, `accessibility`, `api-conventions`, and `lessons-digest`, which has no entries), `.aidlc/context/style-guide.md`, the decision register and the conventions in `AGENTS.md`. There is no constitution. `time-limits.ts` and `time-limits.test.ts` use 2-space indentation, camelCase names and ungrouped imports. The one change of behaviour made in review, the guard in `shortLimits`, has its two tests, as `AGENTS.md` asks ("Add or update a test with every change in behavior"). No test compares elapsed time with a fixed number. The decision `time-limits-read-from-syntax` agrees with `design.md` and the code. `whole-run-test-limit` still holds: `vitest.config.ts` gives 120,000 for `testTimeout` and `hookTimeout`, and neither it nor `tools/run-limit.mjs` is in the diff. No user interface or API changes. The module entry `test-time-limits-check` now agrees with `AGENTS.md` and `code-complete.md`. Every `resolved` finding names its commit, and each of the three with no test gives a one-line reason on its status, as step 4 of the skill requires.
- **Suggestion:** None.
- **Status:** open

## F15: No findings — compliance, third pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief states that no compliance pack is installed, so no compliance check was run, no control was applied and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open
