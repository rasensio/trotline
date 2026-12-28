# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ran the transition to design, committed on the instance branch and ended the session. Nothing was pushed.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.

## 3. Session ends after design — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ran the transition to implementation, committed on the instance branch and ended the session. Nothing was pushed.
**Type:** default
**Why:** the launch prompt asks for the design phase only.

## 4. Tasks run in one session — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, Choosing, once per instance
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** One session (unattended default).
**Type:** default
**Why:** `.aidlc/config.yaml` does not set `task_agents`, and neither the prompt nor the roadmap item names a mode.

## 5. Session ends after implementation — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ran the transition to testing, committed on the instance branch and ended the session. Nothing was pushed.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only.

## 6. Session ends after testing — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ran the transition to review, committed on the instance branch and ended the session. Nothing was pushed. The pull request check, part of AC-2, is recorded as waiting.
**Type:** default
**Why:** the launch prompt asks for the testing phase only.

## 7. No release blog post — release-blog-post

**Source:** launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** wrote none. The release plan is written in `deployment-record.md`.
**Type:** interpretation
**Why:** the repository has no blog, no blog post files and no instruction to write them. Starting one would go beyond the roadmap item. To switch, say where posts belong and add one.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 8. One package moved although nothing requires it — pluginutils-update

**Source:** `requirements.md`, Out of scope; code-review F3
**Instruction:** "Updating packages other than `vite`, `hono` and those that their new versions require."
**Decided:** kept `@rolldown/pluginutils` 1.1.2, which the design lists, although `rolldown` would also accept 1.0.1. `design.md` now says so.
**Type:** interpretation
**Why:** it is a dependency of `vite`'s bundler, used only in development, and the build, tests and audit pass with it. To switch, restore its entry from the lock file before this change and repeat the Node 22 run.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 9. Entry 8 reversed: the package is back at its old version — pluginutils-restored

**Source:** `.aidlc/resources/rules/departures.md`, Unattended; code-review F9
**Instruction:** "build what was agreed, even when another option looks better"
**Decided:** put `@rolldown/pluginutils` back to 1.0.1, the version on `main`. This replaces the decision in entry 8. `design.md` had listed 1.1.2 and now says why it stays at 1.0.1.
**Type:** interpretation
**Why:** `requirements.md` rules out updates that the new versions do not require, and `rolldown` accepts 1.0.1. The scope boundary comes before the design's package list.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 10. Session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** completed the review, committed on the instance branch and ended the session. Nothing was pushed, and no pull request was opened.
**Type:** default
**Why:** whatever runs this instance owns the pull request, the merge and the release.
