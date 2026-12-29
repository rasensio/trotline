# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. AWS calls, regions and tools count as vendor wording — vendor-wording

**Source:** `roadmap-item.md`, acceptance criterion 1
**Instruction:** "finds no vendor name in `workflow/system-prompt.md`, `workflow/communication-guidelines.md` or `workflow/schemas/` outside a short approved list of examples."
**Decided:** the check also finds names of AWS calls, regions, command line tools and SDKs. The approved list has at most 10 entries, each an example or a text that the tools return.
**Type:** interpretation
**Why:** the item's problem is that "the agent looks for things other sources do not have", and an example such as `CreateAccessKey` causes that without naming AWS. To switch, check only names of vendors and products.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 3. The adapter's preamble is made neutral too — preamble

**Source:** `roadmap-item.md`, "Executive Summary" and acceptance criterion 5; `.aidlc/roadmap/backlog/20261227-host-adapters.md`, "Problem"
**Instruction:** "Rewrite the prompt, templates and communication rules without vendor terms" and "The adapter repeats AWS wording"
**Decided:** the AWS wording in `adapters/claude-code/prompt-preamble.md` is removed here. Its rules do not change.
**Type:** interpretation
**Why:** the preamble is the first text of the generated prompt, and it calls the agent an AWS assistant. The later item names this problem but has no criterion for it, so it could be missed. To switch, retire AC-3 and add a criterion to that item.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 4. The safeguards document covers every safeguard — all-safeguards

**Source:** `roadmap-item.md`, acceptance criterion 2, "In plain words" and "What success looks like"
**Instruction:** "lists every phase, stop point, loop-back rule and draft-only rule from before", "keeps every safety rule" and "every safeguard is still there"
**Decided:** the document also lists the other safeguards, such as evidence scope, secrets and visibility gaps, and those of the preamble.
**Type:** interpretation
**Why:** the item promises that every safety rule is kept, and a list of only four kinds would not show it. To switch, leave the other kinds out of the document.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 5. When AWS evidence is present — aws-present

**Source:** `roadmap-item.md`, acceptance criterion 4
**Instruction:** "is loaded only when AWS evidence is present."
**Decided:** at least one AWS source is available or failed to load. Absent and empty sources do not count.
**Type:** interpretation
**Why:** `cloudTrail` counts as failed when one of its two files cannot be loaded, and the other tools can still return records of the other file. The agent then needs the advice. An empty source has nothing to advise on. To switch, count only available sources.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 6. The catalog's short name leaves the core workflow — catalog-name

**Source:** `roadmap-item.md`, "What success looks like"
**Instruction:** "The core workflow names no vendor"
**Decided:** "TTC", short for Threat Technique Catalog for AWS, is replaced by neutral words, and `workflow/schemas/ttc-coverage.md` is renamed. The AWS guidance names the catalog. The catalog itself does not change.
**Type:** interpretation
**Why:** `tools/src/__tests__/neutral-tools.test.ts` already counts TTC as a vendor name. The later item `20261227-current-tactics` names the old file as a starting point, and will find the new one in the same folder. To switch, put the name on the approved list.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 7. The session ends after requirements — phase-end-turn

**Source:** aidlc-requirements, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, requirements.

## 8. The sources are listed before a scope is declared — list-before-scope

**Source:** `requirements.md`, AC-9 and AC-10; `workflow/system-prompt.md`, "Evidence scope"
**Instruction:** "requires a call of `list_sources` before any other evidence tool, and a coverage report in the output of the phase, also when the phase is blocked" and "If the analyst has named none, ask for them, and do not begin the analysis."
**Decided:** Phase 1 calls `list_sources` and gives the coverage report also when the analyst has named no scope yet. The rule against analysis stays word for word.
**Type:** interpretation
**Why:** the call returns counts, times and gaps, and no event, so it is not analysis. Without it a blocked Phase 1 could not give the report. To switch, let the prompt ask for the scopes first.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 9. The session ends after design — phase-end-turn

**Source:** aidlc-design, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, design.

## 10. One session does all tasks — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session, recorded in `implementation-questions.md`.
**Type:** default
**Why:** `task_agents` is not set, and neither the prompt nor the roadmap item names a mode.

## 11. The rule about the primary source also names changes of users and roles — primary-source

**Source:** `design.md`, section 3, the row for "CloudTrail search is the primary evidence source and must be attempted"
**Instruction:** "the search for sign-ins and API activity with `evidence_search` is the primary evidence source and must be attempted"
**Decided:** the prompt says "the search for sign-ins, API activity, and changes of users and roles with `evidence_search`".
**Type:** deviation
**Why:** `sign-in` and `api-activity` are also names of classes, and `user-change` and `role-change` are two others that CloudTrail search covered. With the words of the design, the agent could leave those two out, which AC-6 rules out.

## 12. The session ends after implementation — phase-end-turn

**Source:** aidlc-implementation, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, implementation.

## 13. A real Claude Code session was run with the laptop's login — real-session

**Source:** `code-complete.md`, "Not checked yet"; `aidlc-testing`, "Security Confirmation"
**Instruction:** "Use of real credentials or sensitive data"
**Decided:** ran `adapters/claude-code/start.sh` twice on the synthetic demo bundle, for Phase 1 only. No credential was read, copied or changed.
**Type:** interpretation
**Why:** the maintainer allowed checks by hand with the Claude login on this laptop for the autopilot run (2026-12-28). The evidence is made up. The cost was about 0.73 USD.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 14. The session ends after testing — phase-end-turn

**Source:** aidlc-testing, Completion
**Instruction:** "Run the transition to review, commit, and end the session."
**Decided:** ran the transition to review and ended the session.
**Type:** default
**Why:** the launch prompt names one phase, testing.

## 15. main is not updated in the primary checkout — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. After the fetch, `main` was not behind `origin/main`, so nothing was out of date.

## 16. No release blog post is written — no-blog-post

**Source:** the launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** none written. The release plan says so.
**Type:** default
**Why:** the repository has no blog post and no folder for one, and the earlier deployment records say that this project does not write them.

## 17. Two more rules name changes of users and roles — primary-source

**Source:** `design.md`, section 3, the rows for the other mentions of CloudTrail; code-review F2
**Instruction:** AC-6: "No entry of that document is missing from the workflow or weaker than before."
**Decided:** SG-008 and SG-082 now say "sign-ins, API activity, and changes of users and roles", the words that entry 11 chose for SG-030.
**Type:** deviation
**Why:** with the shorter words the agent could leave `user-change` and `role-change` out when it correlates sources, which AC-6 rules out.

## 18. Two limits of the AWS advice are in the core workflow too — advice-limits

**Source:** `requirements.md`, AC-13; code-review F4
**Instruction:** "It holds no safeguard that is not also in the core workflow."
**Decided:** Phase 2 also says that a known owner of an address is not proof of legitimate use, and Phase 3 that a user agent can be forged. No step is added.
**Type:** interpretation
**Why:** both limit a conclusion, so they count as safeguards, and neither is specific to AWS. To switch, take out the two sentences and their entries, SG-188 and SG-189.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 19. The session ends after review — release-boundary

**Source:** aidlc-code-review, Completion
**Instruction:** "end the session after the transition — no push, pull request, merge or release"
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** review follows testing here, so it is the release phase.
