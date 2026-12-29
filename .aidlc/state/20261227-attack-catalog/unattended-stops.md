# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input, and checked its statements about today in the code and its numbers in the official data.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. The AWS entries stay beside the official catalog — aws-entries-stay

**Source:** `roadmap-item.md`, acceptance criterion 2 and "Out of scope"
**Instruction:** "The catalog in `catalog/` contains all 706 active techniques and only the fields the tools use."
**Decided:** today's AWS event links, AWS guidance and 32 AWS-only techniques are kept, separate from the generated data, and the lookup joins them by ID.
**Type:** interpretation
**Why:** the official data has none of them, so a plain replacement would break every lookup by event. The next item, `20261227-mapping-packs`, moves them and needs them to be there. To switch, delete them here and retire AC-14, AC-15 and AC-24.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 3. An event never answers with a revoked ID — event-gives-current-id

**Source:** `roadmap-item.md`, acceptance criterion 3 and "Out of scope"
**Instruction:** "Linking events to techniques, which is the next item."
**Decided:** the links themselves do not change. When a linked ID is revoked, the answer gives the replacement and says that the ID changed, as a lookup by ID does.
**Type:** interpretation
**Why:** the item wants reports with current IDs, and most IDs reach a report through an event. Two lookups in one tool that disagree on `T1562.008` would confuse the agent. To switch, return the linked entry as it is and change AC-15.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 4. A short description, and no detection or mitigation text from MITRE — reduced-fields

**Source:** `roadmap-item.md`, acceptance criterion 2
**Instruction:** "only the fields the tools use"
**Decided:** ID, name, tactics, parent, official page and a short description. The AWS detection and mitigation texts stay.
**Type:** interpretation
**Why:** the full descriptions are about 1 MB, and the techniques of version 20.2 have no detection text. Mitigations are separate objects that today's catalog never took from the source. The official page has the rest. To switch, add the fields to the build and change AC-6.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 5. A lookup by tactic returns a short list — short-tactic-list

**Source:** `roadmap-item.md`, acceptance criterion 2
**Instruction:** "contains all 706 active techniques"
**Decided:** a lookup by tactic gives the ID and the name of each technique. A lookup by ID gives the details.
**Type:** interpretation
**Why:** Stealth alone has 151 techniques, and the stored answer for 22 is already 72,936 bytes, more than Claude Code shows. To switch, return whole entries in parts with a cursor, and change AC-16 and AC-17.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 6. Suggestions for deprecated IDs are not replacements — deprecated-suggestions

**Source:** `roadmap-item.md`, acceptance criterion 3
**Instruction:** "Deprecated techniques without a replacement say so."
**Decided:** all 12 say that there is no official replacement. For the six whose text names other techniques, the answer lists those as suggestions of MITRE.
**Type:** interpretation
**Why:** the data has no replacement link for any of them, and some texts name several techniques, so choosing one would be a guess. Leaving the suggestions out would hide what MITRE says. To switch, drop the last sentence of AC-11.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 7. The session ends after requirements — phase-end-turn

**Source:** aidlc-requirements, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, requirements.

## 8. The session ends after design — phase-end-turn

**Source:** aidlc-design, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, design.

## 9. All tasks run in one session — task-agents

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** One session.
**Type:** default
**Why:** `task_agents` is not set in `.aidlc/config.yaml`, and neither the prompt nor the roadmap item names a mode.

## 10. The session ends after implementation — phase-end-turn

**Source:** aidlc-implementation, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, implementation.

## 11. The session ends after testing — phase-end-turn

**Source:** aidlc-testing, Completion
**Instruction:** "Run the transition to review, commit, and end the session."
**Decided:** ran the transition to review and ended the session.
**Type:** default
**Why:** the launch prompt names one phase, testing, and review follows testing.

## 12. No blog post files — release-post

**Source:** the launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** none written. The release plan says so.
**Type:** default
**Why:** the repository has no blog post and no folder for one, and the earlier deployment records say that this project does not write them.

## 13. The picture of today shows the new numbers — architecture-page

**Source:** aidlc-code-review, Instructions, step 1; `code-complete.md`, "What to know when reviewing"
**Instruction:** "make the docs update step 4 of the deployment skill describes"
**Decided:** corrected "85 techniques" in `docs/product/architecture.html`, with a test. AC-21 does not name this page.
**Type:** interpretation
**Why:** this change made the text untrue, and earlier items kept this picture up to date. To switch, change that line of the page back and remove the test "draw the catalog with its present size" from `catalog-data.test.ts`. Do not revert the whole commit: it also holds the release plan.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 14. The session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** wrote the release plan, completed the review and ended the session. No push, pull request, merge or release.
**Type:** default
**Why:** whatever runs the agent owns the release.
