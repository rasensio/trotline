# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input, and measured today's behaviour again, because Okta was merged after the item was written.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. Tests no longer leave out later sources by name — sources-by-name-replaced

**Source:** `roadmap-item.md`, acceptance criterion 1; `docs/ocsf-okta-mapping.md`, "Design faults"
**Instruction:** "With a made-up source registered as above, `before-bundle-manifest.test.ts` passes."
**Decided:** the sentence "Each test leaves out a source by its name. So the next source makes them fail again, and somebody looks at them" no longer holds and is corrected (AC-7).
**Type:** interpretation
**Why:** the two cannot both hold, and the item asks for this one. AC-9 keeps the tests able to find their faults. To switch, drop this item: the tests then stay as Okta left them.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 3. Only documents and stored answers are left to the author — what-the-author-updates

**Source:** `roadmap-item.md`, "What success looks like"
**Instruction:** "Registering a source fails only the tests that name something its author has to write or update."
**Decided:** three test files may still fail: those for the stored answers, `docs/bundle-manifest.md` and `README.md`. A test that would need an edit to itself has to pass. So `manifest-loading.test.ts`, which wants a sample file of every source, no longer fails for a new one.
**Type:** interpretation
**Why:** the item's customer value is that a source needs "its own files and registration". A new source shows in its own tests that its files load, as `okta-source.test.ts` does. To switch, add `manifest-loading.test.ts` to AC-4 and to the document, and let AC-6 allow that one edit.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 4. The type check and a later failure are included — type-check-and-second-failure

**Source:** `roadmap-item.md`, "Problem" and "What success looks like"
**Instruction:** "`npx tsc --noEmit` also failed, in `filter-values.test.ts` and `list-sources.test.ts`."
**Decided:** AC-5 covers the type check. AC-6 covers two tests that fail only after the stored answers are updated, which the item does not mention.
**Type:** interpretation
**Why:** both stop the author in the same way, and both are in test files that this item is about. To switch, retire AC-5 or limit AC-6.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 5. The session ends after the requirements phase — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the requirements phase only, commit on this branch, and stop."
**Decided:** completed the phase, committed and stopped.
**Type:** default
**Why:** the prompt names one phase, and autopilot starts a new agent for the next one.

## 6. The check of the list runs part of the tests again — new-source-check-in-npm-test

**Source:** `requirements.md`, "Running time" and "Risks"
**Instruction:** "A check that needs a whole second test run is not part of it." and "The design chooses a check that compares the list with the tests that really fail."
**Decided:** `npm test` runs the test files that name the list of sources (40, and 44 since code-review F4) twice more, in temporary copies. All test files are run there only once, by hand, in T5.
**Type:** interpretation
**Why:** the requirements rule out a whole second run and leave the choice of the check open. It about doubles the processor time of `npm test`, which took 21 seconds without it. To switch, delete `new-source.test.ts` and the text about it in `docs/adding-a-source.md`, `AGENTS.md`, `vitest.config.ts` and two knowledge entries: the document and the changed tests work without it.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 7. A new AWS source is brought up by the document, not by a failing test — aws-source-reminder

**Source:** `tools/src/__tests__/guidance-for-sources.test.ts:28`
**Instruction:** "Each one is left out by name, so that a new source is looked at here."
**Decided:** the test names the six sources of AWS. `docs/adding-a-source.md` says that a new source of AWS also belongs in the AWS guidance.
**Type:** interpretation
**Why:** AC-4 requires this test to pass for a new source, and a test cannot know its vendor. To switch, retire AC-4 for this test file.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 8. The session ends after the design phase — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the design phase only, commit on this branch, and stop."
**Decided:** completed the phase, committed and stopped.
**Type:** default
**Why:** the prompt names one phase, and autopilot starts a new agent for the next one.

## 9. The new test does the steps for every source that lacks them — steps-for-every-source

**Source:** `design.md`, "The check of the list", step 3
**Instruction:** "In the second copy it also adds the name to the two documents and runs `npm run reference:update`."
**Decided:** the second copy gets the name of every registered source that the two documents lack, and not only of the made-up one.
**Type:** deviation
**Why:** otherwise `new-source.test.ts` fails as soon as somebody registers a real source, which AC-4 rules out. No criterion and no chosen option changes. To switch, do the steps for the made-up name only, and add the test to `docs/adding-a-source.md`.

## 10. The tasks were done in one session — task-mode

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session, recorded in `implementation-questions.md`.
**Type:** default
**Why:** `task_agents` is not set in `.aidlc/config.yaml`.

## 11. The session ends after the implementation phase — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the implementation phase only, commit on this branch, and stop."
**Decided:** completed the phase, committed and stopped.
**Type:** default
**Why:** the prompt names one phase, and autopilot starts a new agent for the next one.

## 12. The session ends after the testing phase — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the testing phase only, commit on this branch, and stop."
**Decided:** completed the phase, moved the instance to review, committed and stopped.
**Type:** default
**Why:** the prompt names one phase, and autopilot starts a new agent for the next one.

## 13. No release blog post is written — release-post

**Source:** aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** wrote none, and said so in `deployment-record.md`.
**Type:** default
**Why:** the launch prompt asks for these files, but the project has no blog or release posts, and earlier deployment records say the same.

## 14. A sentence about updating the stored answers is corrected — when-to-update-answers

**Source:** aidlc-code-review, Instructions, step 1
**Instruction:** "make the docs update step 4 of the deployment skill describes"
**Decided:** `evaluation/README.md` also names a change to the list of sources as a reason to run `npm run reference:update`.
**Type:** interpretation
**Why:** the sentence said "only after" four other changes, which contradicted the step in `docs/adding-a-source.md`. To switch, remove the added words.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 15. The inner test runs have one worker and a low priority — less-work-at-a-time

**Source:** `design.md`, "The check of the list", step 4
**Instruction:** "It runs the chosen test files in both copies at the same time, each with two workers"
**Decided:** one worker each, and all programs of the new test start through `nice -n 10`.
**Type:** deviation
**Why:** with two workers, two of five full runs failed in a test that compares processor times, and none of four without the new test. With the change, 11 of 11 pass. No criterion and no chosen option changes. To switch, set `--maxWorkers=2` and start the programs without `nice`.

## 16. The session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, "The release boundary"
**Instruction:** "At its end, write the deployment record's release plan and end the session. Do not push, open a pull request, merge or release"
**Decided:** wrote the release plan, completed the review, committed and ended the session.
**Type:** default
**Why:** review follows testing here, so it is the release phase. Whatever runs this instance opens the pull request and merges.
