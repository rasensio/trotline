---
artifact: code-review.md
reviewer: aidlc-reviewer
---

Whole-change review, first pass. Range: `git diff main...HEAD`, HEAD `c88782a`, 41 files.
Check results from the brief: `npx tsc --noEmit`, `npm run build`, `npm test` (69 files, 2,495 tests) and `npm audit`, each on `92c8868` with exit 0. `c88782a` changes only `deployment-record.md`. Linux with Node 22 was not run.

Re-review, second pass. Range: `git diff main...HEAD`, HEAD `b0fb2eb`, 42 files, read again from the merge base. The fix commit is `6883aac`; `b0fb2eb` changes only the instance state directory.
Check results from the brief, each on `6883aac`: `npm run build` exit 0, `npx tsc --noEmit` exit 0, `npm audit` exit 0 with 0 vulnerabilities, and `npm test` five times in a row, each exit 0 with 69 files and 2,497 tests, at a load average of 39 to 143. Linux with Node 22 was not run. `verify.command` is not set, so there is no receipt. No compliance pack is installed.
The findings of this pass start at F11. No new finding is `critical` or `major`.

Re-review, third pass. Range: `git diff main...HEAD`, HEAD `00d825f`, 42 files, read again from the merge base. The fix commits are `6883aac` and `0c83a55`; `00d825f` changes only the instance state directory.
Check results from the brief, each on `0c83a55`: `npm run build` exit 0, `npx tsc --noEmit` exit 0, `npm audit` exit 0 with 0 vulnerabilities, and `npm test` five times in a row, each exit 0 with 2,498 tests, at a load average of 39 to 295, with no process left afterwards. A trial merge with `main` at `161bcd8` had no conflict, and its build and `npm test` exit 0 with 2,502 tests. Linux with Node 22 was not run. `verify.command` is not set, so there is no receipt. No compliance pack is installed.
The findings of this pass start at F17. No new finding is `critical` or `major`. F13 is set back to `open`: its fix has neither a test that cites it nor a line saying why none applies (F19).

Re-review, fourth pass. Range: `git diff main...HEAD`, HEAD `3a1df53`, 42 files, read again from the merge base. The fix commits are `6883aac`, `0c83a55` and `746e53f`; `3a1df53` changes only the instance state directory.
Check results from the brief, each on `746e53f`: `npm run build` exit 0, `npx tsc --noEmit` exit 0, `npm audit` exit 0 with 0 vulnerabilities, and one full `npm test`, exit 0 with 69 files and 2,499 tests in 39 seconds, at a load average of 13 to 55. The five runs in a row under load are those on `0c83a55`, each exit 0 with 2,498 tests, at a load average of 39 to 295; `746e53f` changes no logic of the script after that. A trial merge of `746e53f` with `main` at `161bcd8` had no conflict, and its build and `npm test` exit 0 with 2,503 tests. Linux with Node 22 was not run. `verify.command` is not set, so there is no receipt. No compliance pack is installed.
The findings of this pass start at F23. No new finding is `critical` or `major`. F13, F19 and F20 stay `resolved`. F25 and F26 are new and `minor`.

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** tools/run-tests.mjs, tools/run-limit.mjs, tools/src/__tests__/run-tests.test.ts, package.json
- **Issue:** Nothing to report. Trust boundaries the diff touches, checked against `secure-defaults.md`:
  - **Subprocess construction:** `run-tests.mjs` starts `process.execPath` with an argument list and no shell. The Vitest path is resolved from the script's own location, not from the working directory or `PATH`. The script's arguments go to Vitest as list items.
  - **Environment input:** `TEST_RUN_LIMIT_MS` is accepted only when it matches `^\d+$` and lies between 1 and the fixed limit, so it can shorten the limit and never remove it. A test covers the wrong and the longer values.
  - **Signals:** signals go only to the process group that the script created. `ESRCH` and `EPERM` are handled, and any other error is thrown.
  - **File paths:** the tests write only into folders from `mkdtempSync` and remove them. The path written into the generated test file passes through `JSON.stringify`.
  - **Secrets:** the diff adds none; the two search tests keep using the existing placeholder values from `secret-examples.ts`.
  - **Dependencies:** no package added or changed; `npm audit` on `92c8868` exit 0.
  - **Protection kept:** the check on hostile text keeps its bound of 2 seconds at the full length, now in processor time, and adds the growth check.
  - **Not touched:** authentication, authorization, deserialization of outside data, queries and network access.
- **Suggestion:** None.
- **Status:** open

## F2: Two tests of the script depend on a 15-second wall-clock limit they do not need [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/run-tests.test.ts:18 and :45 (`SHORT_RUN_LIMIT_MS`, `startRun`)
- **Issue:** `startRun` gives all three child runs the same `TEST_RUN_LIMIT_MS` of 15 seconds. Only the looping test has to reach that limit. The other two fail when the child Vitest needs more than 15 seconds:
  - "fails at its own limit when it waits" must start Vitest, run for 1 second and report inside 15 seconds, or its output contains the run-limit message that it asserts is absent.
  - "is stopped with the script" waits for the pid file with the same 15 seconds.

  This is a fixed limit on time that passed, in the change that removes such limits, and `AGENTS.md` now tells authors to avoid them. `test-results.md` records it as a known limit. It passed at a load of up to 234 on `8671b9d` and in `npm test` on `92c8868` (exit 0), so nothing fails today. Unconfirmed on Linux with Node 22, where three child runs start beside the whole suite on fewer cores; "Build and test" on the pull request settles it.
- **Suggestion:** Give `startRun` the limit as a parameter. Keep 15 seconds for the looping test, and give the waiting and Ctrl-C tests a limit just below `testTimeout`, since neither waits for it. The run gets no slower.
- **Status:** resolved (6883aac)

## F3: The 2-second bound of the growth check would pass every test with the line removed [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/search-growth.ts:40; tools/src/__tests__/search-growth.test.ts
- **Issue:** `expect(ms, ...).toBeLessThan(MOST_MS)` is the only check that catches a search that grows in step with its text but is slow everywhere, for example 130 ms at 62,500 characters and 2.1 seconds at 1,000,000. No test fails when the line is deleted. "fails when only the full length is slow" uses 500 ms, which the growth check at line 39 rejects first. The titles in `hide-json.test.ts` and `hide-text.test.ts` still promise "within two seconds", and `design.md` keeps the bound for that reason.
- **Suggestion:** Add a case to `search-growth.test.ts` whose search uses processor time in proportion to the length and passes 2 seconds at the full length, with the 2-second failure message expected. The existing `work()` helper can do it.
- **Status:** resolved (6883aac)

## F4: After Ctrl-C, a nested run gets the same pause as the outer run, not a shorter one [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/run-tests.mjs:13-17 (`SIGNAL_PAUSE_MS`) and the `stop()` function
- **Issue:** The comment says an inner `npm test` "has to stop its own process group before the outer run stops it", and gives that as the reason the pause is shorter than `STOP_PAUSE_MS`. That holds when the run limit is reached: the outer run waits 5 seconds and the inner one 1.

  It does not hold for SIGINT, SIGTERM and SIGHUP. Both runs then use `SIGNAL_PAUSE_MS`, and the inner one starts its second slightly later, because the signal is passed on to it. If the inner Vitest group has not ended after 1 second, the outer run sends SIGKILL to the inner script before that script sends SIGKILL to its own group. The inner group is detached, so the outer group signal never reaches it, and its processes stay.

  `run-tests.test.ts` keeps three nested runs alive for about 15 of the run's 16 seconds, two of them with a looping test, so Ctrl-C during `npm test` usually arrives in this state. Whether anything survives depends on whether the first signal alone ends every inner process within 1 second, which I could not run. The test "is stopped with the script" covers one level only.
- **Suggestion:** Make the order hold on the signal path too. For example, set a marker in the environment of the Vitest that the script starts, and let a run that sees the marker use a shorter pause than its parent. Or correct the comment and `unattended-stops.md` entry 8 to say that the order is guaranteed only at the run limit.
- **Status:** resolved (6883aac)

## F5: Stopping `npm test` by force no longer stops Vitest, and the risk is recorded too mildly [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/run-tests.mjs:24 (`detached: true`); design.md, "Risks", third row
- **Issue:** Before this change, Vitest ran in the process group of `npm test`, so SIGKILL to that group ended Vitest and its workers. Now Vitest has its own group, and the group is signalled only by the script. When the script is ended with SIGKILL, alone or with its group, nothing signals Vitest and the run limit dies with the script. A tool that enforces its own timeout on a command, the kind of caller the second user story names, can end the script that way.

  `design.md` lists this risk and limits it with "The limit of each test still ends a waiting test". That leaves out the case the instance exists for: a looping test then runs with no limit at all, on a laptop for ever. A normal run goes on to its end with nobody reading it, and adds to the load.

  AC-2 does not require this case, and SIGTERM, SIGINT and SIGHUP are handled, so this is a recorded trade-off, not a broken criterion.
- **Suggestion:** State the trade-off in full in the "Risks" row: SIGKILL of the script leaves the run without a whole-run limit, and before the change a group SIGKILL ended it. Accept it there, or let the started process notice that the script is gone, for example with a small preload that ends its process when the parent id changes.
- **Status:** resolved (6883aac) — records only: the risk is stated in full in `design.md` and accepted there, so no test applies

## F6: Two records give different counts for the same AC-3 trial [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** code-complete.md, "Other checks", "A slow search is noticed (AC-3)"; test-results.md, "AC-3: a slow search"
- **Issue:** `code-complete.md` says "72 tests failed, in both files" when a quadratic search was added to `hideInText` and `hideInJson`. `test-results.md` says of the same trial "All 76 tests that search a planted text failed: 69 in `hide-text.test.ts` and 7 in `hide-json.test.ts`". The code agrees with 76: `hide-text.test.ts` has 58 pieces in `NEAR` and 11 in `SHARED`, and `hide-json.test.ts` has 7 tests under "hostile JSON". Neither record says that the two trials differed, so 72 reads as either a miscount or as four planted texts that the first slow search did not catch.
- **Suggestion:** Correct `code-complete.md`, or add one line saying what differed in its trial and which four tests passed. Search the other records of the instance for the same number in the same commit. No test can show a docs-only fix.
- **Status:** resolved (6883aac) — records only, so no test applies

## F7: No untraced hunk — adversarial [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole diff
- **Issue:** Every hunk traces to a task in `tasks.md`. Three additions go beyond the design, and `code-complete.md` records each under "Differences from the design":
  - `tools/run-limit.mjs` as a file of its own (T1).
  - The Ctrl-C test (T1).
  - The test for a search that is slow only at the full length (T3).

  The traced hunks: `run-tests.mjs`, `run-limit.mjs`, `run-tests.test.ts`, `package.json` and the `ci-workflow.test.ts` line to T1; `vitest.config.ts`, the limits removed from eight test files and `RUN_LIMIT_MS` to T2; `search-growth.ts`, its test and the two search test files to T3, with `pool: "forks"` as the design says; `AGENTS.md` to T4; the records to T5.

  Claims checked against the code and found correct:
  - **Same texts at full length (AC-4):** each text function gives the old text at 1,000,000 characters, including the products with 0.4, 0.2, 0.035 and 0.015, and the titles are unchanged.
  - **Test counts:** ten new tests, 7 in `run-tests.test.ts` and 3 in `search-growth.test.ts`, give 2,495 from 2,485; eight at the end of implementation gives 2,493.
  - **Limits:** no remaining per-test limit in the test folders is below the common one, and 420 plus 5 seconds is below 8 minutes.
  - **Detached programs:** no test starts one, so none can leave the group.
  - **Old limits:** `deployment-record.md` names them correctly after `c88782a`.

  The performance requirement, 10 seconds on an idle machine, has no idle measurement: `code-complete.md` compares at a load of 8 to 26 and the brief gives 16 seconds at a load of 33 to 86. Both are inside the bound under worse conditions.
- **Suggestion:** None.
- **Status:** open

## F8: The design says no decision belongs in the register, and the same change adds two [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** design.md, "Decisions", last sentence; .aidlc/knowledge/decisions/whole-run-test-limit.yaml; .aidlc/knowledge/decisions/secret-search-growth-check.yaml
- **Issue:** `design.md` ends its decisions with "None of these binds the whole project in the sense of the decision register". The branch adds two entries to that register for decisions 1 and 4. They differ from the entries beside them: `source: agent-inferred` where others such as `ci-workflow-guard-test.yaml` name the `design.md` they come from, and descriptions that begin "Planned in", which is out of date now that both are built and tested.
- **Suggestion:** Make the two agree. Either drop the sentence from `design.md`, set `source` to `.aidlc/state/20261229-tests-on-a-busy-machine/design.md` and reword "Planned in", or remove the two entries with their `custom:decided-by` relationships. No test can show a records-only fix.
- **Status:** resolved (6883aac) — records only, so no test applies

## F9: No other findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole diff
- **Issue:** Apart from F8, nothing to report. Checked:
  - **Style guide:** 2-space indentation, camelCase names, with upper-case constants as elsewhere in the tests.
  - **`AGENTS.md`:** tests are Vitest files in `tools/src/__tests__/`, and each change in behaviour has a test.
  - **Guidance layers:** `accessibility` and `api-conventions` do not apply, since there is no interface or API change and the new message is plain text. `lessons-digest` has no entries.
  - **Decision register:** `ci-workflow-guard-test` is kept, because the guard test now also reads `tools/run-tests.mjs` for `passWithNoTests` and `.github/workflows/ci.yml` is unchanged.
  - **Constitution:** there is none.
  - **Docs:** no tracked document outside the instance state still names `vitest run` as the test command.
- **Suggestion:** None.
- **Status:** open

## F10: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** none
- **Issue:** No compliance pack is installed, so no compliance check was run and there is no control to apply to this change.
- **Suggestion:** None.
- **Status:** open

## F11: No findings in the second pass — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** tools/run-limit.mjs (`runDepth`, `signalPause`); tools/run-tests.mjs (`env` of the started Vitest); tools/src/__tests__/run-tests.test.ts (the nested test)
- **Issue:** Nothing to report. The whole change was read again against `secure-defaults.md`, and F1 still holds. What `6883aac` adds:
  - **Environment input:** `TEST_RUN_DEPTH` is accepted only when it matches `^\d$`, and any other value counts as 0. It only chooses a pause between 1 second and about 2 ms before SIGKILL. No value removes the SIGKILL or the run limit.
  - **Subprocess construction:** Vitest still starts from `process.execPath` with an argument list and no shell. Its environment is the script's own plus the counter, so nothing new reaches it.
  - **Generated test code:** the nested test writes the script path and the spawn options into a generated file through `JSON.stringify`. Both come from `ROOT` and `mkdtempSync`, not from outside input.
  - **Signals:** unchanged. They go only to the group the script created.
  - **Secrets and dependencies:** the commit adds no secret and no package. `npm audit` on `6883aac`: exit 0, 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F12: The resolved findings are confirmed against `6883aac`, and no hunk is untraced [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** `git diff 6883aac~1 6883aac`; whole diff
- **Issue:** Each `resolved` finding was checked against the commit and its test. All six stay `resolved`.
  - **F2:** `startRun` takes the limit as a parameter. Only the looping test keeps 15 seconds. The waiting and Ctrl-C tests use 100 seconds, which with the 5-second pause is below the 120 seconds of a test. No new test is needed: the change is to the tests themselves, and `npm test` on `6883aac` exit 0 covers them.
  - **F3:** the new test cites `code-review F3`. By the arithmetic of `expectSteadySearch` it passes both growth checks (about 8, 131 and 2,100 ms) and fails only at `MOST_MS`. Its pattern excludes the growth message. The brief confirms that it fails with the `MOST_MS` line deleted.
  - **F4:** the script counts runs in `TEST_RUN_DEPTH`, and each inner run has half the pause of the run around it. The new test cites `code-review F4`, and its inner test cannot be ended by the signal alone, so only the inner script can stop it. The brief gives 2 failures in 3 runs against the old script. F13 covers what remains.
  - **F5:** the "Risks" row in `design.md` now states the loss of the limit after SIGKILL, names the earlier behaviour and accepts it. Records only.
  - **F6:** `code-complete.md` now says what differed between the two trials. The number 72 is in no other record of the instance. The claim about the four texts comes from a trial outside the repository and cannot be checked from the code.
  - **F8:** the sentence in `design.md` now names both register entries. Both name `design.md` as `source` and no longer begin "Planned in".

  Every hunk still traces. `runDepth`, `signalPause`, the `env` line and the two new tests trace to T1 and AC-2 or T3 and AC-3 through F3 and F4, and are recorded in `design.md` step 5 and `unattended-stops.md` entry 11.

  Claims checked again and found correct:
  - **Test counts:** 8 tests in `run-tests.test.ts` and 4 in `search-growth.test.ts` are 12 new ones, and 2,485 plus 12 is the 2,497 of the brief and of `test-results.md`, "After the review".
  - **Release plan:** the checklist in `deployment-record.md` names `6883aac` and 2,497.
  - **Old limits:** the removed limits were 30, 60 and 120 seconds, as the release plan says.

  Looked at and not raised: `expectNothingLeft` waits at most 10 seconds for stopped processes to disappear. That is a fixed limit on time that passed, but it follows a SIGKILL that was already sent, and it held in ten recorded runs at a load of up to 234.
- **Suggestion:** None.
- **Status:** open

## F13: The order of nested runs after Ctrl-C still rests on a margin of time [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/run-limit.mjs (`signalPause`); tools/run-tests.mjs (`stop`); tools/src/__tests__/run-tests.test.ts (the test citing `code-review F4`); unattended-stops.md, entry 8
- **Issue:** Unconfirmed: no check result shows a failure. `npm test` on `6883aac` passed five times, exit 0, at a load of 39 to 143. More runs of `npm test` under load settle how often the margin is missed, and "Build and test" on the pull request settles it for Linux with fewer cores.

  The fix for F4 makes the inner run finish first only when it is scheduled in time. The outer script sends SIGKILL to its group at the end of its pause, whether or not the inner script is done. Inside `npm test` the new test runs its outer script at depth 1 with 500 ms and its inner one at depth 2 with 250 ms, so the inner script has 250 ms to spare. On a machine under heavy load, which is the case this instance is for, a Node.js process can wait longer than that for the processor.

  When the margin is missed, two things follow:
  - **A failure caused by load:** the new test fails in `expectNothingLeft(inner.pidFile)`, which AC-1 is meant to rule out.
  - **A process that stays:** the inner test loops and ignores the signal, so its process keeps one core busy until someone stops it by hand.

  Two smaller points in the same code:
  - **Depth above 9:** `runDepth` accepts one digit, so a tenth nested run counts as outermost and gets 1 second inside a run with about 2 ms. Nothing nests that deep today.
  - **Stale record:** `unattended-stops.md` entry 8, "Why", still says the inner run "needs its 1 second". It now has half a second or less.
- **Suggestion:** Remove the margin: let the outer script wait as long as a nested script is still in its group, up to a bound well above the inner pause such as `STOP_PAUSE_MS`, and only then send SIGKILL. Or accept the risk and record the 250 ms beside the 15 seconds in `test-results.md`, "Findings". Correct entry 8 in the same commit.
- **Status:** resolved (0c83a55, test in 746e53f)

## F14: When Vitest ends by itself, a nested run is stopped by force without its own clean-up [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/run-tests.mjs, `vitest.on("exit")`
- **Issue:** Unconfirmed: no check result shows this case, and I could not run it. A trial settles it: run `npm test -- --bail 1` with one test that fails at once, then look for processes left over from `run-tests.test.ts`.

  The signal path and the run-limit path now give a nested run time to stop its own group. The third path does not. When Vitest exits by itself, the handler sends SIGKILL to the group at once. A nested script that is still running in the group ends without stopping its own detached group, and a looping test in that group runs on with no limit, as in F5.

  A normal run does not reach this state: every test in `run-tests.test.ts` waits for its script, and `ci-workflow.test.ts` uses `spawnSync`. It needs Vitest to end while a nested run is alive: a run that is cut short after a failure, a crash of Vitest, or a test that fails in `vi.waitFor` at 100 seconds while its script is still inside its own stop.

  This path was in the first pass too, and that pass did not raise it.
- **Suggestion:** In the exit handler, send SIGTERM to the group and wait with the loop of `stop()` for `signalPause(depth)` before SIGKILL, then exit with the code of Vitest. With an empty group the loop ends at once, so a normal run gets no slower. A test can show it: a test that starts a nested run on a looping test and then fails at once.
- **Status:** resolved (0c83a55)

## F15: No findings in the second pass — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole diff
- **Issue:** Nothing to report. Checked again over the whole change:
  - **Style guide:** the new code uses 2-space indentation and camelCase names.
  - **`AGENTS.md`:** both changes in behaviour in `6883aac` come with a test in `tools/src/__tests__/`. The rule against comparing time that passed with a fixed number is kept in the search tests; F13 names where the script's own tests still depend on time.
  - **Guidance layers:** `accessibility` and `api-conventions` do not apply. `lessons-digest` has no entries.
  - **Decision register:** `whole-run-test-limit` and `secret-search-growth-check` now agree with `design.md` and with the code: 7 minutes, 2 minutes, and 2 seconds as processor time. `ci-workflow-guard-test` is kept.
  - **Constitution:** there is none.
  - **Review skill, step 4:** each resolved finding names its commit, and each fix has its test or the line saying why none applies.
- **Suggestion:** None.
- **Status:** open

## F16: No findings in the second pass — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** none
- **Issue:** No compliance pack is installed, so no compliance check was run and there is no control to apply to this change.
- **Suggestion:** None.
- **Status:** open

## F17: No findings in the third pass — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** tools/run-limit.mjs (`runDepth`, `stopPause`); tools/run-tests.mjs (`stop`, the exit handler); tools/src/__tests__/run-tests.test.ts (`startInside`, the test citing `code-review F14`)
- **Issue:** Nothing to report. The whole change was read again against `secure-defaults.md`, and F1 and F11 still hold. What `0c83a55` adds:
  - **Environment input:** `TEST_RUN_DEPTH` is now accepted when it matches `^\d+$`, and any other value counts as 0. A larger depth only shortens the pause between the first signal and SIGKILL, down to none. No value removes the SIGKILL or the run limit, and none lengthens the pause beyond `STOP_PAUSE_MS`.
  - **Signals:** the exit handler now sends SIGTERM and then SIGKILL, as the other two paths do, and still only to the group the script created.
  - **Subprocess construction:** unchanged. Vitest starts from `process.execPath` with an argument list and no shell.
  - **Generated test code:** `startInside` writes the script path and the spawn options through `JSON.stringify`, and the path of the pid file likewise. All come from `ROOT` and `mkdtempSync`.
  - **Clean-up in the test:** `expectNothingLeft` sends SIGKILL only to the two process ids that the generated test wrote into its own folder, and only while they still run.
  - **Secrets and dependencies:** the commit adds no secret and no package. `npm audit` on `0c83a55`: exit 0, 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F18: F2 to F6, F8 and F14 are confirmed, and no hunk is untraced [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** `git diff 6883aac~1 6883aac`; `git diff 0c83a55~1 0c83a55`; whole diff
- **Issue:** Each `resolved` finding was checked against its commit and its test. Seven stay `resolved`. F13 does not: see F19.
  - **F2 (`6883aac`):** `startRun` takes the limit as a parameter, and only the looping test keeps 15 seconds. The change is to the tests themselves, and `npm test` on `0c83a55` exit 0, five times, covers them.
  - **F3 (`6883aac`):** the test citing `code-review F3` passes both growth checks by its arithmetic and can fail only at `MOST_MS`. Its pattern excludes the growth message.
  - **F4 (`6883aac`):** the test citing `code-review F4` still holds after `0c83a55`. Its inner test ignores the signal, so only the inner script can stop it.
  - **F5, F6, F8 (`6883aac`):** records only. The "Risks" row in `design.md`, the line on the two trials in `code-complete.md`, and the sentence and `source` fields for the two register entries read as the findings asked.
  - **F14 (`0c83a55`):** the exit handler now calls `stop("SIGTERM", code ?? 1)`, so a nested script gets SIGTERM and time to stop its own group, and the exit code of Vitest is passed on. The test citing `code-review F14` starts a nested run on a looping test, waits for its pid file and then fails. The brief confirms that it fails against the script of `6883aac`, with the two inner processes left.

  Checked in the new exit path and found correct:
  - **A normal run gets no slower:** with no process left in the group, the first signal finds none and the loop ends at once.
  - **No false message:** the timer for the run limit returns when a stop is under way, so a run that ended by itself cannot also print that its limit was reached.
  - **The 8 minutes of AC-2:** the longest run stays 420 seconds plus the 5 of the outermost pause.
  - **A second signal** during a stop is ignored, and the stop goes on to its SIGKILL.

  Every hunk of `0c83a55` traces to T1 and AC-2 through F13 and F14: `stopPause`, the wider pattern in `runDepth`, the one `stop()` for all three paths, `startInside`, the clean-up in `expectNothingLeft`, and the new test. `design.md` steps 4 and 5 and `unattended-stops.md` entries 8 and 11 record them.

  Claims checked against the code and the brief, and found correct:
  - **Test counts:** 9 tests in `run-tests.test.ts` and 4 in `search-growth.test.ts` are 13 new ones, and 2,485 plus 13 is the 2,498 of the brief, of `test-results.md` and of the checklist in `deployment-record.md`.
  - **The five runs:** the table in `test-results.md`, "After the review", agrees with the brief: a load of 39 to 295, and 55, 46, 46, 45 and 47 seconds.
  - **The trial merge:** 2,502 tests with `main` at `161bcd8`, as the release plan says.
  - **The job limit:** `.github/workflows/ci.yml` is unchanged and allows 10 minutes.

  Looked at and not raised:
  - **A signal in the first moments of the script.** Between starting Vitest and installing the signal handlers, a signal ends the script with the default action and leaves the detached group. The window is a few lines of one synchronous turn. Installing the handlers before the start would close it.
  - **Linux.** A signal with number 0 also finds a process that has ended and was not yet collected. Whether that lengthens a stop or fails `expectNothingLeft` on the pull request's machine is unconfirmed; "Build and test" on the pull request settles it, as the records say.
- **Suggestion:** None.
- **Status:** open

## F19: The fix for F13 has no test, and one test no longer checks the number the script uses [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/run-limit.mjs:19 and :22 (`stopPause`, `runDepth`); tools/run-tests.mjs:41; tools/src/__tests__/run-tests.test.ts, "the limits"; test-results.md, "Findings"
- **Issue:** The code of `0c83a55` does what F13 asked. One pause function serves all three paths, an inner run inside `npm test` now has 1.25 seconds to spare where it had 250 ms, `runDepth` accepts more than one digit, and entry 8 of `unattended-stops.md` is corrected. `npm test` on `0c83a55` passed five times, exit 0, at a load of up to 295.

  What is missing is the proof that the review skill asks of a resolved finding in step 4:
  - **No test cites `code-review F13`,** and the status of F13 gave no line saying why none applies. The test for F4 runs through the new pause, but it passed before `0c83a55` too.
  - **`runDepth` and `stopPause` have no test of their own.** No test fails when `runDepth` goes back to one digit, or when a wrong value of `TEST_RUN_DEPTH` stops counting as 0. `runLimit` beside them has such a test. `AGENTS.md` asks for a test with every change in behaviour.
  - **"the limits" checks a number the script no longer reads.** The test adds `STOP_PAUSE_MS` to `RUN_LIMIT_MS` for the 8 minutes of AC-2. Since `0c83a55` the script waits `stopPause(depth)`. If `stopPause` were changed to start from a larger number, the test would still pass and the bound would not hold.
  - **The margin is not in the record.** A margin of time remains, as the comment "is done before the outer run stops it" in `run-limit.mjs` does not say. `test-results.md`, "Findings", names the 15 seconds of the looping test and not this one. Entry 11 of `unattended-stops.md` does say that the longer pause "leaves room on a busy machine".
- **Suggestion:** Add one test in "the limits" that cites `code-review F13`: `stopPause(0)` is `STOP_PAUSE_MS`, `stopPause(depth + 1)` is below `stopPause(depth)`, `runDepth` gives 10 for `"10"` and 0 for a missing, empty or wrong value. Add the margin of half the outer pause to `test-results.md`, "Findings". Then set F13 to `resolved` with that commit. Or mark F13 `accepted-risk` with the reason.
- **Status:** resolved (746e53f)

## F20: `test-results.md` names two inputs of the script, and there are three [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** test-results.md, "Security"; design.md, "Setting"
- **Issue:** `test-results.md` says "The new script takes two inputs: its arguments, which go to Vitest as a list without a shell, and `TEST_RUN_LIMIT_MS`. Tests show that a wrong or longer value of the setting is ignored." Since `6883aac` the script also reads `TEST_RUN_DEPTH`, and since `0c83a55` it accepts any whole number there. No test shows what a wrong value does (F19). `design.md` names the variable in step 5, but its "Setting" paragraph lists only `TEST_RUN_LIMIT_MS`. The value can only shorten a pause (F17), so this is a gap in the record and not a fault in the code.
- **Suggestion:** Name `TEST_RUN_DEPTH` in "Security" of `test-results.md` and in "Setting" of `design.md`: what it is for, and that any value that is not a whole number counts as 0. Do it in the commit that settles F19, so the sentence about tests is true. No test can show a records-only fix.
- **Status:** resolved (746e53f) — records only, so no test applies

## F21: No other findings in the third pass — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole diff
- **Issue:** Apart from the `AGENTS.md` rule named in F19, nothing to report. Checked again over the whole change:
  - **Style guide:** `0c83a55` keeps 2-space indentation and camelCase names, with upper-case constants as elsewhere.
  - **`AGENTS.md`:** the new behaviour of the exit path has its test in `tools/src/__tests__/`. The text added to `AGENTS.md` still agrees with the code: 2 minutes in `vitest.config.ts`, 7 in `tools/run-limit.mjs`, and `expectSteadySearch` in `search-growth.ts`.
  - **Guidance layers:** `accessibility` and `api-conventions` do not apply. `lessons-digest` has no entries.
  - **Decision register:** `whole-run-test-limit` and `secret-search-growth-check` agree with `design.md` and the code after both fix commits. `ci-workflow-guard-test` is kept: the guard test reads `tools/run-tests.mjs` too, and `.github/workflows/ci.yml` is unchanged.
  - **Constitution:** there is none.
  - **Review skill, step 4:** F2 to F6, F8 and F14 each name their commit and have their test or the line saying why none applies. F13 did not, and is `open` again.
  - **Review skill, step 4, copies of a claim:** the counts and commit ids that `0c83a55` made out of date were corrected in `test-results.md` and `deployment-record.md` by `00d825f`. F20 names the one claim that was not.
- **Suggestion:** None.
- **Status:** open

## F22: No findings in the third pass — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** none
- **Issue:** No compliance pack is installed, so no compliance check was run and there is no control to apply to this change.
- **Suggestion:** None.
- **Status:** open

## F23: No findings in the fourth pass — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** tools/run-tests.mjs, tools/run-limit.mjs, tools/src/__tests__/run-tests.test.ts, tools/src/__tests__/search-growth.ts, package.json, vitest.config.ts
- **Issue:** Nothing to report. The whole change was read again against `secure-defaults.md`, and F1, F11 and F17 still hold.
  - **What `746e53f` adds:** one test that calls `stopPause` and `runDepth` with fixed values, one comment in `tools/run-limit.mjs`, and two records. It starts no process, reads no outside input and writes no file.
  - **Subprocess construction:** Vitest starts from `process.execPath` with an argument list and no shell, from a path resolved from the script's own location.
  - **Environment input:** `TEST_RUN_LIMIT_MS` and `TEST_RUN_DEPTH` are accepted only as whole numbers. The first can only shorten the limit and the second can only shorten the pause before SIGKILL. A depth too large for a number gives a pause of 0 and counts as 0 one level deeper, so no value removes the SIGKILL or the limit. The new test covers the wrong values of the second.
  - **Signals:** they go only to the group the script created. In theory the last SIGKILL could reach a new group that took over the group id in the moment after the old one emptied. That needs the process ids to wrap around inside that moment and the same user, so it is not raised.
  - **File paths and generated code:** the tests write only into folders from `mkdtempSync`, and each path in generated code passes through `JSON.stringify`.
  - **Secrets and dependencies:** the diff adds no secret and no package. `npm audit` on `746e53f`: exit 0, 0 vulnerabilities.
  - **Not touched:** authentication, authorization, deserialization of outside data, queries and network access.
- **Suggestion:** None.
- **Status:** open

## F24: F2 to F6, F8, F13, F14, F19 and F20 are confirmed, and no hunk is untraced [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** `git diff 746e53f~1 746e53f`; `git diff 0c83a55~1 0c83a55`; whole diff
- **Issue:** Each `resolved` finding was checked against its commit and its test. All ten stay `resolved`.
  - **F2, F3, F4 (`6883aac`):** unchanged since the third pass, and read again in the code at HEAD. `startRun` takes its limit as a parameter, the test citing `code-review F3` can fail only at `MOST_MS`, and the inner test of `code-review F4` ignores the signal.
  - **F5, F6, F8 (`6883aac`):** records only. The "Risks" row and the last sentence of "Decisions" in `design.md`, the line on the two trials in `code-complete.md`, and the `source` fields of the two register entries read as the findings asked.
  - **F13 (`0c83a55`, test in `746e53f`):** one `stopPause(depth)` serves all three paths, and `runDepth` accepts more than one digit. The test citing `code-review F13` checks the pause at depths 0, 1 and 2, a depth of 10, and seven wrong values. The brief confirms that it fails with `runDepth` back at one digit. It also fails on the code before `0c83a55`, where `stopPause` does not exist. The test came one commit after the fix, and the status names both commits.
  - **F14 (`0c83a55`):** the exit handler calls `stop("SIGTERM", code ?? 1)`, and the test citing `code-review F14` is unchanged.
  - **F19 (`746e53f`):** all four points are met. The test above exists. "the limits" now adds `stopPause(0)`, the number the script uses at the outermost run, to `RUN_LIMIT_MS`. The comment in `run-limit.mjs` names the margin. `test-results.md`, "Findings", names it with 2.5 and 1.25 seconds, which agree with `stopPause`.
  - **F20 (`746e53f`):** `test-results.md`, "Security", names three inputs, and `design.md`, "Setting", names `TEST_RUN_DEPTH`. The sentence about tests is now true for both settings. Records only.

  Every hunk of `746e53f` traces to T1 and AC-2 through F19 and F20. No other hunk changed since the third pass, and the rest of the diff traces as F7, F12 and F18 say.

  Claims checked against the code and the brief, and found correct:
  - **Test counts:** 10 tests in `run-tests.test.ts` and 4 in `search-growth.test.ts` are the "fourteen new" of `test-results.md`, and 2,485 plus 14 is the 2,499 of the brief, of `test-results.md` and of the checklist in `deployment-record.md`.
  - **The trial merge:** 2,503 tests with `main` at `161bcd8`, as the release plan says.
  - **The last commit:** `3a1df53` changes three files, all in the instance state directory, so the results on `746e53f` hold for HEAD.
  - **The 8 minutes of AC-2:** 420 seconds plus the 5 of `stopPause(0)`.

  Looked at and not raised:
  - **Wording of the margin.** `test-results.md` says an inner run "must stop its processes within its margin". More exactly, it must be done within the pause of the run around it. Its own pause is half of that, and the other half is how late it may be. The numbers are right.
  - **Limits in unchanged test files.** This pass had no search tool, so the claim in F7 that no remaining per-test limit is below the common one was not searched again. No commit since the first pass touches those files.
  - **The points of F18** on the first moments of the script and on Linux still stand as written there.
- **Suggestion:** None.
- **Status:** open

## F25: A signal the script does not pass on leaves Vitest running, and the record accepts that only for SIGKILL [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/run-tests.mjs:19 (`detached: true`) and :56 (the list of signals); design.md, "Risks", third row
- **Issue:** Unconfirmed: no check result shows this case, and I could not run it. A trial settles it: start `npm test` on a looping test in a terminal, press Ctrl-\, and look for the Vitest processes.

  Vitest runs in a process group of its own, so the terminal's signals reach only `npm` and the script. The script passes on SIGINT, SIGTERM and SIGHUP. Any other signal that ends the script leaves the group without a whole-run limit, as F5 describes for SIGKILL.
  - **Ctrl-\ (SIGQUIT):** it ends `npm` and the script with the default action. Vitest runs on and keeps writing to the terminal, and a looping test runs for ever. Before this change, Vitest was in the foreground group and ended too.
  - **Ctrl-Z (SIGTSTP):** it pauses the script and its timer, and Vitest runs on.

  `design.md` accepts the SIGKILL case with the reason "nothing can catch SIGKILL". That reason does not cover SIGQUIT, which a Node.js program can handle. AC-2 does not ask for this case, so no criterion is broken.

  The earlier passes did not raise it.
- **Suggestion:** Add `"SIGQUIT"` to the list at line 56, and run the Ctrl-C test once for each of the two signals. Or widen the "Risks" row to every signal the script does not pass on, with Ctrl-\ and Ctrl-Z named, and accept it there.
- **Status:** accepted-risk — AC-2 does not ask for it, Ctrl-C stops the whole run, and `design.md`, "Risks", now names Ctrl-\ and Ctrl-Z

## F26: No test fails reliably when the script stops counting the depth [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/run-tests.mjs:20 (`TEST_RUN_DEPTH: String(depth + 1)`) and :41 (`stopPause(depth)`); tools/src/__tests__/run-tests.test.ts, the tests citing `code-review F4` and `code-review F13`
- **Issue:** The test for F13 checks `stopPause` and `runDepth` by themselves. It does not show that the script uses them. With line 20 changed to pass `depth` on, or line 41 changed to a fixed pause, that test still passes, and so does every other test but one.

  The one is the test citing `code-review F4`, and it fails only when the outer script wins a race. Unconfirmed how often: the nearest figure is the trial of the first script, which gave both runs the same pause and failed in 2 of 3 runs (`test-results.md`, "After the review"). So a change that undoes F4 and F13 can pass `npm test` (exit 0 on `746e53f` shows only that the current code passes). The test citing `code-review F14` does not depend on the depth: its inner test ends at the first signal.
- **Suggestion:** Let the generated test write `process.env.TEST_RUN_DEPTH` beside the two process ids. In the test for F4, expect the inner value to be one above the outer one, and the outer one to be one above the depth of the test's own run. That needs no further run and no time. Or accept the risk with this reason: the race-based test catches the regression in most runs.
- **Status:** accepted-risk — the test for F4 caught equal pauses in 2 of 3 runs, so such a mistake would soon show, and it matters only for a run inside another one

## F27: No findings in the fourth pass — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole diff
- **Issue:** Nothing to report. Checked again over the whole change:
  - **Style guide:** `746e53f` keeps 2-space indentation and camelCase names, with upper-case constants as elsewhere.
  - **`AGENTS.md`:** the new test is a Vitest file in `tools/src/__tests__/`. The text added to `AGENTS.md` agrees with the code: 2 minutes in `vitest.config.ts`, 7 in `tools/run-limit.mjs`, and `expectSteadySearch` in `search-growth.ts`. F26 names where a behaviour of the script has no reliable test.
  - **Guidance layers:** `accessibility` and `api-conventions` do not apply, since there is no interface or API change. `lessons-digest` has no entries.
  - **Decision register:** `whole-run-test-limit` and `secret-search-growth-check` agree with `design.md` and with the code at HEAD. `ci-workflow-guard-test` is kept: the guard test reads `tools/run-tests.mjs` too, and `.github/workflows/ci.yml` is unchanged.
  - **Constitution:** there is none.
  - **Review skill, step 4:** every `resolved` finding names its commit, and has its test or the line saying why none applies. F13 names the fix commit and the commit of its test.
  - **Review skill, step 4, copies of a claim:** the counts and commit ids that `746e53f` made out of date are corrected in `test-results.md` and `deployment-record.md`. No record of the instance still gives 2,498 or 2,502 as the current count.
- **Suggestion:** None.
- **Status:** open

## F28: No findings in the fourth pass — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** none
- **Issue:** No compliance pack is installed, so no compliance check was run and there is no control to apply to this change.
- **Suggestion:** None.
- **Status:** open
