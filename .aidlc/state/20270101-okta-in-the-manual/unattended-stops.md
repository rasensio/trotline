# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input, and checked what it says about today in the code.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. The test checks Okta and OCSF, not every future source — manual-test-reading

**Source:** `roadmap-item.md`, acceptance criterion 4
**Instruction:** "A test in `tools/src/__tests__/` fails when the manual does not name a source outside AWS that the server can load."
**Decided:** the test looks for the two sources outside AWS that exist today, in the statement about today's evidence, and checks that the server has them (AC-7). A source that is added later does not fail it.
**Type:** interpretation
**Why:** the sentence can also mean every source, also later ones. That would add a step to `docs/adding-a-source.md` and change the tests of that guide, which the item does not name. To switch, take the names from the registered sources and add the step to the guide.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 3. What counts as another outdated statement — outdated-statements

**Source:** `roadmap-item.md`, acceptance criterion 3
**Instruction:** "every other outdated statement about evidence, sources and decisions is corrected"
**Decided:** it covers the decisions D-2, D-3, D-4 and D-6, the places that know only an account and no tenant, and the row of Stage 4 (AC-4, AC-5, AC-6).
**Type:** interpretation
**Why:** each is about evidence, sources or decisions, and disagrees with the README, the PRD or a recorded decision. To switch, retire the criterion for the statement that should stay.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 4. The same statement in other files stays — other-files

**Source:** `.aidlc/guidance/changing-or-removing-a-feature.md`, section 1
**Instruction:** "When a statement about a feature is corrected, also after a review finding, look for every other file that repeats it."
**Decided:** looked, and found it in `README.md`, `package.json` and `docs/product/architecture.html`. They are listed under "Out of scope" and not changed.
**Type:** interpretation
**Why:** the item is about the manual, and leaves `architecture.html` out by name. Changing them would go beyond its "What success looks like". To switch, capture an item for these files.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 5. The move of the roadmap item is not committed here — roadmap-move-uncommitted

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "leave it uncommitted; the caller commits"
**Decided:** left `.aidlc/roadmap/backlog/20270101-okta-in-the-manual.md` in this branch as it is.
**Type:** default
**Why:** the move is an open change in the primary checkout, which belongs to the caller.

## 6. The phase ends here — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session after the requirements phase.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only. Autopilot starts a new agent for the design.


## 7. The design phase ends here — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session after the design phase.
**Type:** default
**Why:** the launch prompt asks for the design phase only. Autopilot starts a new agent for the implementation.

## 8. All tasks run in one session — task-agents-mode

**Source:** `.aidlc/resources/rules/task-agents.md`, Choosing, once per instance
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session. `task_agents` is not set, and neither the prompt nor the item names a mode.
**Type:** default
**Why:** it is the recommended option. The review phase still reads the whole change in a fresh session.

## 9. The implementation phase ends here — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session after the implementation phase.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only. Autopilot starts a new agent for the testing.

## 10. The testing phase ends here — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session after the testing phase and its transition to review.
**Type:** default
**Why:** the launch prompt asks for the testing phase only. Autopilot starts a new agent for the review.

## 11. Other files that speak only of AWS stay, and are listed — review-other-files

**Source:** aidlc-code-review, Instructions, step 4; code-review F8 and F9
**Instruction:** "A `minor` finding may instead be `accepted-risk`, with one line saying why."
**Decided:** accepted both. `README.md`, `package.json`, `adapters/claude-code/README.md`, `docs/product/architecture.html`, `docs/product/prd.md` and `docs/adding-a-source.md` are not changed. `deployment-record.md`, "Known after the release", lists the places.
**Type:** interpretation
**Why:** the roadmap item covers only the manual, so changing them would grow its scope. No roadmap item was written, because it belongs in the primary checkout and this session works only in its worktree. To switch, capture an item from that list.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 12. The session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, "The release boundary"
**Instruction:** "At its end, write the deployment record's release plan and end the session. Do not push, open a pull request, merge or release"
**Decided:** wrote the release plan, completed the review, committed and ended the session. There are no blog post files, because this project does not write them.
**Type:** default
**Why:** review follows testing here, so it is the release phase. Whatever runs this instance opens the pull request and merges.
