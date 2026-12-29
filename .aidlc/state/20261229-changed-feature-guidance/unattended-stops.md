# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. Step 2 of the page also covers changed features — step-two-wording

**Source:** `roadmap-item.md`, What success looks like
**Instruction:** "Requirements for a change in what a feature does list every text that describes it, and allow the meaning of those texts to be corrected."
**Decided:** added AC-4, which the item does not list: step 2 also asks for text that describes how the feature worked before.
**Type:** interpretation
**Why:** step 2 looks only for text that needs the feature to exist, so it would miss the outdated text this item is about. It is one more phrase on the same page. To switch, retire AC-4 and leave step 2 as it is.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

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

## 5. The task is done in one session — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, Choosing, once per instance
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** One session. `task_agents` is not set in `.aidlc/config.yaml`, and neither the prompt nor the roadmap item names a mode.
**Type:** default
**Why:** it is the rule's recommendation, and there is only one small task. The review phase still reads the whole change.

## 6. Session ends after implementation — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once the implementation was complete; testing starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only.

## 7. Session ends after testing — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ran the transition to review and ended the session; the review starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the testing phase only.

## 8. No release blog post — release-blog-post

**Source:** launch prompt, and aidlc-code-review, Instructions, step 1
**Instruction:** "write the deployment record's release plan and the release's blog post files and commit them"
**Decided:** wrote the release plan and no blog post.
**Type:** interpretation
**Why:** the skill asks for posts only "where the project writes them". This repository has no blog, no post files and no instruction to write them. Earlier items decided the same. To switch, say where posts belong and add one.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 9. Session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** ran the transition out of review and ended the session, with no push, pull request, merge or release.
**Type:** default
**Why:** review is the release phase here. Whatever runs the agent owns the release.
