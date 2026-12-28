# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. "One page" is at most 50 lines and 450 words — one-page-limit

**Source:** `roadmap-item.md`, AC-1
**Instruction:** "exists, fits on one page"
**Decided:** at most 50 lines and 450 words, including the front matter (AC-3).
**Type:** interpretation
**Why:** a criterion needs a limit that a test can check. This is about one printed page, and shorter than most existing layers. To switch, change the two numbers in AC-3 and its test.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 3. This run may add the entry to the guidance index — index-edit

**Source:** aidlc-retrospective, Unattended
**Instruction:** "never rewrite `lessons-digest.md` or `index.yaml`"
**Decided:** kept AC-2, which adds one entry to `.aidlc/guidance/index.yaml` and changes no other entry.
**Type:** interpretation
**Why:** the instruction covers what an unattended retrospective may write. Here the roadmap item itself asks for the entry. The missing `lessons.md` entry stays out of scope.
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
**Decided:** ended the session once design was complete; implementation starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the design phase only.

## 6. The task is done in this session — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, Choosing, once per instance
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session, not one agent per task.
**Type:** default
**Why:** `.aidlc/config.yaml` does not set `task_agents`, so one session is the recommendation. The review phase still checks the whole change.

## 7. Session ends after implementation — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once implementation was complete; testing starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only.

## 8. Session ends after testing — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ran the transition to review and ended the session; review starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the testing phase only.

## 9. No release blog post — release-blog-post

**Source:** launch prompt, and aidlc-code-review, Instructions, step 1
**Instruction:** "write the deployment record's release plan and the release's blog post files and commit them"
**Decided:** wrote the release plan and no blog post.
**Type:** interpretation
**Why:** the skill asks for posts only "where the project writes them". This repository has no blog, no post files and no instruction to write them. The previous items decided the same. To switch, say where posts belong and add one.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 10. Session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** ran the transition out of review and ended the session, with no push, pull request, merge or release.
**Type:** default
**Why:** review is the release phase here. Whatever runs the agent owns the release.
