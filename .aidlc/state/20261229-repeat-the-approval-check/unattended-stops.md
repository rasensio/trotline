# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input. It speaks of a comment at `CLAUDE_CODE_VERSION` that does not exist yet, so `requirements.md` asks for a new one.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. A permission mode counts as a setting that allows the tool — settings-include-mode

**Source:** `roadmap-item.md`, acceptance criterion 1
**Instruction:** "that the user's own settings must not allow the tool"
**Decided:** the guide names both ways a setting can allow the tool: a rule for it, and a permission mode that skips the questions (AC-4).
**Type:** interpretation
**Why:** with either one, the second start could run the call although the list works, and the maintainer would read the result wrongly. It adds only words to the guide. To switch, name only the rule.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 3. The session ends after requirements — phase-end-turn

**Source:** aidlc-requirements, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, requirements.

## 4. The session ends after design — phase-end-turn

**Source:** aidlc-design, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, design.
