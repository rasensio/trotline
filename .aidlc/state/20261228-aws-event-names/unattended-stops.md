# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. An activity is checked in each class that can have it — activity-per-class

**Source:** `roadmap-item.md`, acceptance criterion 2
**Instruction:** "Each activity, status, severity, action and DNS result that an AWS normalizer can give is compared with its official name at least once"
**Decided:** an activity number counts once for each event class, not once overall. A status or severity counts once for each source.
**Type:** interpretation
**Why:** the same activity number has different names in different classes, which is the problem the item describes. Status and severity numbers do not have that problem in the classes concerned. It adds only expected names to tests. To switch, shorten the table in `requirements.md`.

## 3. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.

## 4. Session ends after design — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once the design was complete; implementation starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the design phase only.

## 5. Tasks run in one session — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, Choosing, once per instance
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** One session (unattended default). `task_agents` is not set in `.aidlc/config.yaml`, and neither the prompt nor the roadmap item names a mode.
**Type:** default
**Why:** it is the recommended option, and changes only how the work is done.

## 6. Session ends after implementation — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once implementation was complete; testing starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only.

## 7. AC-4 does not reach numbers taken from the mapping document — ac4-iam-calls

**Source:** `requirements.md`, AC-4; `design.md`, decision 3
**Instruction:** "IF a number is changed to another valid one with a different name, in both the normalizer and the expected number of its test"
**Decided:** read "the expected number of its test" as a number written in a test. For 32 of the 48 IAM calls the number comes from `docs/ocsf-aws-mapping.md`, and changing it there and in the normalizer passes. No test was added; `test-results.md` states the limit.
**Type:** interpretation
**Why:** the design chose one call for each activity, and comparing the document with the names is out of scope. To switch, add the 32 other calls with their names to the table in `aws-cloudtrail.test.ts`.

## 8. Session ends after testing — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once testing was complete; review starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the testing phase only.

## 9. No release blog post — release-blog-post

**Source:** launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** wrote none. The release plan is in `deployment-record.md`.
**Type:** interpretation
**Why:** the repository has no blog, no blog post files and no instruction to write them. Starting one would go beyond the roadmap item. Earlier instances made the same choice. To switch, say where posts belong and add one.

## 10. Session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** closed the review phase, committed on the instance branch and ended the session. Nothing was pushed, merged or released, and no pull request was opened.
**Type:** default
**Why:** whatever runs the agent owns those steps.
