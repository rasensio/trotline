# Unattended stops

## 1. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. After a fetch, local `main` and this branch have every commit of `origin/main`.

## 2. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 3. A ninth wrong name is corrected too — ninth-name

**Source:** `roadmap-item.md`, "Executive Summary" and "What success looks like"
**Instruction:** "Correct at least eight event names in the AWS mapping pack"; "Every event in the AWS pack has the name that CloudTrail records"
**Decided:** `s3:PutBucketLifecycleConfiguration` becomes `s3:PutBucketLifecycle`, and so does any other name that the full comparison finds wrong. To switch, put the old name back in the pack and take it out of the lists in the two tests.
**Type:** interpretation
**Why:** the item's table has eight names, but its success covers every event. The S3 documentation states the difference, and the sample incident has the recorded name. The old name then gives `noMapping`, which `requirements.md` lists as a risk.

## 4. A name that cannot be confirmed stays in the pack — unconfirmed-names

**Source:** `roadmap-item.md`, AC-1 and "Out of scope"
**Instruction:** "The result says which were wrong and which could not be confirmed."
**Decided:** such a link keeps its name unless a source gives a better one, and the record lists it as not confirmed. No link is removed, also when CloudTrail may not record the event at all. To switch, remove the listed links from the pack.
**Type:** interpretation
**Why:** the item does not say what happens to these names. Keeping them loses nothing, and the item corrects names, not the choice of links.

## 5. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.
