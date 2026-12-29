# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. A looping test counts as a test that never ends — looping-test

**Source:** `roadmap-item.md`, acceptance criterion 2
**Instruction:** "A test that never ends still fails, and does so within the 10 minutes that CI allows."
**Decided:** the criterion covers a test that loops without waiting, which `npm test` does not end today, and asks that no process is left behind.
**Type:** interpretation
**Why:** the item says "never ends" without an exception, and its main risk is a hang that goes unnoticed. A trial showed that the limit of Vitest does not stop such a test. To switch, limit AC-2 to tests that wait, and rely on the limit of the CI job for the others.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 3. The same check in a second file is included — hide-text

**Source:** `roadmap-item.md`, "What success looks like" and acceptance criterion 3
**Instruction:** "`npm test` passes on correct code while other work uses the processor" and "The check in `hide-json.test.ts` still fails when the search for secrets becomes very slow for the text that it plants."
**Decided:** AC-3 covers `hide-text.test.ts` too, and "very slow" means that the time grows with the square of the length.
**Type:** interpretation
**Why:** `hide-text.test.ts:115` has the same limit of 2 seconds, so it can fail in the same way. Growth can be told apart from load, and a fixed number of seconds cannot. To switch, name another measure of "very slow" in AC-3.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 4. A run ends within 8 minutes — eight-minutes

**Source:** `roadmap-item.md`, acceptance criterion 2
**Instruction:** "within the 10 minutes that CI allows"
**Decided:** `npm test` ends by itself within 8 minutes.
**Type:** interpretation
**Why:** the 10 minutes are for the whole job, and the steps before the tests need some of them. Otherwise GitHub would stop the job before `npm test` could say why. To switch, change the number in AC-2 and in the spec delta.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 5. The session ends after requirements — phase-end-turn

**Source:** aidlc-requirements, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, requirements.

## 6. The session ends after design — phase-end-turn

**Source:** aidlc-design, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, design.

## 7. All tasks were done in one session — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session, recorded in `implementation-questions.md`.
**Type:** default
**Why:** `task_agents` is not set, and nothing names another mode.

## 8. The script waits for every process, not only for Vitest — wait-for-group

**Source:** `design.md`, `tools/run-tests.mjs`, step 2
**Instruction:** "Then it sends SIGTERM to the group, and SIGKILL 5 seconds later if Vitest has not ended."
**Decided:** after SIGTERM, the script waits up to 5 seconds until no process of the group is left, and then sends SIGKILL. It does the same after Ctrl-C and when Vitest ends by itself. A run inside another one waits half as long (entry 11).
**Type:** deviation
**Why:** Vitest can end at once while an inner `npm test`, started by a test, still needs time to stop its own group. SIGKILL right after the end of Vitest could leave the inner run's processes behind, which AC-2 rules out. The longest run stays 7 minutes and 5 seconds. To switch, wait for the exit of Vitest in `stop()`.

## 9. The session ends after implementation — phase-end-turn

**Source:** aidlc-implementation, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, implementation.

## 10. The session ends after testing — phase-end-turn

**Source:** aidlc-testing, Completion
**Instruction:** "Run the transition to review, commit, and end the session."
**Decided:** ran the transition to review and ended the session without starting the review.
**Type:** default
**Why:** the launch prompt names one phase, testing.

## 11. A run inside another one has half the pause — inner-run-pause

**Source:** `design.md`, `tools/run-tests.mjs`, step 5; `code-review.md.review.md`, F4, F13 and F14
**Instruction:** "Passes SIGINT, SIGTERM and SIGHUP on to the group and sends SIGKILL after 1 second"
**Decided:** the script tells each run how many runs it is inside of, in `TEST_RUN_DEPTH`. The outermost run waits up to 5 seconds after Ctrl-C, and each inner one half as long as the run around it. The same pause holds at the time limit and when Vitest ends by itself.
**Type:** deviation
**Why:** with the same pause, the outer script could stop the inner one before that had stopped its own processes. A trial with the old script left them behind in 2 of 3 runs, which AC-2 rules out. The scope does not change. A longer pause than 1 second leaves room on a busy machine, and is only used up when a process does not end. To switch, use one pause in `stopPause` of `tools/run-limit.mjs`.

## 12. Two minor findings of the last pass are accepted — last-pass-minor

**Source:** aidlc-code-review, Instructions, step 4
**Instruction:** "A `minor` finding may instead be `accepted-risk`, with one line saying why."
**Decided:** F25 (Ctrl-\ and Ctrl-Z do not stop Vitest) and F26 (no test that always fails when the script stops counting nested runs) are accepted. The code stays as the reviewer read it.
**Type:** interpretation
**Why:** neither breaks a criterion. To switch, add SIGQUIT to the signals in `tools/run-tests.mjs`, and let the nested test compare `TEST_RUN_DEPTH` of both runs. Both need another review pass.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 13. The session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** wrote the release plan, completed the review and ended the session. No push, pull request, merge or release. No blog post was written, because this project does not write them.
**Type:** default
**Why:** whatever runs the agent owns the release.
