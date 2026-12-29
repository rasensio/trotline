# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. The resource snapshot is a source too — snapshot-in-list

**Source:** `roadmap-item.md`, "What success looks like" and acceptance criterion 1
**Instruction:** "One call shows all evidence and its limits." and "returns scope, time range, event count, unparsed count and missing fields for each source"
**Decided:** `accountState` has an entry. It says that a time range does not apply, and names the resource types that the snapshot lacks in place of missing fields.
**Type:** interpretation
**Why:** the snapshot is evidence, and `SCOPED_SOURCES` already counts it as a source. A list without it would not show all evidence. To switch, leave it out of the list and retire AC-7.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 3. A source with only unusable records is not empty — unusable-is-not-empty

**Source:** `roadmap-item.md`, acceptance criterion 2
**Instruction:** "A source that is absent, a source that is empty and a source that failed to load are three different results."
**Decided:** empty means that the files hold no record at all. A source whose records are all unusable is available, with zero events and the counts of what could not be used.
**Type:** interpretation
**Why:** PRD principle 1, "Unknown is not clean". Something was recorded there and could not be read. To switch, report it as failed.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 4. An absent file of a source with two files is named — absent-file

**Source:** `roadmap-item.md`, acceptance criterion 2
**Instruction:** "A source that is absent, a source that is empty and a source that failed to load are three different results."
**Decided:** `cloudTrail` has two files. When one is there, the source is available, and the entry names the other as absent. When one cannot be loaded, the source failed.
**Type:** interpretation
**Why:** without the file of data events, reads of stored files can be missing from the log, and the entry would look complete. To switch, leave out the names of absent files.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 5. What counts as a missing field — missing-fields

**Source:** `roadmap-item.md`, acceptance criterion 1
**Instruction:** "returns [...] missing fields for each source"
**Decided:** each field that at least one event lacks, with the number of these events, and values that cannot be read apart. The rule is that of the lists `notProvided` and `notReadable`, and the names are those of `evidence_search` and `list_findings`.
**Type:** interpretation
**Why:** in `evidence/sample-incident`, 135 of 167 data access events name no source address. A list of only the fields that every event lacks would hide this. To switch, list the names without counts.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 6. The prompt names the tool but does not require it — prompt-lists-tool

**Source:** `roadmap-item.md`, "Recommendation"; `.aidlc/roadmap/backlog/20261227-neutral-workflow.md`, acceptance criterion 3
**Instruction:** "Phase 1 of the workflow will require it." and "Phase 1 in `workflow/system-prompt.md` requires `list_sources` and a report of available sources and gaps."
**Decided:** the list of tools in the Claude Code prompt gets the new name. No step or rule changes.
**Type:** interpretation
**Why:** the prompt says "These are your only tools", which would be untrue without the name. The step in Phase 1 is an agreed criterion of the later item.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 7. The session ends after requirements — phase-end-turn

**Source:** aidlc-requirements, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, requirements.

## 8. What the snapshot has and lacks — snapshot-types

**Source:** `requirements.md`, AC-7 and AC-10
**Instruction:** "it names the resource types of `inventory_search` that the snapshot does not have" and "IF the files of a source are there and hold no record at all, THEN THE SYSTEM SHALL report it as empty"
**Decided:** a type is missing when its key is not in `account-state.json`. A type with an empty list is there, with zero records. Items under keys that the server does not know are counted in `unknownKind`, so a snapshot with only such keys is available and not empty.
**Type:** interpretation
**Why:** an empty list says that nothing was found, and a missing key says nothing. To switch, treat an empty list as missing too, and leave out `unknownKind` for the snapshot.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 9. The name of the tool in the system prompt — system-prompt-names-tool

**Source:** `requirements.md`, AC-20
**Instruction:** "`adapters/claude-code/prompt-preamble.md` has it in its list of tools, and `adapters/claude-code/prompt.md` is generated again. No step or rule of the prompt changes."
**Decided:** `workflow/system-prompt.md` gets an entry in its list of tools, and the name in the guardrail that repeats this list in brackets. The rule itself, to use only the listed tools, keeps its words. No step is added.
**Type:** interpretation
**Why:** the generated prompt includes this file. Without the name, the guardrail would forbid a tool that the preamble offers, and a test of `20261227-neutral-tools` wants every tool named in it. To switch, take the entry and the name out of the file, and except it in that test.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 10. The session ends after design — phase-end-turn

**Source:** aidlc-design, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, design.

## 11. All tasks in one session — task-agents-mode

**Source:** `.aidlc/resources/rules/task-agents.md`, Choosing, once per instance
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session (unattended default).
**Type:** default
**Why:** `task_agents` is not set, and neither the prompt nor `roadmap-item.md` names a mode.

## 12. A single value under an unknown key is no record — snapshot-single-values

**Source:** `requirements.md`, AC-10; `design.md`, "The snapshot (AC-7)"
**Instruction:** "Items under other keys are counted in `unknownKind`."
**Decided:** a list or an object under an unknown key is counted by its items. A number, text or true/false there counts as nothing, so a snapshot with only `{"version": 3}` is empty.
**Type:** interpretation
**Why:** such a value describes the file and is no record of a resource. To switch, count each one as an item in `snapshotOf()`.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 13. The session ends after implementation — phase-end-turn

**Source:** aidlc-implementation, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, implementation.

## 14. The session ends after testing — phase-end-turn

**Source:** aidlc-testing, Completion
**Instruction:** "Run the transition to review, commit, and end the session."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, testing.

## 15. The spec says ten tools too — spec-delta-count

**Source:** `code-complete.md`, "For the deployment phase"; aidlc-code-review, Instructions, step 4
**Instruction:** "`.aidlc/specs/agent-instructions.md` and `.aidlc/specs/reference-results.md` still say nine tools. The spec delta does not cover them."
**Decided:** added two MODIFIED blocks to the spec delta in `requirements.md`, which change "nine" to "ten" and nothing else. No criterion changes. The close-out folds them into the spec.
**Type:** interpretation
**Why:** this change makes both sentences untrue, and the spec is changed only by folding a delta. To switch, take the two blocks out.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 16. No blog post files — release-post

**Source:** the launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** none written. The release plan says so.
**Type:** default
**Why:** the repository has no blog post and no folder for one, and the earlier deployment records say that this project does not write them.

## 17. Three sentences of the spec need an amendment — spec-delta

**Source:** code-review F4 and F5; aidlc-requirements, "Amending a Completed Phase"
**Instruction:** "A completed phase's artifact is changed **only through an amendment**." and, from testing onwards, "it requires `--confirm`, which only a person can give".
**Decided:** replaces entry 15, whose edit was the wrong route. `requirements.md` is as the requirements phase left it, so the spec will keep three sentences that this change makes untrue:

- `.aidlc/specs/agent-instructions.md`, "Claude Code is the only supported host": the adapter offers "the nine `sec_tools` tools".
- `.aidlc/specs/reference-results.md`, "Detect changes in tool answers": the repository stores the output of "all nine tools".
- `.aidlc/specs/evidence-access.md`, "Count records that could not be read": "every answer from that source includes `coverage`". `list_sources` gives the same counts in the entry of each source, and never has `coverage`.

**Type:** open-question
**Why:** no code, answer, guide or prompt is affected. The guides and the prompt already say the right thing, and only the spec would be out of date. Only a person can confirm an amendment now.
**To switch:** confirm an amendment of `requirements.md` that retires no criterion, has `Reopens: none`, and adds three `MODIFIED` blocks to the spec delta. Two change "nine" to "ten" (`Base: a7e7ad5a` and `Base: 6655bbe0`). The third adds to its requirement: "`list_sources` has no `coverage` and gives the counts in the entry of each source, also when they are zero." If the answer is no, the three sentences stay and need a roadmap item. The recommendation is the amendment.
**Review:** kept 2026-12-29 (by Rodrigo Asensio in the autopilot watcher)

## 18. The session ends after review — release-boundary

**Source:** aidlc-code-review, Completion; `.aidlc/resources/rules/unattended.md`, "The release boundary"
**Instruction:** "end the session after the transition — no push, pull request, merge or release"
**Decided:** ended the session when the review phase completed.
**Type:** default
**Why:** review follows testing, so it is the release phase. Rodrigo answered entry 17, and no other question to a person is open.
