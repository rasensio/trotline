# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input. Three of its statements about today are no longer true, and `requirements.md` says so under "What happens today".
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. The adapter lists its tools by name — tools-by-name

**Source:** `roadmap-item.md`, acceptance criterion 1
**Instruction:** "The adapter in `adapters/claude-code/` allows exactly the tools the server registers. A test in `tools/src/__tests__/` compares them."
**Decided:** `start.sh` names each of the ten tools instead of the pattern `mcp__sec_tools__*`. The preamble's list is compared too.
**Type:** interpretation
**Why:** a pattern has no list to compare, and approves any later tool without a decision. The item itself asks for this change, and it only narrows what is approved in advance, so it is not a hard stop about permissions. To switch, put the pattern back and compare only the preamble.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 3. The notice moves to where the user starts — notice-place

**Source:** `roadmap-item.md`, "Problem" and acceptance criterion 3
**Instruction:** "No guide tells users that tool results leave their machine" and "say that tool results are sent to Claude Code's model provider"
**Decided:** both files already say it, late or in passing. The notice must now stand before the first command that starts an investigation, and a test checks it.
**Type:** interpretation
**Why:** the item wants "a clear notice" and says that it is easy to forget. Text that users meet after they have started does not do that. To switch, keep the present sentences and test only that they exist.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 4. The start is checked by a test and once by hand — start-check

**Source:** `roadmap-item.md`, acceptance criterion 2
**Instruction:** "The Claude Code adapter starts and lists the new tools."
**Decided:** a test starts the server through the adapter with a stand-in for Claude Code. The testing phase also starts the real Claude Code once and records what it shows.
**Type:** interpretation
**Why:** the automated checks have no Claude Code and no sign-in, and a stand-in alone does not show that the real one accepts the arguments. The agent of the testing phase can do this check on this machine, so no person is needed. To switch, retire AC-5.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 5. The session ends after requirements — phase-end-turn

**Source:** aidlc-requirements, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, requirements.

## 6. The test of the record is written in the testing phase — record-test-later

**Source:** `requirements.md`, AC-5
**Instruction:** "`test-results.md` records the version of Claude Code, the command and what it showed. A test checks that this record exists and has those three parts."
**Decided:** `start-record.test.ts` is written in the testing phase together with the record (task T5). Implementation defers T5 with that reason.
**Type:** interpretation
**Why:** the record is made in the testing phase, so an earlier test would make `npm test` fail for all of implementation. What is tested does not change. To switch, write the test in implementation and let it skip while there is no record.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 7. The session ends after design — phase-end-turn

**Source:** aidlc-design, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, design.

## 8. One session does every task — task-agents

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session, recorded in `implementation-questions.md`.
**Type:** default
**Why:** `task_agents` is not set, and neither the prompt nor the roadmap item names a mode.

## 9. The session ends after implementation — phase-end-turn

**Source:** aidlc-implementation, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, implementation.

## 10. The real Claude Code is started with the machine's sign-in — testing-security

**Source:** aidlc-testing, "Security Confirmation", and `requirements.md`, AC-5
**Instruction:** "This is checked once by hand in the testing phase."
**Decided:** ran `start.sh` once on the bundled sample with the Claude Code already signed in on this machine. No credential was read or changed.
**Type:** interpretation
**Why:** the requirements ask for this run and name its risk: a short message and made-up sample data go to the model. It reaches no production system and deletes nothing. See entry 4.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 11. The session ends after testing — phase-end-turn

**Source:** aidlc-testing, Completion
**Instruction:** "Run the transition to review, commit, and end the session."
**Decided:** ended the session when the phase completed. Review follows testing.
**Type:** default
**Why:** the launch prompt names one phase, testing.

## 12. main is not updated in the primary checkout — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop.

## 13. No release blog post is written — no-blog-post

**Source:** the launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** none written. The release plan says so.
**Type:** default
**Why:** the repository has no blog post and no folder for one, and the earlier deployment records say that this project does not write them.

## 14. The real Claude Code is started twice more — negative-start

**Source:** code-review F2; aidlc-code-review, Instructions, step 4
**Instruction:** "Run the negative trial once more and record it in `test-results.md` as AC-5 is recorded"
**Decided:** started Claude Code twice on the bundled sample with the sign-in of this machine, from a temporary copy of the repository: once with `start.sh` as released and once with a copy of it that lacks one tool. The permission rules in the user's Claude Code settings were read, to see that none allows a `sec_tools` tool. No credential was read, and no setting was changed.
**Type:** interpretation
**Why:** the guide promises that a tool off the list needs approval, and only the real program can show it. The maintainer allowed checks by hand with this sign-in for the autopilot run (2026-12-28). Only made-up sample data went to the model. The cost was about 0.07 USD.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 15. The session ends after review — release-boundary

**Source:** aidlc-code-review, Completion
**Instruction:** "end the session after the transition — no push, pull request, merge or release"
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** review follows testing here, so it is the release phase.
