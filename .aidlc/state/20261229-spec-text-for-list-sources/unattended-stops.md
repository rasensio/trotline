# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. Three more tools never have coverage — other-tools-without-coverage

**Source:** `roadmap-item.md`, "What success looks like" and acceptance criterion 3
**Instruction:** "Each of the three requirements is true of the tools on `main`." and "Nothing else in the three requirements changes its meaning."
**Decided:** the corrected sentence about `coverage` also names `get_original`, `inventory_search` and `catalog_lookup`, which never have it and do not give the counts.
**Type:** interpretation
**Why:** the item names only `list_sources`, but the sentence would stay false without the other three. It is the same sentence, no tool changes, and the guides already say this. To switch, take AC-3 and the sentence about the three tools out, and say "except in `list_sources`".
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 3. The session ends after requirements — phase-end-turn

**Source:** aidlc-requirements, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, requirements.

## 4. The session ends after design — phase-end-turn

**Source:** aidlc-design, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, design.

## 5. The task runs in one session — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default — so autopilot follows the repo."
**Decided:** one session.
**Type:** default
**Why:** `task_agents` is not set, and neither the prompt nor the roadmap item names a mode.

## 6. The session ends after implementation — phase-end-turn

**Source:** aidlc-implementation, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, implementation.

## 7. The session ends after testing — phase-end-turn

**Source:** aidlc-testing, Completion
**Instruction:** "Run the transition to review, commit, and end the session."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, testing, and review follows it.

## 8. No release blog post is written — no-blog-post

**Source:** aidlc-code-review, Instructions, step 1, and the launch prompt
**Instruction:** "Before the first pass, make the docs update step 4 of the deployment skill describes, and, where the project writes them, the release's blog post files."
**Decided:** no blog post file and no docs change.
**Type:** default
**Why:** the project has no blog files and no rule that asks for them, and the instruction applies only where the project writes them. The guides are already right.

## 9. main is not updated in the primary checkout — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. After the fetch, `main` and `origin/main` were at the same commit, so nothing was out of date.

## 10. The session ends after review — release-boundary

**Source:** aidlc-code-review, Completion
**Instruction:** "end the session after the transition — no push, pull request, merge or release"
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** review follows testing here, so it is the release phase.
