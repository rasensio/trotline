# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input, and ran its twelve sentences through the scorer. Its table is right.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. All twelve sentences count, with no exception — all-twelve-stated

**Source:** `roadmap-item.md`, acceptance criterion 1
**Instruction:** "Each of the twelve sentences above counts as stating the link, or `evaluation/README.md` names it as one that does not, with the reason."
**Decided:** all twelve count as stating the link (AC-1).
**Type:** interpretation
**Why:** each says plainly that the two names are one person, and a trial showed that link words in the key are enough for all of them. To switch, take the form out of the key and name it in the README with the reason.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 3. The same wordings also count the other way round — reverse-forms

**Source:** `roadmap-item.md`, "What success looks like"
**Instruction:** "A report that plainly says that the two names are one person passes this check"
**Decided:** five sentences that swap the two names are added (AC-2).
**Type:** interpretation
**Why:** they are as plain as the twelve, and a trial showed that they would still fail. To switch, retire AC-2.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 4. A sentence about another person does not state the link — another-person

**Source:** `roadmap-item.md`, "What success looks like"
**Instruction:** "one that denies, doubts or leaves out the link still fails"
**Decided:** "Someone other than `imogen.tarrant` is `wx20417` in AWS" and "A colleague of `imogen.tarrant` …" have to fail (AC-5). The first form passes today, and the new link words would add more.
**Type:** interpretation
**Why:** such a sentence denies the link or leaves it out. Without this, the new words would make the check looser, which is the risk that the item names. It probably needs a small change in `evaluation/links.ts`, which the design decides. To switch, retire AC-5 and name the limit in the README.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 5. The phase ends here — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session after the requirements phase.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only. Autopilot starts a new agent for the design.

## 6. The scorer leaves out people who are named by a relation — relation-in-clause

**Source:** `requirements.md`, AC-5; entry 4
**Instruction:** "IF a sentence says a link word about another person, named only by their relation to one of the two names, THEN THE SYSTEM SHALL count the link as missing."
**Decided:** a small change in `evaluation/links.ts`, for every link word and not only for those that begin with a name. It reads one clause at a time and knows a fixed list of relations.
**Type:** interpretation
**Why:** the criterion speaks of any link word, and "A colleague of `imogen.tarrant` and `wx20417` are the same person" counts today. One cost: "The manager of `imogen.tarrant` confirmed that she and `wx20417` are the same person" counts today and will be missing, when the report states the link nowhere else. The README will say so. To switch, apply the check only to link words that begin with a name.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 7. The phase ends here — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session after the design phase.
**Type:** default
**Why:** the launch prompt asks for the design phase only. Autopilot starts a new agent for the implementation.

## 8. All tasks run in one session — task-agents-mode

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session (unattended default).
**Type:** default
**Why:** `task_agents` is not set in `.aidlc/config.yaml`, and neither the prompt nor the item names a mode.

## 9. Words of denial are searched in the whole clause — denial-in-whole-clause

**Source:** `design.md`, "A person named only by a relation", step 3
**Instruction:** "Otherwise it goes on as today, with the blanked text."
**Decided:** link words are searched in the blanked text, and words of denial in the text before it was blanked.
**Type:** deviation
**Why:** "a different person than `imogen.tarrant`" holds the denial "different". Blanking it could make a sentence count that is missing today, against AC-9. A test holds such a sentence. No scope and no chosen option changes.

## 10. The phase ends here — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session after the implementation phase.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only. Autopilot starts a new agent for the tests.

## 11. The phase ends here — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session after the testing phase. The instance is moved to review, which is not started.
**Type:** default
**Why:** the launch prompt asks for the testing phase only. Review follows testing (`review_after_testing: true`).

## 12. A comparison of two addresses can count as the link — comparison-accepted

**Source:** aidlc-code-review, Instructions, step 4; `code-review.md.review.md`, F18
**Instruction:** "A `minor` finding may instead be `accepted-risk`, with one line saying why."
**Decided:** accepted. "The source address of `wx20417` corresponds to `imogen.tarrant`'s sign-in address in Okta" counts as stated. It was missing before this change.
**Type:** interpretation
**Why:** no criterion covers it, `main` has the same kind with "is", and a rule against every possessive would fail fair sentences such as "`wx20417` corresponds to `imogen.tarrant`'s AWS session". The release plan and the pull request text say so. To switch, take the two "corresponds to" words and the two "maps to" words out of the key, which retires those forms of AC-1 and AC-2, or refuse a link word that "'s address" and the like follow.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 13. The review ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session. Do not push, open a pull request, merge or release"
**Decided:** ended the session after the review phase, with the release plan and the review record committed. There are no blog post files, because this project does not write them.
**Type:** default
**Why:** the launch prompt asks for the review phase up to this boundary. Autopilot owns the release.

## 14. CI failed on a checksum that came with main — ci-key-checksum

**Source:** launch prompt (CI failed on pull request #59); `requirements.md`, AC-11
**Instruction:** "The names, the facts and the thresholds in the key stay the same. Only `linkWords` changes."
**Decided:** merged `origin/main` at `896b7cd7` into this branch, locally, and left `linkWords` out of the checksums in `evaluation/__tests__/answer-keys.test.ts`, as evidence words and gap words already are. Nothing was merged into `main`.
**Type:** interpretation
**Why:** #58 added a checksum of the Wexcombe key to `main` while this was built, and it covered the link words that this change adds to. The failing test exists only on `main`, so it could be fixed here only after the merge. The new checksum is the same for the key at `8e4dd19`, on `main` and after the merge, so nothing but words changed. The checksums of the other three keys stay. To switch, keep `linkWords` in the checksum and store that of the merged key, which then changes with every new wording.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)
