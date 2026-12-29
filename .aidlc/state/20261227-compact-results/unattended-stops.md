# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. A default answer may hold fewer than 100 events — default-limit

**Source:** `roadmap-item.md`, acceptance criterion 4
**Instruction:** "A default result at the default limit stays under 50,000 characters for both bundles under `evidence/`."
**Decided:** the default of `limit` may become lower than 100, and the design chooses it. The criterion holds whatever the filters.
**Type:** interpretation
**Why:** 100 events without the original still take up to 95,980 characters. The cursor makes every other event reachable. To switch, keep 100 and shorten the events further.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 3. Sizes are compared without what later changes added — size-comparison

**Source:** `roadmap-item.md`, acceptance criterion 2
**Instruction:** "compares sizes with the Stage 0 reference results: with the same events, no default result is larger."
**Decided:** the comparison with Stage 0 covers the five search tools and leaves out `scopes`, `searched`, `notSearched`, `coverage` and the old `account`. A second criterion compares whole answers with those stored just before this change.
**Type:** interpretation
**Why:** later items added about 450 characters of safety information to every answer. An answer with no event or one event is larger than at Stage 0 for that reason alone, and removing the information would weaken a safeguard. The events themselves are compared in full.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 4. The compact event keeps the sign-in result and the sign of a secret — kept-from-raw

**Source:** `roadmap-item.md`, "Cost and risk" and "Challenge"
**Instruction:** "The main risk is leaving out a field the agent needed." and "The compact form must therefore name fields it left out that carry a value."
**Decided:** a sign-in event says whether it failed, and an event says when a left-out field holds a known kind of secret.
**Type:** interpretation
**Why:** the agent's instructions read both from `raw` today. All 16 failed sign-ins of the demo bundle have no error code, so without this they would look like successes. To switch, name only the fields, and let the agent look up each sign-in.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 5. Tools that return no events keep their answers — other-tools

**Source:** `roadmap-item.md`, acceptance criteria 1 and 3
**Instruction:** "Default results from `tools/src/tools.ts` omit the original record" and "Every limited result states the total match count"
**Decided:** both apply to the five search tools. `inventory_search` keeps `attributes`, `evidence_aggregate` keeps returning every group, and `catalog_lookup` is not shortened.
**Type:** interpretation
**Why:** the item is about events. These tools do not cut their answers, and `get_original` cannot look up an inventory record, so leaving out `attributes` would lose it. The longest catalog answer, 72,923 characters, is recorded under "Out of scope" in `requirements.md`.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 6. The session ends after requirements — phase-end-turn

**Source:** aidlc-requirements, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, requirements.

## 7. A hyphen counts as an empty value in two logs — hyphen-is-empty

**Source:** `requirements.md`, AC-2
**Instruction:** "Fields that are empty or `null`, and values that the event shows under another name, are not named."
**Decided:** in S3 access logs and flow logs, a field that holds only `-` is empty, so it is not named in `notShown`.
**Type:** interpretation
**Why:** these logs write `-` for a missing value, and the tools already report it as `not provided by source`. No evidence is hidden.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 8. The session ends after design — phase-end-turn

**Source:** aidlc-design, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, design.

## 9. One session does all tasks — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, Choosing, once per instance
**Instruction:** "Unattended, take the recommendation as the open-question default — so autopilot follows the repo."
**Decided:** one session, recorded in `implementation-questions.md`.
**Type:** default
**Why:** `task_agents` is not set, and neither the prompt nor the roadmap item names a mode.

## 10. The session ends after implementation — phase-end-turn

**Source:** aidlc-implementation, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, implementation.

## 11. The checks that implementation left open were run here — hand-checks

**Source:** `code-complete.md`, "Not checked yet"
**Instruction:** "A real Claude Code session with the new prompt."
**Decided:** ran it, with the Docker images and Linux with Node 22, on this laptop. The session used the local Claude login and the synthetic demo evidence.
**Type:** default
**Why:** Rodrigo's standing permission of 2026-12-28 for checks by hand in autopilot runs covers the local login and local Docker. The results are in `test-results.md`.

## 12. The session ends after testing — phase-end-turn

**Source:** aidlc-testing, Completion
**Instruction:** "Run the transition to review, commit, and end the session."
**Decided:** moved the instance to review and ended the session without starting it.
**Type:** default
**Why:** review follows testing, and the launch prompt names one phase, testing.

## 13. No release blog post — release-blog-post

**Source:** the launch prompt, and aidlc-code-review, Instructions, step 1
**Instruction:** "write the deployment record's release plan and the release's blog post files and commit them"
**Decided:** wrote the release plan and no blog post.
**Type:** interpretation
**Why:** the skill asks for posts only "where the project writes them". This repository has no blog, no post files and no instruction to write them. Earlier items decided the same. To switch, say where posts belong and add one.
**Review:** kept 2026-12-29 (kept by the autopilot watcher, not a person)

## 14. The size test stays in `evaluation/__tests__/` — size-test-folder

**Source:** `requirements.md`, AC-12; `code-review.md.review.md`, F6
**Instruction:** "A test in `tools/src/__tests__/` compares the size of the default form with the Stage 0 reference results"
**Decided:** the test stays in `evaluation/__tests__/before-compact-results.test.ts`, where the design put it.
**Type:** deviation
**Why:** only the folder differs. The test makes the comparison, `npm test` runs it, and the stored results that it reads are in `evaluation/`. To switch, move the file and correct its paths.

## 15. The session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, "The release boundary"
**Instruction:** "At its end, write the deployment record's release plan and end the session. Do not push, open a pull request, merge or release"
**Decided:** completed the review, committed, and ended the session. Nothing was pushed.
**Type:** default
**Why:** review is the release phase here, and the runner owns the pull request, the merge and the release.
