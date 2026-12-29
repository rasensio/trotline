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
**Why:** zsh put the real program before the stand-in on the `PATH`. Two starts used the sign-in of this machine and sent only made-up sample data. No setting was changed, and no credential was read by this session. The same two starts are planned for the testing phase. The permission that entry 10 names covers checks by hand with this sign-in; these two starts were still not intended. A later trial with a stand-in uses a shell that reads no startup file (`zsh -f`, or `bash --noprofile --norc`), and prints `command -v claude` before the first start.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 9. The session ends after implementation — phase-end-turn

**Source:** aidlc-implementation, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, implementation.

## 10. The check ran with the sign-in of this machine — signed-in-check

**Source:** aidlc-testing, Security Confirmation
**Instruction:** "Use of real credentials or sensitive data"
**Decided:** followed the steps of the guide with the Claude Code that is signed in on this machine, two starts.
**Type:** interpretation
**Why:** AC-7 and criterion 3 of the roadmap item ask for this run, and the item names the sign-in and the cost. Claude Code used its own sign-in, as it does for the session that ran the check; no credential was read, changed or recorded. Only the made-up sample data was sent. To switch, a person follows the steps again and replaces the record.
**Permission:** on 2026-12-28 the maintainer told Claude to run the checks by hand of this backlog's autopilot run itself, with the Claude sign-in of this machine named among them. This entry did not cite it when it was written; the review added it (code-review F7).
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 11. No test for the unchanged list and version — unchanged-without-test

**Source:** aidlc-testing, Instructions, step 2, "Unchanged behaviour"
**Instruction:** "each criterion under that heading in `requirements.md` gets a test that passes before the change and after it"
**Decided:** AC-8 is shown by a comparison with the merge base, in an `ac-coverage` block, with no test.
**Type:** deviation
**Why:** a test that fixes the version would fail at the next version change. To switch, add a test that expects the ten names and `2.1.358`.

## 12. The session ends after testing — phase-end-turn

**Source:** aidlc-testing, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ran the transition to review, committed, and ended the session.
**Type:** default
**Why:** the launch prompt asks for the testing phase only.

## 13. The permission for the check is cited after the fact — cite-permission

**Source:** code-review F7
**Instruction:** "In entry 10, name the permission that the session relied on, if there was one, with its date."
**Decided:** named the maintainer's permission of 2026-12-28 in entry 10, and did not start Claude Code again.
**Type:** interpretation
**Why:** the permission is recorded in the maintainer's own notes for Claude, was given for the autopilot run of this backlog, and names checks with this sign-in. It is older than the run. To switch, a person follows the steps of the guide again and replaces the record.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 14. The session ends after review — release-boundary

**Source:** aidlc-code-review, Completion
**Instruction:** "end the session after the transition — no push, pull request, merge or release"
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt asks for the review phase up to the release boundary.
