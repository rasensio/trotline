# Unattended stops

## 1. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. After a fetch, local `main` has every commit of `origin/main`.

## 2. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 3. Adding a source counts as changing a feature — rename-goes-ahead

**Source:** `roadmap-item.md`, AC-1
**Instruction:** "the requirements sessions of at least three items that started after 2026-12-29 and change a feature are checked. If all of them read the page, nothing is renamed"
**Decided:** `20261227-okta-source` counts as an item that changes a feature. Its requirements session did not read the page, so the rename goes ahead.
**Type:** interpretation
**Why:** the page applies when a feature "changes what it covers". With Okta, evidence and catalog cover more than AWS, and the review of that item applied the page for this reason. Without this item only two counted items are left, which is fewer than the three that the criterion asks for. To switch, close the item without a rename.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 4. The new name — new-name

**Source:** `roadmap-item.md`, AC-2
**Instruction:** "have a name that covers changing and removing"
**Decided:** `changing-or-removing-a-feature`.
**Type:** interpretation
**Why:** it says both words, as "What success looks like" asks. `changing-a-feature` is shorter but leaves removing to be guessed. To switch, change the same places again.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 5. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.

## 6. The main branch of the primary checkout is not updated, at design — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. After a fetch, local `main` has every commit of `origin/main`.

## 7. The test also searches the knowledge entries — old-name-test

**Source:** `requirements.md`, AC-3
**Instruction:** "The test fails when the old name is in the front matter or in the index."
**Decided:** the test also fails when a knowledge entry has the old name.
**Type:** interpretation
**Why:** AC-3 also says that the knowledge entries use the new name, and the open branch of `20270101-specs-in-change-guidance` adds one with the old name. To switch, remove the lines about `.aidlc/knowledge` from the new test.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 8. Session ends after design — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once design was complete; implementation starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the design phase only.

## 9. The main branch of the primary checkout is not updated, at implementation — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. After a fetch, local `main` has every commit of `origin/main`.

## 10. The task is done in this session — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session, not one agent per task.
**Type:** default
**Why:** `task_agents` is not set in `.aidlc/config.yaml`, and neither the prompt nor the roadmap item names a mode.

## 11. Session ends after implementation — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once implementation was complete; testing starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only.

## 12. The main branch of the primary checkout is not updated, at testing — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. After a fetch, this branch has every commit of `origin/main`.

## 13. Session ends after testing — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once testing was complete and moved to review; review starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the testing phase only.

## 14. The main branch of the primary checkout is not updated, at review — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. After a fetch, this branch has every commit of `origin/main`.

## 15. No release blog post is written — release-post

**Source:** aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** wrote none, and said so in `deployment-record.md`.
**Type:** default
**Why:** the launch prompt asks for these files, but the project has no blog or release posts, and earlier deployment records say the same.

## 16. The session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, "The release boundary"
**Instruction:** "At its end, write the deployment record's release plan and end the session. Do not push, open a pull request, merge or release"
**Decided:** wrote the release plan, completed the review, committed and ended the session.
**Type:** default
**Why:** review follows testing here, so it is the release phase. Whatever runs this instance opens the pull request and merges.
