# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. Which names change inside the answers — open-question

**Source:** `requirements-questions.md`, question 1
**Instruction:** "Which names change inside the answers of `evidence_search`?"
**Decided:** the recommended option: only the fields that match a filter.
**Type:** default
**Why:** filter and answer then agree, with the fewest changes. To switch, change the field names in the answers of `evidence_search`, the prompt and `docs/ocsf-aws-mapping.md`.

## 3. A search without a class filter covers DNS and network too — all-classes-by-default

**Source:** `roadmap-item.md`, "What it is"
**Instruction:** "search all event classes at once"
**Decided:** `evidence_search` and `evidence_aggregate` cover seven classes unless `classes` limits them. Findings stay in `list_findings`.
**Type:** interpretation
**Why:** it is what the sentence says. A finding is an alert about activity, not activity, and has its own tool in PRD section 6. To switch, give `classes` a default without DNS and network.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 4. A filter that a class does not have leaves the class out — class-without-filter

**Source:** `roadmap-item.md`, acceptance criterion 3
**Instruction:** "One search by actor returns that actor's sign-ins, API calls and data access in time order"
**Decided:** DNS and network records have no actor, so a search by actor leaves them out and says so in the answer. The same holds for the other filters in the table of AC-10.
**Type:** interpretation
**Why:** to return them would bury the actor's events. To leave them out silently would break PRD principle 1, "Unknown is not clean".
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 5. The same action in two logs is returned twice — no-joining

**Source:** `roadmap-item.md`, acceptance criterion 3
**Instruction:** "One search by actor returns that actor's sign-ins, API calls and data access in time order"
**Decided:** both records are returned with their source, and groups count each source.
**Type:** interpretation
**Why:** the records are separate evidence, and no shared ID proves that they are one action. Joining them could hide a record.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 6. The sign-ins are tested on the demo bundle — sign-ins-in-demo

**Source:** `roadmap-item.md`, acceptance criterion 3
**Instruction:** "tested on `evidence/sample-incident/`"
**Decided:** the test runs on `evidence/sample-incident` for API calls and data access, and on `evidence/demo-incident` for all three.
**Type:** interpretation
**Why:** `evidence/sample-incident` holds no event from `signin.amazonaws.com`, and the evidence must not change. A test on it alone would pass without showing a sign-in.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 7. What the evidence says is not translated — evidence-keeps-its-words

**Source:** `roadmap-item.md`, "What success looks like" and acceptance criterion 2
**Instruction:** "No tool mentions a vendor" and "fails if a tool name, description or filter contains a vendor name"
**Decided:** source names such as `cloudTrail`, secret markers, `raw`, and the text of the filter `resourceType` of `list_findings` stay as the source or the server settings write them. The description of `resourceType` says so.
**Type:** interpretation
**Why:** criterion 2 names what must be neutral, and answers are not in it. The analyst has to know which log a record is from, and the settings of the scope check use the same source names.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 8. The session ends after requirements — phase-end-turn

**Source:** aidlc-requirements, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, requirements.

## 9. Grouping by a field that a class does not have — class-without-group-field

**Source:** `requirements.md`, AC-10 and AC-12
**Instruction:** "IF a filter is used that a class does not have, THEN THE SYSTEM SHALL leave out the events of that class and name the class and the filter in the answer."
**Decided:** the same holds for the field that `evidence_aggregate` groups by. Grouped by `actor`, DNS lookups and network connections are left out, and the answer names them.
**Type:** interpretation
**Why:** the criterion speaks only of filters. A group `not provided by source` would report a gap in a log that never has the field. To switch, put these events in such a group.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 10. All tools refuse unknown arguments — strict-arguments

**Source:** `requirements.md`, AC-3
**Instruction:** "IF a client uses an old name, THEN THE SYSTEM SHALL refuse the call and not ignore the filter, because an ignored filter looks like a complete answer."
**Decided:** all nine tools refuse every argument that they do not know, not only the two tools and three names of the criterion.
**Type:** interpretation
**Why:** the reason that the criterion gives holds for every tool. No documented argument is refused. To switch, make only the schemas of `evidence_search` and `evidence_aggregate` strict.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 11. The session ends after design — phase-end-turn

**Source:** aidlc-design, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, design.

## 12. All tasks in one session — task-mode

**Source:** `.aidlc/resources/rules/task-agents.md`, Choosing, once per instance
**Instruction:** "Unattended, take the recommendation as the open-question default — so autopilot follows the repo."
**Decided:** One session. No separate agent reviewed the tasks.
**Type:** default
**Why:** `task_agents` is not set in `.aidlc/config.yaml`, and neither the prompt nor `roadmap-item.md` names a mode.

## 13. Tables about earlier changes keep the names of their time — history-keeps-names

**Source:** `requirements.md`, AC-22
**Instruction:** "`docs/ocsf-aws-mapping.md` has a row for each new filter and returned field, none for a removed one, and lists the changed answers"
**Decided:** the tables of filters and returned fields use the new names only. The tables that say how earlier changes differed, such as "Answers that changed to report scopes", still say `query_state` or `principal`, and the text above the newest table says so.
**Type:** interpretation
**Why:** they describe answers that had these names. To switch, replace the names in the tables under "Where results would differ from today".
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 14. The session ends after implementation — phase-end-turn

**Source:** aidlc-implementation, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, implementation.

## 15. The hand checks were run by Claude — live-session-check

**Source:** `code-complete.md`, "Not checked yet"
**Instruction:** "A real Claude Code session with the new names." and "The Docker images of the demo."
**Decided:** ran both on this laptop: the tour and the build of the agent image, and one headless session on the synthetic sample bundle with the existing Claude login. No credential was read or changed.
**Type:** default
**Why:** Rodrigo authorized such checks on 2026-12-28 ("run all checks yourself and keep it going"). The evidence is made up. Results are in `test-results.md`.

## 16. The session ends after testing — phase-end-turn

**Source:** aidlc-testing, Completion
**Instruction:** "Run the transition to review, commit, and end the session."
**Decided:** moved the instance to review and ended the session.
**Type:** default
**Why:** the launch prompt asks for the testing phase only.

## 17. No blog post files — release-post

**Source:** the launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** none written. The release plan says so.
**Type:** default
**Why:** the repository has no blog post, and no earlier deployment record has one.

## 18. The prompt still calls `evidence_search` a CloudTrail search — prompt-wording

**Source:** code-review F6, F14, F15 and F19; `requirements.md`, AC-20; `roadmap-item.md`, "Out of scope"
**Instruction:** "No other wording changes, and every stop and rule stays." and "Prompt wording, beyond the tool names it must use to keep working."
**Decided:** the prompt keeps its wording, as agreed. The reviewer's finding is correct, and a person decides whether to widen AC-20. What is outdated or missing:

- `workflow/system-prompt.md` says "search CloudTrail events" for `evidence_search`, which now covers seven classes.
- `adapters/claude-code/prompt-preamble.md` says "to size CloudTrail queries first" for `evidence_aggregate`, which covers them too.
- `workflow/system-prompt.md` describes `coverage` for one source. The two event tools give a list with an entry for each source.
- `workflow/system-prompt.md`, "Evidence scope", says that `scopes.found` has each scope "in the whole source, whatever your filters". In the two event tools, a filter can leave a source out, and its scopes with it (code-review F19). Phase 1 still tells the agent to read the scopes of each evidence tool.
- The prompt does not mention `classes`, `searched` or `notSearched`, or that a group can count one action from two logs.

**Type:** open-question
**Why:** to correct the prompt changes what was agreed, which only a person may do. The risk is that the agent takes a count over all logs for a count of API calls. The descriptions of the tools, which the agent also gets, state all five points. One session was run, in `test-results.md`, and it counted the actions of one person correctly, but all its searches had `actor`. A search or count without it was not tried.
**To switch:** amend AC-20, correct the points above, run `adapters/claude-code/compose-prompt.sh`, add a test to `neutral-prompts.test.ts`, and add the two `MODIFIED` blocks of entry 19 to the spec delta in the same amendment. This is the recommendation, because it is a small change and the prompt is wrong until then. The alternative is to wait for `20261227-neutral-workflow`. That item is in the backlog behind two others, and its criteria do not cover the preamble or ask the prompt to describe the search over all classes, so they would need both.
**Review:** rejected 2026-12-29 (by Rodrigo Asensio in the autopilot watcher)

## 19. Two sentences of the spec stay too wide — spec-delta

**Source:** code-review F26 and F32; `requirements.md`, "Spec delta"; aidlc-requirements, "Amending a Completed Phase"
**Instruction:** "A completed phase's artifact is changed **only through an amendment**."
**Decided:** the spec delta stays as it is. `.aidlc/specs/evidence-access.md` will keep two sentences that are too wide for `evidence_search` and `evidence_aggregate`: that each result counts the scopes "in the whole source, whatever the filters", and that "every answer from that source includes `coverage` with the three counts". For these two tools, both hold only for the sources that were searched, and `coverage` is a list.
**Type:** open-question
**Why:** no code or answer is affected, and the requirement "Search all event classes at once", which the delta adds, states the right behaviour. From testing onwards, only a person can confirm an amendment.
**To switch:** decide it together with entry 18. If AC-20 is amended, add two `MODIFIED` blocks to the spec delta in the same amendment, one for "Report the scope of every piece of evidence" and one for "Count records that could not be read". If AC-20 stays, the two sentences stay too, and need a roadmap item of their own. The recommendation is the amendment.
**Review:** rejected 2026-12-29 (by Claude (watcher), following Rodrigo's answer to entry 18 in the autopilot watcher)

## 20. The session ends after review — release-boundary

**Source:** aidlc-code-review, Completion; `.aidlc/resources/rules/unattended.md`, "The release boundary"
**Instruction:** "end the session after the transition — no push, pull request, merge or release"
**Decided:** ended the session when the review phase completed.
**Type:** default
**Why:** review follows testing, so it is the release phase. Entries 18 and 19 wait for a person before the merge.

## 21. Sentences about CloudTrail as a log stay in the prompt — cloudtrail-as-a-log

**Source:** `requirements.md`, AC-28
**Instruction:** "Every stop and rule stays, and no other wording changes." and "A test fails when one of these files [...] describes either tool as a CloudTrail search."
**Decided:** only sentences that say what `evidence_search` or `evidence_aggregate` covers are corrected. "CloudTrail search is the primary evidence source and must be attempted" and the two mentions in Phase 4 stay.
**Type:** interpretation
**Why:** they name a log and neither tool, and the first is a rule. They stay true, because a search without `classes` includes CloudTrail. To switch, change these sentences to "search all events", which needs another amendment of AC-28.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 22. The details stand in the system prompt, not in the preamble too — details-once

**Source:** `requirements.md`, AC-28
**Instruction:** "`workflow/system-prompt.md`, `adapters/claude-code/prompt-preamble.md` and the generated prompt [...] describe `evidence_search` and `evidence_aggregate` as they work now"
**Decided:** the system prompt states all five points. In the preamble, only its outdated sentence about sizing CloudTrail queries is corrected. The generated prompt, which the agent reads, holds both files.
**Type:** interpretation
**Why:** the agent never reads the preamble alone, so it gets every point. To switch, copy the new list of the system prompt into the preamble.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 23. The session ends after the reopened design — phase-end-turn

**Source:** aidlc-design, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, design.

## 24. The session ends after the reopened implementation — phase-end-turn

**Source:** aidlc-implementation, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, implementation.

## 25. The hand checks ran again after the prompt correction — live-session-check

**Source:** `code-complete.md`, "Not checked yet"
**Instruction:** "A real Claude Code session with the corrected prompt.", "The Docker images of the demo." and "Linux with Node 22."
**Decided:** ran all three on this laptop, with two headless sessions on the synthetic sample bundle and the existing Claude login. No credential was read or changed.
**Type:** default
**Why:** Rodrigo authorized such checks on 2026-12-28 ("run all checks yourself and keep it going"). The evidence is made up. Results are in `test-results.md`.

## 26. The session ends after the reopened testing — phase-end-turn

**Source:** aidlc-testing, Completion
**Instruction:** "Run the transition to review, commit, and end the session."
**Decided:** moved the instance to review and ended the session.
**Type:** default
**Why:** the launch prompt asks for the testing phase only.

## 27. The session ends after the reopened review — release-boundary

**Source:** aidlc-code-review, Completion; `.aidlc/resources/rules/unattended.md`, "The release boundary"
**Instruction:** "end the session after the transition — no push, pull request, merge or release"
**Decided:** ended the session when the review phase completed. No blog post was written, for the reason in entry 17.
**Type:** default
**Why:** review follows testing, so it is the release phase. No question to a person is open.
