# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria, scope and decisions.

## 2. Codex investigations must not load the root file — codex-instruction-isolation

**Source:** `roadmap-item.md`, `## Challenge`
**Instruction:** "The design must show that the investigator instructions win, or start Codex from a folder where the root file is not read."
**Decided:** the requirement (AC-4) is that the root file is not loaded at all. How to start Codex is left to the design.
**Type:** interpretation
**Why:** the item allows either. This one can be checked by listing what Codex loads, and it keeps "write code" instructions away from a read-only investigator. To switch, retire AC-4 and require only that the investigator instructions take precedence.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 3. Correct every reference the move makes false — reference-scope

**Source:** `roadmap-item.md`, acceptance criterion 5
**Instruction:** "References to the old location in `README.md`, `adapters/claude-code/start.sh` and `CONTRIBUTING.md` are correct."
**Decided:** AC-9 also covers the other files that describe the old location: `adapters/claude-code/README.md`, `adapters/codex/config.toml` and `docs/product/prd.md`. `CONTRIBUTING.md` has no such reference today, so it needs no correction.
**Type:** interpretation
**Why:** the item's success needs a "documented new location", and these files would otherwise send readers to the wrong place. It changes wording only.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 4. The documented Codex start covers the CLI only — codex-cli-only

**Source:** `roadmap-item.md`, `## What success looks like`
**Instruction:** "the Codex investigation still works from its documented new location"
**Decided:** the documented way is the Codex CLI with a profile. The IDE extension and desktop app are not covered. `adapters/codex/config.toml` mentions them today, but only to explain the launcher; the Codex guide has always described the CLI alone.
**Type:** interpretation
**Why:** both would read the root `AGENTS.md`, which is now for development, and whether they can use a profile was not checked. Existing CLI users must redo a short setup, which the guide will explain.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 5. Stop after the design phase — phase-end-turn

**Source:** aidlc-design, Completion, and the launch prompt
**Instruction:** "Complete the design phase only, commit on this branch, and stop."
**Decided:** complete the design, commit, release the claim and end the session.
**Type:** default
**Why:** the launch prompt names one phase.

## 6. All tasks done in one session — open-question

**Source:** aidlc-implementation, Instructions, step 4, and `.aidlc/resources/rules/task-agents.md`
**Instruction:** "Unattended, take the recommendation as the open-question default — so autopilot follows the repo."
**Decided:** one session. Recorded in `implementation-questions.md`.
**Type:** default
**Why:** `.aidlc/config.yaml` does not set `task_agents`, and neither the item nor the launch prompt names a mode.

## 7. Stop after the implementation phase — phase-end-turn

**Source:** aidlc-implementation, Completion, and the launch prompt
**Instruction:** "Complete the implementation phase only, commit on this branch, and stop."
**Decided:** complete the implementation, commit, release the claim and end the session.
**Type:** default
**Why:** the launch prompt names one phase.
