# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. How unknown scope is accepted — open-question

**Source:** `requirements-questions.md`, question 1
**Instruction:** "How does the analyst accept evidence that does not say where it comes from?"
**Decided:** the recommended option: one source at a time, in the analyst's message or in the server configuration.
**Type:** default
**Why:** the item asks for an explicit acceptance in one step. To switch to the configuration only, remove the rule about the analyst's message from `workflow/system-prompt.md`.

## 3. Evidence outside the scope is flagged, not withheld — flag-not-withhold

**Source:** `roadmap-item.md`, acceptance criteria 2 and 3
**Instruction:** "flags evidence outside them" and "Evidence without a scope is reported as blocked until the analyst accepts it".
**Decided:** the server returns this evidence with its status, and the prompt tells the agent to stop and not to analyse it.
**Type:** interpretation
**Why:** both criteria describe a report, and success is a stop "as an account mismatch does today", when the evidence is returned too. The server cannot hear a reply in the chat, so evidence that it withheld could not be accepted in one step. To switch, leave the records out of the answer and keep the counts.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 4. Each record has its own scope — scope-per-record

**Source:** `roadmap-item.md`, acceptance criterion 1
**Instruction:** "Every evidence result reports scope type and ID in place of `account`".
**Decided:** each returned record reports its scope, and each result counts the scopes of the whole source.
**Type:** interpretation
**Why:** the PRD asks that "each piece of evidence reports its scope type and ID". Today's single value is the most common account in CloudTrail, which hides a second account, so criterion 2 could not be met with it.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 5. The caller's account is not the scope — no-caller-fallback

**Source:** `roadmap-item.md`, acceptance criterion 3
**Instruction:** "Evidence without a scope is reported as blocked until the analyst accepts it, never as a match."
**Decided:** a CloudTrail event that does not name its account is of unknown scope. Today it counts for the account of the caller.
**Type:** interpretation
**Why:** a caller can come from another account, so the old value is a guess, and `tools/src/normalizer.ts` already says never to guess a scope. No event in the two sample bundles is affected.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 6. Configured scopes are not widened by a reply — configured-scopes-win

**Source:** `roadmap-item.md`, "Decisions"
**Instruction:** "Where scopes are declared — in server configuration when present, otherwise by the analyst in Phase 1".
**Decided:** when the configuration declares scopes, the agent stops if the analyst names others, and says how to change the configuration. Without configured scopes, a reply can change the scope as it does today.
**Type:** interpretation
**Why:** it is what the sentence says, and the stricter reading. To switch, change that rule in `workflow/system-prompt.md`.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 7. The session ends after requirements — phase-end-turn

**Source:** aidlc-requirements, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, requirements.

## 8. The definition of a scope is in its own file — scope-definition-file

**Source:** `requirements.md`, AC-1
**Instruction:** "`tools/src/types.ts` defines a scope as a type and an ID, or unknown. [...] The normalizer interface uses the same definition."
**Decided:** `tools/src/scope.ts` holds the definition, and `types.ts` exports it. The normalizer interface imports the same file.
**Type:** interpretation
**Why:** both sentences hold, with one definition. The interface cannot import `types.ts`, because `normalizer-neutral.test.ts` forbids vendor names in all that it imports. To switch, move the definition into `types.ts` and relax that test.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 9. Which records are counted — counted-records

**Source:** `requirements.md`, AC-3
**Instruction:** "list every scope found in the whole source that it read, with the number of records of each".
**Decided:** a line that is not JSON is not counted, because no scope can be read from it; `coverage` counts it. A record of an unknown kind is counted. When `get_original` finds no record, it lists the scopes of all five sources that it searched.
**Type:** interpretation
**Why:** it follows the words of the criterion, and shows more rather than less. To switch, count only the records that a tool can return.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 10. The session ends after design — phase-end-turn

**Source:** aidlc-design, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, design.

## 11. One session builds all tasks — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Recommend per `task_agents` in `.aidlc/config.yaml`: **One agent per task** if `per-task`, else **One session**. [...] Unattended, take the recommendation as the open-question default".
**Decided:** one session.
**Type:** default
**Why:** `task_agents` is not set, and nothing else names a mode.

## 12. Evidence of another scope can be left out by a reply, also with configured scopes — leave-out-by-reply

**Source:** `design.md`, section 5
**Instruction:** "The analyst may lift a mismatch by a reply only when nothing is configured, as today: "account 999988887777 is in scope", or "leave out account 999988887777"."
**Decided:** a reply can add a scope to the case only when nothing is configured. A reply that leaves the evidence of a scope out works in both cases.
**Type:** deviation
**Why:** `requirements.md`, "Risks", says of an export with many accounts that the analyst "declares the accounts, or tells the agent to leave the others out", without a condition. With configured scopes, the analyst would otherwise have to declare an account that does not belong to the case, or filter the files. Leaving evidence out never widens the scope. To switch, move the sentence "The analyst can reply that you leave the evidence of a found scope out" behind "Only when no scopes are configured" in `workflow/system-prompt.md`.

## 13. The session ends after implementation — phase-end-turn

**Source:** aidlc-implementation, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, implementation.

## 14. A very long scope ID is not listed — long-scope-id

**Source:** `requirements.md`, AC-3
**Instruction:** "list every scope found in the whole source that it read, with the number of records of each". "IF the list is too long to return in full, THEN THE SYSTEM SHALL say how many scopes it left out, and leave out no status of AC-7."
**Decided:** in `scopes.found`, an ID of more than 256 characters is replaced by its length. The entry keeps its type, status and count, and `scopes.leftOut` counts it.
**Type:** interpretation
**Why:** testing found that one planted record made every answer of its source too long to read. No real ID is that long. To switch, take `withListedIds` out of `scopesField` in `tools/src/tools.ts`.
This was a deviation until the review: AC-3 lets a long list leave scopes out when it says how many and loses no status, and the count was missing (code-review F19).
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 15. The session ends after testing — phase-end-turn

**Source:** aidlc-testing, Completion
**Instruction:** "Run the transition to review, commit, and end the session."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** review follows testing, and the launch prompt names one phase, testing.

## 16. No blog post files — release-post

**Source:** the launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** none written. The release plan says so.
**Type:** default
**Why:** the repository has no blog post, and no earlier deployment record has one.

## 17. A list of scopes has a limit for all its IDs, and the prompt lower limits — scope-list-size

**Source:** `requirements.md`, AC-3 and AC-24; code-review F3
**Instruction:** "list every scope found in the whole source that it read, with the number of records of each"; "IF the list is too long to return in full, THEN THE SYSTEM SHALL say how many scopes it left out, and leave out no status of AC-7.", and "IF the new fields make one longer, its `limit` is lowered."
**Decided:** when the IDs in `scopes.found` have more than 1,000 characters together, the longest are replaced by their length, `idLength` marks them, and `scopes.leftOut` counts them. So an ID of fewer than 256 characters can be left out of the list. The `limit` in the prompt is lower for four tools: `evidence_search` 12 to 10, `s3_access_search` 25 to 24, `dns_search` 22 to 20, `list_findings` 5 to 4.
**Type:** interpretation
**Why:** AC-24 names only the sample bundles. With 20 scopes in a source, planted or real, the longest answers passed the 50,000 characters that Claude Code shows. To switch, raise `MAX_LISTED_IDS` in `tools/src/tools.ts`, put the old limits back in `adapters/claude-code/prompt-preamble.md` and take `PlantedScopes` out of `answer-size.test.ts`.
The autopilot watcher kept this entry on 2026-12-28. Its mark was taken out when the text and the count changed (code-review F15, F19), and the watcher then kept it again. No person has looked at it.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 18. A warning for groups that mix scopes, not a filter by scope — groups-warning

**Source:** `requirements.md`, AC-10; code-review F4
**Instruction:** "say for each group how many of its events are, so that they are not mixed in unseen."
**Decided:** without configured scopes, `evidence_aggregate` returns `note` when CloudTrail holds several known scopes, and the prompt tells the agent not to use the groups while one of them is left out. With configured scopes, the counts of each group say it.
**Type:** interpretation
**Why:** the server does not know which scope the analyst left out. A count for each scope in each group could make an answer very long, and a filter by scope is a new parameter that the item does not ask for.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 19. Review ends at the release boundary — release-boundary

**Source:** aidlc-code-review, Completion
**Instruction:** "Unattended (`AIDLC_UNATTENDED=1`), when review follows testing: this is the release boundary."
**Decided:** the review phase is complete, and the session ends. Nothing was pushed, merged or released.
**Type:** default
**Why:** whatever runs the agent owns the pull request, the merge and the release.
