# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input, and checked its statements about today in the files.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. The Northgate key and report are updated too — northgate-included

**Source:** `roadmap-item.md`, "What success looks like" and acceptance criterion 2
**Instruction:** "Every file agrees, and the AWS samples pass against the updated keys."
**Decided:** `northgate-incident.json` and `northgate-incident-good.md` change in the same way as the two keys that the item names.
**Type:** interpretation
**Why:** criterion 1 covers all of `evaluation/answer-keys/`, and this key has the same old tactic and revoked ID. To switch, leave both files and exempt them in AC-1, AC-2, AC-7 to AC-9 and AC-11.

## 3. The parent decides the tactic of an AWS-only entry — parent-decides-tactic

**Source:** `roadmap-item.md`, acceptance criterion 1
**Instruction:** "no use of Defense Evasion as a current tactic"
**Decided:** an AWS-only entry gets the one of Stealth and Defense Impairment that ATT&CK gives its current parent technique. That is Stealth for three entries and Defense Impairment for three.
**Type:** interpretation
**Why:** ATT&CK does not know these entries, so no official answer exists. The rule was tried on all 21 entries and gives exactly one of the two for each. To switch, name the tactic of each of the six by hand in AC-5.

## 4. The labelled AWS-only techniques count as current — extensions-are-current

**Source:** `roadmap-item.md`, acceptance criterion 2
**Instruction:** "use only current technique IDs"
**Decided:** `T1496.A007` stays in the sample key. An ID is current when it is active in ATT&CK or one of the 32 labelled AWS-only techniques.
**Type:** interpretation
**Why:** the PRD keeps these IDs available (CAT-007), and the mapping packs follow the same rule. Replacing it would change what the key expects, not only a name. To switch, use its official parent `T1496` in the key and the report.

## 5. The prompt lists all 15 tactics — full-tactic-list

**Source:** `roadmap-item.md`, acceptance criterion 1
**Instruction:** "finds the same tactic list in `workflow/`, `catalog/` and `evaluation/answer-keys/`"
**Decided:** the system prompt and `technique-coverage.md` list all 15 tactics. This adds Command and Control to the prompt, and replaces "etc." in the format by the full list. An answer key names only the tactics of its incident, so each of them has to be in the list.
**Type:** interpretation
**Why:** the lists are not the same while one lacks a tactic, and the sample key expects Command and Control. The agent gets one more tactic to consider and loses none. To switch, only swap the names and let AC-1 accept partial lists.

## 6. The session ends after requirements — phase-end-turn

**Source:** aidlc-requirements, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, requirements.

## 7. The session ends after design — phase-end-turn

**Source:** aidlc-design, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, design.

## 8. One session does all tasks — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** One session. Recorded in `implementation-questions.md`.
**Type:** default
**Why:** `task_agents` is not set, and neither the prompt nor the item names a mode. It does not change what is built, and the review phase still checks the whole change.

## 9. Tasks are committed on the instance branch — commit-incrementally

**Source:** aidlc-implementation, Instructions, step 7
**Instruction:** "Commit incrementally, one task per commit where you can."
**Decided:** one commit each for T1, T2 and T3 on `feat/20261227-current-tactics`. T4 found nothing to change. Nothing was pushed.
**Type:** default
**Why:** the commits are on the instance branch only.

## 10. The session ends after implementation — phase-end-turn

**Source:** aidlc-implementation, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, implementation.

## 11. The session ends after testing — phase-end-turn

**Source:** aidlc-testing, Completion
**Instruction:** "Run the transition to review, commit, and end the session."
**Decided:** ran the transition to review, committed, and ended the session without starting the review.
**Type:** default
**Why:** the launch prompt names one phase, testing.

## 12. No blog post files — release-post

**Source:** the launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** none written. The release plan says so.
**Type:** default
**Why:** the repository has no blog post and no folder for one, and the deployment record of `20261227-mapping-packs` says that this project does not write them. To switch, say where posts belong and add one.

## 13. The session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** wrote the release plan, completed the review and ended the session. No push, pull request, merge or release.
**Type:** default
**Why:** whatever runs the agent owns the release.
