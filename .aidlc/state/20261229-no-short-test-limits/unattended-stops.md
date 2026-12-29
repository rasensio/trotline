# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. Every way to give a limit counts — ways-to-give-a-limit

**Source:** `roadmap-item.md`, "What success looks like" and acceptance criterion 1
**Instruction:** "`npm test` fails and names the file and line when a test or its setup has a shorter limit than the common one."
**Decided:** AC-1 covers a number after the function, the `timeout` option of a test or a `describe`, and `vi.setConfig`.
**Type:** interpretation
**Why:** the item does not say in which form the limit is given. A trial with Vitest 4.1.12 showed that each form stops a slow test. To switch, remove rows from the table under AC-1.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 3. The constant that repeats the common limit is removed — listing-limit

**Source:** `roadmap-item.md`, "Research"
**Instruction:** "`LISTING_LIMIT_MS` in `start-server.test.ts` is 2 minutes, the same as the common limit, so it can be removed too."
**Decided:** AC-2 includes its removal.
**Type:** interpretation
**Why:** the item says that it can be removed, but its acceptance criterion 2 names only the two short limits. The tests keep the same limit, so nothing changes for them. To switch, keep the constant: AC-4 allows it.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 4. The session ends after the design — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** completed the design, committed it and ended the session.
**Type:** default
**Why:** the launch prompt asks for the design phase only. Nothing is left open.

## 5. One session does both tasks — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session, recorded in `implementation-questions.md`.
**Type:** default
**Why:** `task_agents` is not set, and neither the prompt nor the roadmap item names a mode.

## 6. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. `main` had no new commits.

## 7. The session ends after the implementation — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** completed the implementation, committed it and ended the session.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only. Nothing is left open.

## 8. The session ends after testing — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** completed testing, moved the instance to review, committed and ended the session. Review was not started.
**Type:** default
**Why:** the launch prompt asks for the testing phase only. Nothing is left open.

## 9. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. `main` had no new commits.

## 10. No release blog post is written — no-blog-post

**Source:** the launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** none written. The release plan says so.
**Type:** default
**Why:** the repository has no blog post and no folder for one, and earlier deployment records say that this project does not write them.

## 11. The session ends after review — release-boundary

**Source:** aidlc-code-review, Completion
**Instruction:** "end the session after the transition — no push, pull request, merge or release"
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** review follows testing here, so it is the release phase.
