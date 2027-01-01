# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. Folders inside the reference results count too — results-subfolders

**Source:** `roadmap-item.md`, acceptance criterion 1
**Instruction:** "Each of the three tests [...] passes with a `.DS_Store` in its folder."
**Decided:** AC-3 covers `evaluation/reference-results/` and the folders inside it.
**Type:** interpretation
**Why:** the test lists subfolders, and a trial showed that it fails with the file there too. The same filter covers both, so the scope does not grow. To switch, limit AC-3 to the top folder.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 3. The phase ends here — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session after the requirements phase.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only. Autopilot starts a new agent for the design.

## 4. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. `main` had no new commits.

## 5. The phase ends here — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session after the design phase.
**Type:** default
**Why:** the launch prompt asks for the design phase only. Autopilot starts a new agent for the implementation.

## 6. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop.

## 7. The task is done in this session — task-agents

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session (unattended default).
**Type:** default
**Why:** `task_agents` is not set in `.aidlc/config.yaml`, and neither the prompt nor the roadmap item names a mode.

## 8. The phase ends here — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session after the implementation phase.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only. Autopilot starts a new agent for testing.

## 9. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop.

## 10. The phase ends here — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session after the testing phase.
**Type:** default
**Why:** the launch prompt asks for the testing phase only. Autopilot starts a new agent for the review.

## 11. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. `main` on GitHub had no commit that this branch lacks.

## 12. The session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** wrote the release plan, completed the review and ended the session. No push, pull request, merge or release. No blog post was written, because this project does not write them.
**Type:** default
**Why:** whatever runs the agent owns the release.
