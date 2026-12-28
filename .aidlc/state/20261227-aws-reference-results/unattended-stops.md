# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria, scope and decisions.

## 2. Which filters must be recorded — filter-scope

**Source:** `roadmap-item.md`, acceptance criterion 1
**Instruction:** "cover all eight tools, all five grouping modes and each search filter"
**Decided:** "each search filter" covers every input parameter of every tool, not only those of `evidence_search`. Error messages for invalid input are left out.
**Type:** interpretation
**Why:** the item says success is a comparison "for every tool, grouping mode and filter" and names a missed filter as its main risk. The stricter reading stays inside that and costs only more stored queries.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 3. Session ends after design — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once design was complete; implementation starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the design phase only.
