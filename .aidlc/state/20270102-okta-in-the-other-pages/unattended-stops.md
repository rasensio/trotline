# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input, and checked each statement of its table in the files. All are right.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. D-2 and D-4 are written as decided until a person confirms — decisions-d2-d4

**Source:** `roadmap-item.md`, acceptance criterion 5; `requirements-questions.md`, question 1
**Instruction:** "D-2 and D-4 read the same in the PRD and in the manual. A person confirms both decisions first."
**Decided:** both pages will say that D-2 (Okta System Log) and D-4 (no aliases for old tool names) are decided. (unattended default)
**Type:** open-question
**Why:** the roadmap item asks for a person, and no record shows that one confirmed them. Both are built and released, and only text changes, so it is easy to undo. To switch, show the decision that is not made as a proposal in both pages, and keep or restore "Proposed" in SRC-001 of the PRD.

## 3. The PRD's "only AWS" is corrected too — prd-only-aws

**Source:** `roadmap-item.md`, "What success looks like"; `.aidlc/guidance/changing-or-removing-a-feature.md`, section 1
**Instruction:** "Every page that says what evidence works today agrees with the manual"
**Decided:** sections 1 and 2 of the PRD will say that "only AWS" describes the baseline of the plan (AC-5). The table of the item does not list these two sentences.
**Type:** interpretation
**Why:** one of them says "Today it can only do that for AWS", which is the statement this item corrects. To switch, retire AC-5.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 4. The README states the limit for Okta — okta-limit-in-readme

**Source:** `roadmap-item.md`, acceptance criterion 1
**Instruction:** "it does not claim more than the manual, which says that no real export was tried"
**Decided:** the README says so where it tells how to load an Okta System Log (AC-4). The short descriptions in the other places only say that exported logs can be read.
**Type:** interpretation
**Why:** a reader who follows the README may never open the manual, and the sentence does not fit into a one-line description. To switch, take the last sentence out of AC-4.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 5. The pages give examples, not a full list — examples-not-a-list

**Source:** `roadmap-item.md`, "Challenge" and acceptance criterion 3
**Instruction:** "Each page repeats what the others say, so they will differ again."
**Decided:** the corrected statements name AWS and Okta as examples (AC-8). Only the manual is added to step 9 of the guide.
**Type:** interpretation
**Why:** a full list in each page would be outdated with the next source, and the item adds only the manual to the guide. To switch, add the other pages to the table of step 9.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 6. The phase ends here — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session after the requirements phase.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only. Autopilot starts a new agent for the design.

## 7. The design phase ends here — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session after the design phase.
**Type:** default
**Why:** the launch prompt asks for the design phase only. Autopilot starts a new agent for the implementation.

## 8. One session does all tasks — task-agents-mode

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session. (unattended default)
**Type:** default
**Why:** `task_agents` is not set, and neither the prompt nor the roadmap item names a mode. It changes only the way of working.

## 9. The implementation phase ends here — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session after the implementation phase.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only. Autopilot starts a new agent for the testing.

## 10. The testing phase ends here — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session after the testing phase. The instance moved to review, which was not started.
**Type:** default
**Why:** the launch prompt asks for the testing phase only. Autopilot starts a new agent for the review.

## 11. Places outside the agreed list stay, and are listed — review-places-that-stay

**Source:** aidlc-code-review, Instructions, step 4; code-review F3, F5, F6, F7, F12 and F13
**Instruction:** "A `minor` finding may instead be `accepted-risk`, with one line saying why."
**Decided:** accepted F5 (the "Target" diagram of the architecture page) and F7 (the limits of sources in `docs/ARCHITECTURE.md`). Of F3 and F6, the sentences in the README, the adapter's README and the PRD are corrected; one table header, one sentence in `docs/ARCHITECTURE.md`, one in `AGENTS.md` (F12) and two code comments stay.
**Type:** interpretation
**Why:** the requirements name these places as staying, or the design changes no product code, so changing them would grow the agreed scope. `deployment-record.md`, "Known after the release", lists them. To switch, capture a roadmap item from that list.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 12. The session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, "The release boundary"
**Instruction:** "At its end, write the deployment record's release plan and end the session. Do not push, open a pull request, merge or release"
**Decided:** wrote the release plan, completed the review, committed and ended the session. There are no blog post files, because this project does not write them.
**Type:** default
**Why:** review follows testing here, so it is the release phase. Whatever runs this instance opens the pull request, and merges only after a person has answered entry 2.
