# Unattended stops

## 1. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. Local `main` has every commit of `origin/main`.

## 2. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 3. The block lets names be looked up — block-name-lookups

**Source:** aidlc-requirements, Instructions, step 7; `requirements-questions.md`, question 1
**Instruction:** "When a decision would change what `requirements.md` says, ask it through the **Question Protocol**"
**Decided:** kept the four rules that the roadmap item asks for, and required `AGENTS.md` to say that names can still be looked up (AC-5).
**Type:** open-question
**Why:** the item asks for these rules, and an unattended run builds what was agreed. But its author did not know about the lookups, and the stricter block passes all tests too, so a person should choose. To switch, delete the rule `(allow network-outbound (remote unix-socket))` and the point about lookups in `AGENTS.md`, run its commands again, and amend AC-1 and AC-5.
**Review:** rejected 2027-01-01 (by Rodrigo Asensio in the autopilot watcher)

## 4. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.

## 5. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. After a fetch, local `main` and this branch have every commit of `origin/main`.

## 6. Session ends after design — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once the design was complete; implementation starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the design phase only.

## 7. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. After a fetch, local `main` and this branch have every commit of `origin/main`.

## 8. The task runs in one session — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session.
**Type:** default
**Why:** `task_agents` is not set, and neither the prompt nor the roadmap item names a mode.

## 9. No comment line in the code block — block-comment-line

**Source:** `design.md`, "The new section"
**Instruction:** "# 1. Try a connection to an address. 2. Only if it was refused, run the checks."
**Decided:** moved this comment out of the code block, into the sentence above it.
**Type:** deviation
**Why:** pasted into an interactive `zsh`, the line printed `zsh: command not found: #`, so `EPERM` was not on the first line. The rules, the commands and the criteria are the same.

## 10. Session ends after implementation — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once implementation was complete; testing starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only.

## 11. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. After a fetch, this branch has every commit of `origin/main`.

## 12. No new test file — no-new-test

**Source:** aidlc-testing, Instructions, step 2; `design.md`, decision 4
**Instruction:** "Write automated tests."
**Decided:** added none; `test-results.md` claims AC-1 to AC-7 in its `ac-coverage` block.
**Type:** interpretation
**Why:** the design rejects a new test. The change is instructions, which were run as written.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 13. Session ends after testing — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ran the transition to review, and ended the session; review starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the testing phase only.

## 14. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. After a fetch, this branch has every commit of `origin/main`.

## 15. AC-5 also names local proxies — local-proxy-limit

**Source:** aidlc-code-review, Instructions, step 4; `code-review.md.review.md`, F1
**Instruction:** "A fix that corrects a claim first searches this instance's records"
**Decided:** `AGENTS.md` and AC-5 now also say that a local program that passes traffic on, such as a proxy, can still be reached. The rules stay as the roadmap item gives them.
**Type:** interpretation
**Why:** AC-5 exists so that a record does not claim too much, and a trial through a local forwarder reached `1.1.1.1` under the rules. The tests need connections to this computer, so the rules cannot stop this. To switch, delete that point in `AGENTS.md` and in AC-5.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 16. The session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** wrote the release plan, completed the review and ended the session. No push, pull request, merge or release. No blog post was written, because this project does not write them.
**Type:** default
**Why:** whatever runs the agent owns the release.

## 17. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. After a fetch, local `main` has every commit of `origin/main`. This branch does not: `origin/main` has 204 commits more, and the release plan brings the branch up to date before the pull request.

## 18. Session ends after the second design — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once the design for amendment 1 was complete; implementation starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the design phase only.

## 19. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. After a fetch, local `main` has every commit of `origin/main`. This branch does not: `origin/main` has 204 commits more, as entry 17 says.

## 20. Session ends after the second implementation — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once implementation of amendment 1 was complete; testing starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only.

## 21. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. The release plan brings the branch up to date before the pull request.

## 22. No new test file after the amendment — no-new-test-amendment

**Source:** aidlc-testing, Instructions, step 2; `design.md`, decision 4
**Instruction:** "Write automated tests."
**Decided:** added none; `test-results.md` claims the active criteria, AC-2 to AC-4 and AC-6 to AC-9, in its `ac-coverage` block.
**Type:** interpretation
**Why:** the design rejects a new test. The change is instructions, which were run as written.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 23. Session ends after the second testing — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ran the transition to review, and ended the session; review starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the testing phase only.

## 24. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. After a fetch, local `main` has every commit of `origin/main`. This branch does not: `origin/main` has 231 commits more, and the release plan brings the branch up to date before the pull request.

## 25. The session ends at the release boundary again — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** updated the release plan for amendment 1, completed the review and ended the session. No push, pull request, merge or release. No blog post was written, because this project does not write them.
**Type:** default
**Why:** whatever runs the agent owns the release.
