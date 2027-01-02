# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input, and checked what it says about today in the code, in `aidlc` and at `fbb720f`.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. A delta that is already in the specs counts as finished — folded-is-finished

**Source:** `roadmap-item.md`, acceptance criterion 1
**Instruction:** "For each instance that is not complete"
**Decided:** the test also leaves out an instance whose delta has a file in `.aidlc/specs/archive/`, even when its status is not yet `complete`.
**Type:** interpretation
**Why:** writing the delta into the specs changes the requirement, so its base always differs afterwards. `aidlc` skips such a delta too. The item names a failure for finished items as its main risk. To switch, remove the second condition from AC-1.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 3. A missing requirement or base also fails — gone-or-no-base

**Source:** `roadmap-item.md`, acceptance criterion 1
**Instruction:** "compares the `Base:` of every MODIFIED and REMOVED entry in its spec delta with the current text of that requirement"
**Decided:** the test fails when there is nothing to compare: the requirement is gone, or the entry has no readable base (AC-3).
**Type:** interpretation
**Why:** `aidlc` refuses both when the item is closed, and skipping them would hide the problem this item is about. To switch, retire AC-3.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 4. The session ends after the requirements phase — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the requirements phase only, commit on this branch, and stop."
**Decided:** completed the phase, committed and stopped.
**Type:** default
**Why:** the prompt names one phase, and autopilot starts a new agent for the next one.

## 5. The session ends after the design phase — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the design phase only, commit on this branch, and stop."
**Decided:** completed the phase, committed and stopped.
**Type:** default
**Why:** the prompt names one phase, and autopilot starts a new agent for the next one.

## 6. All tasks in one session — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session for all tasks. (unattended default)
**Type:** default
**Why:** `task_agents` is not set in `.aidlc/config.yaml`, and neither the prompt nor the item names a mode.

## 7. The session ends after the implementation phase — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the implementation phase only, commit on this branch, and stop."
**Decided:** completed the phase, committed and stopped.
**Type:** default
**Why:** the prompt names one phase, and autopilot starts a new agent for the next one.

## 8. The session ends after the testing phase — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the testing phase only, commit on this branch, and stop."
**Decided:** completed the phase, moved the instance to review, committed and stopped without starting the review.
**Type:** default
**Why:** the prompt names one phase, and autopilot starts a new agent for the next one.

## 9. No blog post files — no-release-blog

**Source:** the launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "write the deployment record's release plan and the release's blog post files and commit them"
**Decided:** wrote the release plan and no blog post.
**Type:** interpretation
**Why:** the skill asks for the files only "where the project writes them". This repository has no blog, and no earlier instance wrote a post.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 10. The session ends at the release boundary — release-boundary

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, "The release boundary"
**Instruction:** "commit on this branch — the record itself included, which does not make it stale — and stop."
**Decided:** completed the review, committed and stopped. Nothing was pushed, merged or released, and no pull request was opened.
**Type:** default
**Why:** whatever runs the agent does these steps.
