# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. The page also says to read it when a statement is corrected — when-to-read

**Source:** `roadmap-item.md`, What success looks like
**Instruction:** "Someone who changes a feature, or corrects a statement about one, is told to check the knowledge entries too."
**Decided:** added AC-4, which the item does not list: the description and the opening of the page also name a corrected statement as a reason to read it.
**Type:** interpretation
**Why:** the page is read only on demand, and today both texts name only changes to a feature. Someone who only corrects a statement would have no reason to open it, so AC-2 alone would not reach them. It is one more phrase in two places. To switch, retire AC-4 and leave both texts as they are.

## 3. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.
