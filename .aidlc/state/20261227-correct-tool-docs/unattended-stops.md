# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria, scope and decisions.

## 2. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.

## 3. Session ends after design — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once the design was complete; implementation starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the design phase only.

## 4. The task is done in this session — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, Choosing, once per instance
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session, not one agent per task.
**Type:** default
**Why:** `.aidlc/config.yaml` does not set `task_agents`, so one session is the recommendation. The review phase still checks the whole change.

## 5. Session ends after implementation — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once implementation was complete; testing starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only.

## 6. Session ends after testing — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ran the transition to review and ended the session; review starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the testing phase only, and `review_after_testing` is true.

## 7. No release blog post — release-blog-post

**Source:** launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "write the deployment record's release plan and the release's blog post files and commit them"
**Decided:** wrote the release plan and no blog post.
**Type:** interpretation
**Why:** the skill asks for posts only "where the project writes them". This repository has no blog, no post files and no instruction to write them, and the previous item decided the same. To switch, say where posts belong and add one.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 8. Session ends after review — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** ended the session once the review was recorded and closed. Nothing was pushed, merged or released.
**Type:** default
**Why:** whatever runs the agent owns the pull request, the merge and the release.
