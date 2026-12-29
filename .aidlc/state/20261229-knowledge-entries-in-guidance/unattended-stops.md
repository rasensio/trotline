# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. The page also says to read it when a statement is corrected — when-to-read

**Source:** `roadmap-item.md`, What success looks like
**Instruction:** "Someone who changes a feature, or corrects a statement about one, is told to check the knowledge entries too."
**Decided:** added AC-4, which the item does not list: the description and the opening of the page also name a corrected statement as a reason to read it.
**Type:** interpretation
**Why:** the page is read only on demand, and today both texts name only changes to a feature. Someone who only corrects a statement would have no reason to open it, so AC-2 alone would not reach them. It is one more phrase in two places. To switch, retire AC-4 and leave both texts as they are.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 3. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.

## 4. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. The new commits on `origin/main` do not touch the page, its test or the knowledge entries about it.

## 5. The session ends after the design — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** completed the design, committed it and ended the session.
**Type:** default
**Why:** the launch prompt asks for the design phase only. Nothing is left open.

## 6. The task is done in this session — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session, recorded in `implementation-questions.md`.
**Type:** default
**Why:** `task_agents` is not set, so the rule recommends one session. There is only one task.

## 7. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop.

## 8. The session ends after the implementation — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** completed the implementation, committed it and ended the session.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only. Nothing is left open.

## 9. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop.

## 10. The session ends after testing — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** completed testing, moved the instance to review, committed and ended the session.
**Type:** default
**Why:** the launch prompt asks for the testing phase only. Review follows testing here, so this is not the release boundary.

## 11. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. Local `main` has every commit of `origin/main`.

## 12. No release blog post is written — release-post

**Source:** aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** wrote none, and said so in `deployment-record.md`.
**Type:** default
**Why:** the launch prompt asks for these files, but the project has no blog or release posts, and earlier deployment records say the same.

## 13. The session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, "The release boundary"
**Instruction:** "At its end, write the deployment record's release plan and end the session. Do not push, open a pull request, merge or release"
**Decided:** wrote the release plan, completed the review, committed and ended the session.
**Type:** default
**Why:** review follows testing here, so it is the release phase. Whatever runs this instance opens the pull request and merges.
