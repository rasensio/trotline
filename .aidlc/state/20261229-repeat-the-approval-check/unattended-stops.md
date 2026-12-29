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

## 5. All tasks run in one session — open-question

**Source:** aidlc-implementation, Instructions, step 4; `.aidlc/resources/rules/task-agents.md`
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** One session (unattended default).
**Type:** default
**Why:** `task_agents` is not set, and neither the prompt nor the item names a mode.

## 6. The primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop.

## 7. The commands stand in four blocks with sentences between them — commands-in-blocks

**Source:** `design.md`, "The commands"
**Instruction:** one block of commands with comments in it
**Decided:** four blocks, with the text of the comments as sentences before them. No command changed.
**Type:** deviation
**Why:** zsh by default does not accept a pasted comment line. No criterion asks for one block. To switch, join the blocks.

## 8. The real Claude Code was started twice by mistake — unintended-start

**Source:** this session's own trial of the commands, not a listed stop
**Instruction:** none. The trial was meant to use a stand-in.
**Decided:** kept the result as a note in `code-complete.md`, and did not count it for AC-7.
**Type:** interpretation
**Why:** zsh put the real program before the stand-in on the `PATH`. Two starts used the sign-in of this machine and sent only made-up sample data. No setting was changed, and no credential was read by this session. The same two starts are planned for the testing phase.

## 9. The session ends after implementation — phase-end-turn

**Source:** aidlc-implementation, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, implementation.
