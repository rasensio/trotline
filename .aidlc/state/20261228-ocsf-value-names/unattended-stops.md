# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. Names for the numbers that the build script adds — added-numbers

**Source:** `roadmap-item.md`, acceptance criterion 1
**Instruction:** "holds the official caption of each enumeration value in the eight event classes and the objects they use"
**Decided:** classes, categories and types get the name that the OCSF source states for them. The observable types that the script collects (all except 0 and 99) get none, and the README says so.
**Type:** interpretation
**Why:** these numbers are not enumeration values in the source. For 11 of the 46 observable types the source gives no caption where the number is defined, so a name would be our own and not official. No converted event uses them. To switch, store the caption of the data type, field or object that defines each number, and choose a rule for those 11.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 3. The trial test also names the class and the factor type — more-names

**Source:** `roadmap-item.md`, What success looks like, and acceptance criterion 2
**Instruction:** "A test fails when a converted event uses a valid number whose official name is not the expected one."
**Decided:** besides activity, status and severity, the test states the name of the class and of the authentication factor type.
**Type:** interpretation
**Why:** the success statement covers any valid number in a converted event, and the trial events hold these two as well. It adds expected names to one test file. To switch, delete those names.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 4. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.

## 5. Session ends after design — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once the design was complete; implementation starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the design phase only.

## 6. One session for all tasks — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, Choosing, once per instance
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session, as `implementation-questions.md` records.
**Type:** default
**Why:** `task_agents` is not set, and it changes only how the work is done, not what is built.

## 7. Session ends after implementation — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once the implementation was complete; testing starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only.

## 8. Session ends after testing — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once testing was complete; review starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the testing phase only.

## 9. Session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** completed the review, committed on the instance branch and ended the session. Nothing was pushed, and no pull request was opened. The release plan says that there is no blog post, because this project does not write them.
**Type:** default
**Why:** whatever runs the agent owns the push, the pull request, the merge and the release.
