# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. The timeline value for an unclear sign-in is `unknown` — result-value-unknown

**Source:** `roadmap-item.md`, acceptance criterion 2
**Instruction:** "has a value for a sign-in that shows no result."
**Decided:** the value is `unknown`.
**Type:** interpretation
**Why:** the item leaves the name open. The tools' status already uses this word for the same case (`docs/ocsf-aws-mapping.md`, "What `status_id` says"). To switch, change the word in `workflow/schemas/timeline.md`, regenerate the prompt and adjust the test.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 3. A failed sign-in is `denied` in the timeline — failed-sign-in-denied

**Source:** `roadmap-item.md`, acceptance criterion 2
**Instruction:** "`workflow/schemas/timeline.md` defines Result in the same way"
**Decided:** a failed sign-in gets the existing value `denied`. No value `failed` is added.
**Type:** interpretation
**Why:** `denied` already stands for every call with an `errorCode`, and the item asks for one new value only. To switch, add `failed` to the Result values in `workflow/schemas/timeline.md`, regenerate the prompt and adjust the test.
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

## 6. All tasks done in one session — task-agents-mode

**Source:** `.aidlc/resources/rules/task-agents.md`, Choosing, once per instance
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session. `task_agents` is not set, and neither the prompt nor the roadmap item names a mode.
**Type:** default
**Why:** it is the recommended option, and the review phase still checks the whole change.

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

## 9. No release blog post — release-blog-post

**Source:** launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** wrote none. The release plan is in `deployment-record.md`.
**Type:** interpretation
**Why:** the repository has no blog, no blog post files and no instruction to write them. Starting one would go beyond the roadmap item. Earlier instances made the same choice. To switch, say where posts belong and add one.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 10. Session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** closed the review phase, committed on the instance branch and ended the session. Nothing was pushed, merged or released, and no pull request was opened.
**Type:** default
**Why:** whatever runs the agent owns those steps.
