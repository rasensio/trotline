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

## 4. Known texts that pass wrongly — known-passes

**Source:** `roadmap-item.md`, "What success looks like"
**Instruction:** "In every answer key, a report that names no gap fails the score for gaps, and the good sample reports still pass."
**Decided:** added AC-3, for the three texts of the item, and AC-4, for the good sample reports without their section on gaps.
**Type:** interpretation
**Why:** all are reports that name no gap. The good sample report scores 83 without its gaps today. To switch, retire AC-3 or AC-4; no other criterion depends on them.

## 5. Three ways to name each gap — several-forms

**Source:** `roadmap-item.md`, "Challenge"
**Instruction:** "Several forms for each gap reduce this, but do not remove it."
**Decided:** AC-6 asks for at least three sentences in different words for each gap, of which at most one comes from a sample report.
**Type:** interpretation
**Why:** the item names the risk and the remedy, but no number. Without a criterion, words could be so strict that only the sample reports pass. To switch, change the number in AC-6.

## 6. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.
