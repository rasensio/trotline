---
artifact: code-review.md
reviewer: aidlc-reviewer
---

Whole-change review, first pass. Range: `git diff main...HEAD`, HEAD `c88782a`, 41 files.
Check results from the brief: `npx tsc --noEmit`, `npm run build`, `npm test` (69 files, 2,495 tests) and `npm audit`, each on `92c8868` with exit 0. `c88782a` changes only `deployment-record.md`. Linux with Node 22 was not run.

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
