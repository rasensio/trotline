# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria, scope and decisions.

## 2. The Okta converter is test code — okta-trial-location

**Source:** `roadmap-item.md`, acceptance criterion 3 and Out of scope
**Instruction:** "Tests in `tools/src/__tests__/` convert those fixtures" and "A complete Okta source, which is Stage 4."
**Decided:** the converter for the Okta fixtures lives under `tools/src/__tests__/`, and the running server does not load it.
**Type:** interpretation
**Why:** the item does not say where the converter goes. Beside the server code it would look like supported Okta input. To switch, move the file; Stage 4 can start from it.

## 3. Which five Okta event types — okta-event-types

**Source:** `roadmap-item.md`, acceptance criterion 2
**Instruction:** "cover at least five event types, including a failed sign-in"
**Decided:** five different `eventType` values: session start, session end, multi-factor sign-in, single sign-on and account lock. The failed sign-in is an extra record of the session start type.
**Type:** interpretation
**Why:** Okta records a failed sign-in as a session start with the outcome `FAILURE`, so counting it as a type would leave only four. Account lock is not a sign-in, but it should need a second OCSF class and so tests the interface harder. To switch, replace a fixture and its expected values.

## 4. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.
