# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. "Cannot show" means no stored result shows it — cannot-show

**Source:** `roadmap-item.md`, What success looks like
**Instruction:** "Each difference listed in \"Where results would differ from today\" that the sample bundles cannot show has a test of today's answer."
**Decided:** a listed difference gets a test when no stored reference result shows it, even if a new query on the sample bundles could. This adds part of a port number, text that spans two values, and `-` as an S3 address. For the same reason, there is an unreadable time in each of the four log types, a DNS record without a query name, and a finding with neither of its two times.
**Type:** interpretation
**Why:** the item exists because the stored results miss these answers, its AC-2 asks for every filter the document lists, and its AC-1 says "at least". To switch, delete those tests and records; nothing else depends on them.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 3. The missing port is recorded too — missing-port

**Source:** `roadmap-item.md`, acceptance criterion 2
**Instruction:** "states today's answer for each of them, for every filter and grouping mode that `docs/ocsf-aws-mapping.md` says would differ"
**Decided:** the tests also state that `contains: "null"` finds a flow record without a port. The document does not list this, and is not changed here.
**Type:** interpretation
**Why:** `contains` in `network_search` is a listed filter and `NODATA` is a listed record, so the answer is inside the criterion. To switch, delete one test.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 4. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.

## 5. Session ends after design — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once the design was complete; implementation starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the design phase only.

## 6. One session for all tasks — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, Choosing, once per instance
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session, as `implementation-questions.md` records.
**Type:** default
**Why:** `task_agents` is not set, and it changes only how the work is done, not what is built.

## 7. Session ends after implementation — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once the implementation was complete; testing starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only.

## 8. Tests for eight fallbacks that nothing caught — fallback-tests

**Source:** `design.md`, Non-functional requirements, Tests that can fail
**Instruction:** "The changes: each fallback in `principalOf` and `normalize`"
**Decided:** added eight tests for the fallbacks that no test caught, with events built in a temporary folder by the test itself, not added to the fixture.
**Type:** deviation
**Why:** the design expects a failure for each of these changes. The tests record today's answers and change no tool. To switch, delete the last block of the test file.

## 9. Session ends after testing — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once testing was complete; review starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the testing phase only.

## 10. No release blog post — release-blog-post

**Source:** launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** wrote none. The release plan is in `deployment-record.md`, and no docs page applied.
**Type:** interpretation
**Why:** the repository has no blog, no blog post files and no instruction to write them. Starting one would go beyond the roadmap item. Earlier instances, such as `20261227-aws-reference-results`, made the same choice. To switch, say where posts belong and add one.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 11. Session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** closed the review phase, committed on the instance branch and ended the session. Nothing was pushed, merged or released, and no pull request was opened.
**Type:** default
**Why:** whatever runs the agent owns those steps.
