# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. Folders inside the reference results count too — results-subfolders

**Source:** `roadmap-item.md`, acceptance criterion 1
**Instruction:** "Each of the three tests [...] passes with a `.DS_Store` in its folder."
**Decided:** AC-3 covers `evaluation/reference-results/` and the folders inside it.
**Type:** interpretation
**Why:** the test lists subfolders, and a trial showed that it fails with the file there too. The same filter covers both, so the scope does not grow. To switch, limit AC-3 to the top folder.

## 3. The phase ends here — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session after the requirements phase.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only. Autopilot starts a new agent for the design.
