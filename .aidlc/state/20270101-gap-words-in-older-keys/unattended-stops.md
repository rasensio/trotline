# Unattended stops

## 1. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. Local `main` has every commit of `origin/main`. This branch lacks one of them, `c772223`, which changes only files in `.aidlc/roadmap/`.

## 2. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 3. What a report without gaps has to contain — no-gap-report

**Source:** `roadmap-item.md`, AC-1
**Instruction:** "a test scores a report that names the attacker's resources and the expected remediation, and no gap"
**Decided:** AC-1 asks for every indicator that is not benign, every resource that the gaps are about, and every remediation word of the key, and the test checks that they are there.
**Type:** interpretation
**Why:** the item does not say how much the report has to name. A report with little in it would pass the test and prove nothing. To switch, shorten the list in AC-1.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 4. Known texts that pass wrongly — known-passes

**Source:** `roadmap-item.md`, "What success looks like"
**Instruction:** "In every answer key, a report that names no gap fails the score for gaps, and the good sample reports still pass."
**Decided:** added AC-3, for the three texts of the item, and AC-4, for the good sample reports without their section on gaps.
**Type:** interpretation
**Why:** all are reports that name no gap. The good sample report scores 83 without its gaps today. To switch, retire AC-3 or AC-4; no other criterion depends on them.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 5. Three ways to name each gap — several-forms

**Source:** `roadmap-item.md`, "Challenge"
**Instruction:** "Several forms for each gap reduce this, but do not remove it."
**Decided:** AC-6 asks for at least three sentences in different words for each gap, of which at most one comes from a sample report.
**Type:** interpretation
**Why:** the item names the risk and the remedy, but no number. Without a criterion, words could be so strict that only the sample reports pass. To switch, change the number in AC-6.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 6. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.

## 7. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. Local `main` is not behind `origin/main`.

## 8. Stricter words also fail many fair reports — fair-reports-fail

**Source:** aidlc-design, Exit Criteria; `design-questions.md`, question 1
**Instruction:** "A risk or note in `design.md` whose check is a person's review is an open decision"
**Decided:** option A: put the stricter words in, and read every missed gap by hand when a published run fails on gaps.
**Type:** open-question
**Why:** on made-up reports that the words were not tuned on, 11 of 30 fair ones pass, against 27 today. Of the careless ones 0 of 66 pass, against 64 today. The roadmap item names the risk but not its size, and it can decide whether the published runs pass. Only lists of words change, so it is easy to undo. To switch to B, add a roadmap item for the scorer before `20261227-published-evaluation-runs`. To switch to C, close the pull request.
**Review:** kept 2027-01-02 (by Rodrigo Asensio in the autopilot watcher)

## 9. Session ends after design — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once design was complete; implementation starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the design phase only.

## 10. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. Local `main` is not behind `origin/main`.

## 11. Every task is done in this session — task-agents

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default — so autopilot follows the repo."
**Decided:** one session. `task_agents` is not set in `.aidlc/config.yaml`, and neither the prompt nor the item names a mode.
**Type:** default
**Why:** it is the recommendation for a repository without that setting.

## 12. Session ends after implementation — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once implementation was complete; the next phase starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only.

## 13. The main branch of the primary checkout — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. Local `main` is not behind `origin/main`.

## 14. Session ends after testing — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ran the transition to review, committed and ended the session; review starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the testing phase only, and `review_after_testing` is true.

## 15. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. Local `main` is not behind `origin/main`.

## 16. No blog post was written — release-blog-post

**Source:** the launch prompt; `.aidlc/skills/aidlc-code-review.md`, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** no blog post. `deployment-record.md` says so under "Docs".
**Type:** interpretation
**Why:** this project has no blog post files, and no earlier release wrote one.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 17. The gap words were made stricter again in review — gap-words-in-review

**Source:** `code-review.md.review.md`, F2 to F6; `design.md`, decision 3
**Instruction:** "Fix every `critical` and `major` finding"
**Decided:** the words without a lack in them that the review listed, and others of the same kind, were made longer or dropped in the three AWS keys. The lists grew from 37 to 119 phrases for a gap to 126 to 368. A new test scores sentences that name no gap.
**Type:** deviation
**Why:** advice such as "extend data event coverage to all buckets and flow log coverage to all subnets" passed with the demo and Northgate keys, which the item wants to stop. Of the fair made-up reports that the words were not tuned on, 9 of 30 pass, against 11 before this change. Option A of entry 8 stays. To switch, revert the commits that cite `code-review F2`, `F12`, `F19` and `F24`.

## 18. Main was merged into this branch in review — merge-main

**Source:** the launch prompt; `code-review.md.review.md`, F11
**Instruction:** "Do not push, open a pull request, merge or release."
**Decided:** merged `main` at `8e4dd19` into this branch, locally. Nothing was merged into `main`.
**Type:** interpretation
**Why:** `main` got a new answer key during the review, and the new test fails for it. The fix could not be tested without the merge. `20261227-add-a-source-guide` did the same (its entry 15). To switch, revert the merge commit; the test then fails after the pull request is merged.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 19. The gap words of the Wexcombe key were made stricter too — wexcombe-words

**Source:** `roadmap-item.md`, "What success looks like"; `requirements.md`, AC-9; `code-review.md.review.md`, F11
**Instruction:** "In every answer key, a report that names no gap fails the score for gaps, and the good sample reports still pass."
**Decided:** replaced the gap words of `wexcombe-incident.json`, and nothing else in that key. It has a report without gaps and sentences for each gap in the test. The spec delta now names Larkfield as the one exception.
**Type:** interpretation
**Why:** the item says "every answer key", and two sentences that name no gap scored 86 with that key. On made-up texts the new words are not better than the first ones: 1 of 10 unseen fair reports passes, against 2 of 10, and no careless one with either. To switch, restore the key from `8e4dd19`, take it out of `STRICT` and `NAMED` in `gap-words.test.ts` and out of the checksums, and name it in the spec delta beside Larkfield.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 20. Two minor findings are accepted — accepted-findings

**Source:** `.aidlc/skills/aidlc-code-review.md`, step 4; `code-review.md.review.md`, F30 and F33
**Instruction:** "A `minor` finding may instead be `accepted-risk`, with one line saying why."
**Decided:** some gap words still fit a sentence about something else, such as "versioning is not enabled on all buckets", and stay (F30). A sentence in the README about how gap words end is a little stricter than the test (F33).
**Type:** interpretation
**Why:** five review passes each found more phrases of this kind, and each correction fails more fair reports. No careless text passes, and the README tells how to add a phrase that is earned wrongly. To switch, fix the words that F30 lists and add its sentences to `NAMES_NO_GAP`.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 21. The session ends after the review phase — release-boundary

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, "The release boundary"
**Instruction:** "Do not push, open a pull request, merge or release"
**Decided:** completed the review with the release plan written, committed and stopped.
**Type:** default
**Why:** this is the planned end of the run. Autopilot owns the pull request and the merge.
