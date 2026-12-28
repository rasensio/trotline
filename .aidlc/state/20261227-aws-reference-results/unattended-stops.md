# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria, scope and decisions.

## 2. Which filters must be recorded — filter-scope

**Source:** `roadmap-item.md`, acceptance criterion 1
**Instruction:** "cover all eight tools, all five grouping modes and each search filter"
**Decided:** "each search filter" covers every input parameter of every tool, not only those of `evidence_search`. Error messages for invalid input are left out.
**Type:** interpretation
**Why:** the item says success is a comparison "for every tool, grouping mode and filter" and names a missed filter as its main risk. The stricter reading stays inside that and costs only more stored queries.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 3. Session ends after design — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once design was complete; implementation starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the design phase only.

## 4. One session for all tasks — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, Choosing, once per instance
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session did all six tasks. See `implementation-questions.md`.
**Type:** default
**Why:** `task_agents` is not set, and neither the prompt nor the roadmap item names a mode. The review phase still checks the whole change.

## 5. S3 error query on the demo incident uses a bucket that exists there — s3-errors-bucket

**Source:** `design.md`, The queries
**Instruction:** "`s3_access_search` also | `errorsOnly: true` with `contains: example-config-backup`"
**Decided:** the sample uses that value. The demo uses `contains: riverbend-reports` instead.
**Type:** deviation
**Why:** the demo has no bucket called `example-config-backup`, so the answer would be empty even if `errorsOnly` stopped working. With `riverbend-reports` it is empty only because no request failed. The stored answer is still empty, as the design expects, and no criterion changes.

## 6. Commits on the instance branch — commit-incrementally

**Source:** aidlc-implementation, Instructions, step 7
**Instruction:** "Commit incrementally, one task per commit where you can."
**Decided:** one commit per task on `feat/20261227-aws-reference-results`. T6 changed no code, so it is in the commit that closes the phase. Nothing was pushed.
**Type:** default
**Why:** the rule allows commits on the instance branch only.

## 7. Session ends after implementation — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once implementation was complete; testing starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only.

## 8. Session ends after testing — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ran the transition to review, committed on the instance branch and ended the session. Nothing was pushed.
**Type:** default
**Why:** the launch prompt asks for the testing phase only.

## 9. No release blog post — release-blog-post

**Source:** launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** wrote none. The release plan is in `deployment-record.md`, and the docs were already updated during implementation.
**Type:** interpretation
**Why:** the repository has no blog, no blog post files and no instruction to write them. Starting one would go beyond the roadmap item. The previous instance, `20261227-automated-checks`, made the same choice. To switch, say where posts belong and add one.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 10. The update command cleans the whole results folder — update-removes-all-leftovers

**Source:** `design.md`, Components, 3; code-review F3
**Instruction:** "removes `.json` files in the two bundle folders that no query matches"
**Decided:** it removes every `.json` file under `evaluation/reference-results/` that no query matches. `design.md` now says so.
**Type:** deviation
**Why:** the comparison already reports all of those files, so before this some stayed reported after an update. It deletes only inside the results folder, and git keeps the old files. No criterion changes.

## 11. Session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** closed the review phase, committed on the instance branch and ended the session. Nothing was pushed, merged or released, and no pull request was opened.
**Type:** default
**Why:** whatever runs the agent owns those steps.
