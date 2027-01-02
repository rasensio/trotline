# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input, and checked what it says about today in the code.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. The example source is registered only in a copy — example-not-registered

**Source:** `roadmap-item.md`, acceptance criterion 2
**Instruction:** "A small test source under `tools/src/__tests__/fixtures/` was built by following only the guide"
**Decided:** the example is not a source of the real server. A test registers it in a temporary copy of the project, in the way that the guide says (AC-10, AC-13).
**Type:** interpretation
**Why:** the item calls it a test source and puts it with the test data. Registered for real, every user would see an invented product in `list_sources`, and stored answers would change. To switch, register it in the three files and update the stored answers, which a person has to approve.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 3. An agent with a fresh context does the first trial — agent-trial

**Source:** `roadmap-item.md`, acceptance criterion 2 and "Challenge"
**Instruction:** "The agent's trial finds missing steps, and the check by hand completes the requirement."
**Decided:** the trial is done by an agent that did not write the guide and gets only the guide and a description of the log. It reports each gap and each guess (AC-9).
**Type:** interpretation
**Why:** whoever wrote the guide knows the missing steps and cannot find them. To switch, let the session that writes the guide build the example, and change AC-9.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 4. The guide covers three parts that the item does not name — guide-coverage

**Source:** `roadmap-item.md`, acceptance criterion 1
**Instruction:** "covers the normalizer, mapping pack, field mapping, manifest, test data and checks"
**Decided:** it also covers the returned fields and filters, the registration, and the shared tests and documents that have to change (AC-1, AC-4).
**Type:** interpretation
**Why:** without them the source does not load or `npm test` fails, so nobody could follow the guide to the end, which is what success means in the item. To switch, take them out of AC-1 and retire AC-4.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 5. A person's trial comes after the merge — person-trial

**Source:** aidlc-requirements, Exit criteria; `requirements-questions.md`, question 1
**Instruction:** "When it is something the person must do by hand before the merge, and not a choice, the entry also has a `**Check:** <what to do>. Pass: <what a pass looks like>` line"
**Decided:** option B, by a person. Rodrigo, 2027-01-02: "#54 there is nobody more than me". The pull request does not wait. **No person has done the trial,** and SRC-005 stays open until somebody does. Claude wrote this down at that answer. Before it, option A was taken unattended.
**Type:** open-question
**Why:** nobody who did not build the project is available. Three agents followed the whole guide, a fourth two corrected steps, and the 19 gaps that they reported are fixed.
**The trial, for whoever does it later.** It shows whether someone new to the project can add a log source with the guide alone. They can write TypeScript, and have a Mac or Linux computer with Git and Node.js 22 or later. After the merge, use `main` in place of the branch in step 1. (1) In a terminal, run `cd "$(mktemp -d)" && git clone --branch feat/20261227-add-a-source-guide https://github.com/rasensio/trotline.git && cd trotline && pwd`. If GitHub asks for a sign-in or says that the repository is not found, the person needs access to it first: run `gh auth login`, then the same command with `gh repo clone rasensio/trotline -- --branch feat/20261227-add-a-source-guide` in place of the `git clone` part. (2) Open `docs/adding-a-source.md` in the folder that was printed. (3) Make up a small product with two kinds of event, such as a door lock with "door opened" and "access refused", and add it as a source by following the guide from the start to its last check. You have the project already, so leave out the lines `git clone` and `cd trotline` under "Before you start", and begin with `npm install`. Give your product its own name in place of every placeholder. Step 9 says that a maintainer has to approve the changed stored answers: skip that approval and go on. Use invented data only. Open other files only when the guide sends you there, and ask nobody for help. (4) Write down each place where you were stuck, had to guess or had to look elsewhere. (5) Do not push anything. Send back that list and the last 20 lines that `npm test` printed, without any password or token. If a step fails and the guide does not say what to do, stop there and send the step and its message. Pass: the person reached the end with the guide alone, the events of their product are in an answer of `evidence_search`, and `npm test` passes in their copy
**Review:** kept 2027-01-02 (by Rodrigo Asensio in the autopilot watcher)

## 6. The session ends after the requirements phase — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the requirements phase only, commit on this branch, and stop."
**Decided:** completed the phase, committed on this branch and stopped.
**Type:** default
**Why:** the prompt names one phase, and autopilot starts the next one.


## 7. The session ends after the design phase — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the design phase only, commit on this branch, and stop."
**Decided:** completed the phase, committed on this branch and stopped.
**Type:** default
**Why:** the prompt names one phase, and autopilot starts the next one.


## 8. Every task is done in this session — task-agents

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default — so autopilot follows the repo."
**Decided:** one session. `task_agents` is not set in `.aidlc/config.yaml`, and neither the prompt nor the item names a mode.
**Type:** default
**Why:** it is the recommendation for a repository without that setting. The trial of T2 still goes to agents with a fresh context, because the criteria ask for it.

## 9. Main was merged into this branch before the first task — merge-main

**Source:** the launch prompt; `docs/adding-a-source.md` on `main`
**Instruction:** "Do not push, open a pull request, merge or release."
**Decided:** merged `origin/main` at `710c12d` into this branch, locally. Nothing was merged into `main`.
**Type:** interpretation
**Why:** `20270101-new-source-fails-tests` was merged after this branch started. It created `docs/adding-a-source.md`, the file that this item writes, and changed which tests fail for a new source. A guide written without it would be wrong on the day of its merge. Entry 7 of `20261229-correct-aws-event-names` read the same instruction in the same way. To switch, revert the merge commit and write the guide again for the older tests.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 10. The list of shared files is the one of today, not the one in the design — shared-files

**Source:** `design.md`, "The shared files of step 9"
**Instruction:** "This list comes from the measurement. Implementation compares it again with the example."
**Decided:** the guide lists the three test files that fail since the merge of entry 9, in the table that `new-source.test.ts` reads, and four documents that no test asks for. Step 5 needs no edit in a test, because the type check passes now. The decision register and the criteria are not touched.
**Type:** deviation
**Why:** AC-4 asks for what really has to change. In a copy with a ninth source, tests failed in exactly these three files, and passed when the steps were done. To switch, nothing: the older list is wrong now.

## 11. The copies for the trial had a part of `.aidlc/` — trial-copy

**Source:** `design.md`, "The trial", point 2
**Instruction:** "without `.aidlc/` and `.git/`"
**Decided:** each copy was a new git repository with one commit, and had the guidance, the knowledge, the specs and one old test record of `.aidlc/`, and `.claude/`. It had nothing about this instance. In round 1, one knowledge entry named the folder of the example; later copies left it out.
**Type:** deviation
**Why:** tests of the project read these files and run `git`. Without them, tests fail that the guide does not describe, and the last check of the trial could not pass. To switch, nothing: the trial is over, and `trial-record.md` says what the agents had.

## 12. The test of the example also runs the test that the guide shows — example-test

**Source:** `design.md`, "The tests"
**Instruction:** "Write the three skeletons of the guide to the paths in their first lines."
**Decided:** the test writes every file that the guide shows, also its test data, manifest and mapping pack, and runs the guide's own test beside that of the example. It starts Vitest directly, so the two scripts that run tests are not copied. `time-limits.ts` leaves out the fixture folder as `vitest.config.ts` does, because `new-source.test.ts` would otherwise ask for a test that never runs.
**Type:** deviation
**Why:** the type check alone would not notice a wrong value in the guide. The time stays at about 1.5 seconds. To switch, run only the two other test files in `adding-a-source-example.test.ts`.

## 13. The session ends after the implementation phase — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the implementation phase only, commit on this branch, and stop."
**Decided:** completed the phase, committed on this branch and stopped.
**Type:** default
**Why:** the prompt names one phase, and autopilot starts the next one.

## 14. The session ends after the testing phase — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`; aidlc-testing, "Completion"
**Instruction:** "Complete the testing phase only, commit on this branch, and stop."
**Decided:** completed the phase, ran the transition to review, committed on this branch and stopped. The review was not started.
**Type:** default
**Why:** the prompt names one phase, and autopilot starts the next one.

## 15. Main was merged again before the review — merge-main-again

**Source:** the launch prompt; `docs/adding-a-source.md`, step 6
**Instruction:** "Do not push, open a pull request, merge or release."
**Decided:** merged `main` at `de3dad6` into this branch, locally, as entry 9 did. Nothing was merged into `main`. Step 6 of the guide now has an entry for `SERVICES` in `catalog/load.ts`, step 9 names `workflow/README.md`, and the example's test and document have both forms of an event.
**Type:** interpretation
**Why:** `20270101-okta-events-in-catalog-lookup` was merged into `main` after testing. It lets `catalog_lookup` find an event with its service before it. The guide said that this does not work, and a test on `main` fails for a source without the new entry. To switch, revert the merge commit and `a7c88f9`; the guide is then wrong after the merge.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 16. A test of the Okta pack was corrected — okta-pack-test

**Source:** `docs/adding-a-source.md`, step 9; `requirements.md`, AC-4 and "Out of scope"
**Instruction:** "Making registration simpler, or changing shared tests so that fewer fail. `20270101-new-source-fails-tests` does that."
**Decided:** one test in `tools/src/__tests__/okta-pack.test.ts` now looks only at the events of Okta in an answer, and the test of the guide runs it in its copy (`49f4d4b`).
**Type:** interpretation
**Why:** the test came with the merge of entry 15. It failed for every source that links a technique of the Okta pack, as the guide's own example does. The item that the instruction names is finished, so nobody else would correct it. The guide says that no test file has to change, and this keeps it true. What the test says about Okta is the same. To switch, revert `49f4d4b` and name the test in step 9.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 17. No blog post was written — release-blog-post

**Source:** the launch prompt; `.aidlc/skills/aidlc-code-review.md`, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** no blog post. `deployment-record.md` says so under "Docs".
**Type:** interpretation
**Why:** this project has no blog post files, and no earlier release wrote one.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 18. The session ends after the review phase — release-boundary

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, "The release boundary"
**Instruction:** "Do not push, open a pull request, merge or release"
**Decided:** completed the review with the release plan written, committed and stopped.
**Type:** default
**Why:** this is the planned end of the run. Autopilot owns the pull request and the merge, which waits for entry 5.
