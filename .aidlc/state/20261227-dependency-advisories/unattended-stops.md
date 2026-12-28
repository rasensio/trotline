# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ran the transition to design, committed on the instance branch and ended the session. Nothing was pushed.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.

## 3. Session ends after design — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ran the transition to implementation, committed on the instance branch and ended the session. Nothing was pushed.
**Type:** default
**Why:** the launch prompt asks for the design phase only.

## 4. Tasks run in one session — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, Choosing, once per instance
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** One session (unattended default).
**Type:** default
**Why:** `.aidlc/config.yaml` does not set `task_agents`, and neither the prompt nor the roadmap item names a mode.

## 5. Session ends after implementation — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ran the transition to testing, committed on the instance branch and ended the session. Nothing was pushed.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only.

## 6. Session ends after testing — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ran the transition to review, committed on the instance branch and ended the session. Nothing was pushed. The pull request check, part of AC-2, is recorded as waiting.
**Type:** default
**Why:** the launch prompt asks for the testing phase only.

## 7. No release blog post — release-blog-post

**Source:** launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** wrote none. The release plan is written in `deployment-record.md`.
**Type:** interpretation
**Why:** the repository has no blog, no blog post files and no instruction to write them. Starting one would go beyond the roadmap item. To switch, say where posts belong and add one.
