# Unattended stops

## 1. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. The fetch worked, and local `main` has every commit of `origin/main`.

## 2. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 3. Real names of operations in a prompt that names no vendor — operations-in-examples

**Source:** `roadmap-item.md`, AC-4, and `.aidlc/specs/agent-instructions.md`, "Name no vendor in the core workflow"
**Instruction:** "names each operation exactly as a source writes it" and "outside a short approved list of examples"
**Decided:** the operations in the examples go into the approved list of `neutral-workflow.test.ts`. The rule and its limit of 10 entries stay.
**Type:** interpretation
**Why:** the two do not clash, because the rule allows approved examples. The list is empty today. To switch, AC-4 has to change, because a mapping pack has only names of real vendors.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 4. What counts as an answer in an example — answers-in-examples

**Source:** `roadmap-item.md`, AC-1 and AC-2
**Instruction:** "fails for an indicator that is in both" and "No example tells the course of a practice incident or names one of its gaps"
**Decided:** indicators are the `iocs`, the innocent users and the names in required links. For AC-2, a test also compares the examples with the evidence, the gap words, and the evidence words of each technique.
**Type:** interpretation
**Why:** the item does not say which fields count. An example with `CreateUser` beside T1136.003 would show a row that earns points, although neither is an indicator. Technique IDs alone may be shared, as the item says. To switch, shorten the lists in AC-1 and AC-2.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 5. The timeline has the same sentence — plain-words-in-timeline

**Source:** `roadmap-item.md`, AC-4 and AC-5
**Instruction:** "the sentence that the example uses plain words is gone"
**Decided:** AC-8 asks for the same in `workflow/schemas/timeline.md`.
**Type:** interpretation
**Why:** the item names only `technique-coverage.md`, but its AC-5 asks each table for the names of the source, and an example in plain words would contradict that. To switch, drop AC-8.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 6. The advice for AWS has the same gap as an example — hint-in-aws-advice

**Source:** aidlc-requirements, Instructions, step 7
**Instruction:** "When a decision would change what `requirements.md` says, ask it through the **Question Protocol**"
**Decided:** option A of question 1 in `requirements-questions.md`: `workflow/guidance/aws.md` stays as it is, and the page about the runs says that the agent gets this hint.
**Type:** open-question
**Why:** the item covers only the prompt, and a change here changes two stored answers, which Rodrigo approves. To switch: reword `workflow/guidance/aws.md:19` without "3 of 5 buckets", and update the two stored answers of `list_sources`. This should be answered before `20270102-second-evaluation-runs` starts.

## 7. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Run these exactly, in order, from wherever the session is, in one shell."
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on. The fetch worked, and both local `main` and this branch have every commit of `origin/main`.
**Type:** default
**Why:** the rule says that this is information, not a stop.

## 8. Design ends the session — phase-end-turn

**Source:** aidlc-design, "Completion"
**Instruction:** "Then end the turn as **The next-steps rule** says."
**Decided:** ended after the design phase, because the launch prompt names this phase only.
**Type:** default
**Why:** the launch prompt says that autopilot starts a fresh agent for the next phase.

## 9. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on. The fetch worked, and this branch had every commit of `origin/main`.
**Type:** default
**Why:** the rule says that this is information, not a stop.

## 10. All tasks in one session — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session for all tasks (unattended default).
**Type:** default
**Why:** `task_agents` is not set, and neither the prompt nor the roadmap item names a mode. To switch, set `task_agents: per-task` in `.aidlc/config.yaml`.

## 11. Implementation ends the session — phase-end-turn

**Source:** aidlc-implementation, "Completion"
**Instruction:** "Then end the turn as **The next-steps rule** says."
**Decided:** ended after the implementation phase, because the launch prompt names this phase only.
**Type:** default
**Why:** the launch prompt says that autopilot starts a fresh agent for the next phase.

## 12. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on. The fetch worked. This branch lacks the newer commits of `origin/main`; a trial merge in a temporary worktree had no conflict and passed all tests.
**Type:** default
**Why:** the rule says that this is information, not a stop.

## 13. Testing ends the session — phase-end-turn

**Source:** aidlc-testing, "Completion"
**Instruction:** "Run the transition to review, commit, and end the session."
**Decided:** moved to review and ended, because the launch prompt names this phase only.
**Type:** default
**Why:** review follows testing here, and the launch prompt says that autopilot starts a fresh agent for it.

## 14. Two small findings of the code review stay as they are — accepted-findings

**Source:** aidlc-code-review, Instructions, step 4
**Instruction:** "A `minor` finding may instead be `accepted-risk`, with one line saying why."
**Decided:** accepted F14 (two addresses of the examples resemble harmless ones of the incidents) and F15 (the check of networks is a simple one). The records name both.
**Type:** interpretation
**Why:** neither gives an answer away, and each fix needs another review of the whole change. To switch, give `site-release` another address, let the test compare the whole office network, and repeat the last review.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 15. The session ends after the review phase — release-boundary

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, "The release boundary"
**Instruction:** "At its end, write the deployment record's release plan and end the session. Do not push, open a pull request, merge or release"
**Decided:** wrote the release plan, completed the review phase, committed, and ended the session. The primary checkout was not updated, because it has uncommitted changes. The project has no release blog post. The question in entry 6 stays open.
**Type:** default
**Why:** whatever runs this instance owns the pull request and the merge.
