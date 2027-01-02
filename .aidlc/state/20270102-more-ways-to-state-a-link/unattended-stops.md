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
