# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. The lookup is a new tool, `get_original` — open-question

**Source:** `requirements-questions.md`, question 1
**Instruction:** "How does the analyst open the original record behind an event?"
**Decided:** the recommended option, a ninth read-only tool.
**Type:** default
**Why:** the item asks for a lookup by ID that an analyst can use. The start script already allows every tool of this server, so no permission changes. To switch, remove the tool and add an `id` filter to the five search tools.

## 3. Which values count as gaps, and how they are shown — gap-display

**Source:** `roadmap-item.md`, acceptance criterion 2
**Instruction:** "A field the source did not supply is reported as "not provided by source", not as an empty value."
**Decided:** the words replace the empty value, and a list next to the event names the fields. This covers every returned field except five where an empty value is an answer, such as `errorCode`. It also replaces the stand-ins `unknown`, `0` and `Management`. A value that is present but cannot be read is called not readable. Five filters accept the exact words, so that the key of a group can be searched.
**Type:** interpretation
**Why:** the words alone can be planted in a log, and a list alone would leave the empty value. The stand-ins look like real values, which is the problem the item describes. Without the filter rule, searching for a group's key would wrongly answer "nothing found". All other filter values work as before. To switch, change the table of AC-5, or drop AC-7 or AC-9.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 4. A record without a usable time is counted and still returned — unreadable-time

**Source:** `docs/ocsf-aws-mapping.md`, "Required fields that AWS may not supply", rule 5
**Instruction:** "The record cannot become an event. It is counted as a record that could not be converted."
**Decided:** `coverage` counts it separately, and an answer without a time filter still returns it, with an ID.
**Type:** interpretation
**Why:** the previous item kept these records in the answers until they could be counted. Removing them now would hide evidence that an analyst can see today, against the item's goal. To switch, leave out records without a time in `local-bundle.ts` and list the difference.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 5. The changed stored answers need a person's approval — approve-differences

**Source:** `evaluation/README.md`, "Reference results"; `requirements-questions.md`, question 2
**Instruction:** "Every difference must be reviewed and approved before it is merged."
**Decided:** built as if the four kinds of difference in question 2 were approved: an `id` on each event, the words for a gap, the list of missing fields, and new files for `get_original`.
**Type:** open-question
**Why:** the item allows listed differences, but no approval of these is recorded, and only a person can give it. To switch, answer question 2 with another option. The stored files can be restored from `main`.
**Review:** kept 2026-12-28 (by Rodrigo Asensio in the autopilot watcher)

## 6. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.

## 7. The new ID is returned as `original.id` — id-placement

**Source:** `requirements.md`, AC-1, AC-5 and AC-16; `design.md`, Decisions
**Instruction:** "THE SYSTEM SHALL include an `id` of at most 40 characters that no other record in the bundle has"
**Decided:** every event has `original: { "id": … }`, in all five tools. The `id` of a finding stays the ID that GuardDuty wrote.
**Type:** interpretation
**Why:** AC-1 does not say where in the event the `id` stands. A finding already has an `id`, which AC-5 keeps and AC-16 does not allow to move. This placement keeps all three criteria. To switch, change one line in each of the five functions of `aws-shape.ts`, and update the stored answers.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 8. The words for a gap also find records that hold them as a real value — gap-filter

**Source:** `requirements.md`, AC-9
**Instruction:** "THE SYSTEM SHALL find the events that lack that value."
**Decided:** the filter finds those events, and also events whose real value is `not provided by source`. The list next to each event tells them apart.
**Type:** interpretation
**Why:** those events are found by these words today. Leaving them out would let an attacker hide behind that name. To switch, match only the gap in `local-bundle.ts`.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 9. Session ends after design — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once design was complete; implementation starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the design phase only.

## 10. All tasks run in one session — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, Choosing, once per instance
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session for all tasks.
**Type:** default
**Why:** `task_agents` is not set, and neither the prompt nor the roadmap item names a mode, so one session is the recommendation.

## 11. An S3 access time that is no date is returned as the log wrote it — unreadable-s3-time

**Source:** `requirements.md`, AC-7; `design.md`, component 2, rule 3
**Instruction:** "A time that cannot be read is still returned as written."
**Decided:** a time such as `[28/Aug/2026:99:00:00 +0000]` is returned with exactly this text. Before, the tool rewrote it as `2026-08-28T99:00:00Z`.
**Type:** interpretation
**Why:** "as written" is the text of the log, and the rewritten form looks like a date that the log never held. No sample record has such a time. The mapping document lists the difference. To switch, use `isoOfS3Time` for every time in `S3_FIELDS`, in `tools/src/backends/gaps.ts`.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 12. Session ends after implementation — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once implementation was complete; testing starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only.

## 13. Session ends after testing — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once testing was complete and the instance had moved to review; review starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the testing phase only.

## 14. No release blog post — release-blog-post

**Source:** launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** wrote none. The release plan is in `deployment-record.md`, and the docs were already updated during implementation.
**Type:** interpretation
**Why:** the repository has no blog, no blog post files and no instruction to write them. Starting one would go beyond the roadmap item. Earlier instances made the same choice. To switch, say where posts belong and add one.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 15. The branch is not brought up to date with `main` — main-conflict

**Source:** launch prompt; `requirements.md`, Risks
**Instruction:** "Do not push, open a pull request, merge or release."
**Decided:** left `main` out of this branch, although it has moved on and conflicts in `docs/ocsf-aws-mapping.md`. Tried the merge in a separate copy, and wrote the resolution and the result into `deployment-record.md`.
**Type:** interpretation
**Why:** the prompt forbids a merge, and whatever runs the agent brought earlier branches up to date itself. In the trial, the build and all tests passed with both sides kept. The review covers this branch without `main`. To switch, merge `main`, resolve as described, and repeat the review's last pass.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 16. The DNS `limit` in the prompt is lower — dns-limit

**Source:** `requirements.md`, Non-functional requirements, Size; `code-review.md.review.md`, F4
**Instruction:** "If not, those values are lowered."
**Decided:** `dns_search` has the `limit` 22 instead of 30 in the investigator prompt.
**Type:** interpretation
**Why:** a search for `s3` in the sample was longer than Claude Code shows, and gaps made it longer. The agent needs more searches for the same records, but can read each answer. To switch, change the value in `adapters/claude-code/prompt-preamble.md`, run `compose-prompt.sh`, and change `answer-size.test.ts`.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 17. Session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** closed the review phase, committed on the instance branch and ended the session. Nothing was pushed, merged or released, and no pull request was opened.
**Type:** default
**Why:** whatever runs the agent owns those steps.
