# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria, scope and decisions.

## 2. Correct every guide that describes live AWS — guide-scope

**Source:** `roadmap-item.md`, acceptance criterion 4
**Instruction:** "`README.md`, `docs/ARCHITECTURE.md` and the Claude Code adapter guide describe offline use only."
**Decided:** AC-10 also covers `workflow/README.md`, `docs/product/manual.html`, `docs/product/architecture.html`, the Claude Code prompt, the `package.json` description, and comments and tool descriptions in `tools/src/`.
**Type:** interpretation
**Why:** the item's success is "No code, setting or guide connects to AWS". The manual, for example, tells readers to run `start.sh --aws`, which will no longer work. Only wording changes; tool answers do not (AC-13).
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 3. Keep the optional parts of the backend interface — interface-kept

**Source:** `roadmap-item.md`, `## Out of scope`
**Instruction:** "The connector interface and the Elastic connector, which are Stage 5."
**Decided:** `coverage` and the optional log searches stay in `tools/src/types.ts`, with the code in `tools/src/tools.ts` that uses them. After this change no backend implements `coverage`. Only comments that name live AWS change.
**Type:** interpretation
**Why:** this code connects to nothing, and the Stage 5 connector item needs the same coverage warning. To switch, delete `coverage`, `EvidenceCoverage` and `coverageField`.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 4. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.
