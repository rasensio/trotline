# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input, and checked today's behaviour in the code.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. The event types are named one by one — okta-event-types

**Source:** `roadmap-item.md`, acceptance criterion 1
**Instruction:** "converts sign-in, multi-factor, user, credential, role and application events"
**Decided:** AC-1 names 44 event types as the minimum in these six families, from Okta's published list (`https://developer.okta.com/docs/okta-event-types.csv`, read on 2027-01-01). Group membership counts as a change of a user. Other types are counted as of an unknown kind.
**Type:** interpretation
**Why:** the published list has more than 1,200 types, and without names nobody can test whether a family is covered. To switch, add or remove names in AC-1.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 3. The pack covers a stolen-identity incident — okta-pack-coverage

**Source:** `roadmap-item.md`, acceptance criterion 2
**Instruction:** "covers the events the test incident will need, each with a reason and reference"
**Decided:** AC-12 names ten events that must be linked. Each other supported event is linked, or listed in the document with the reason for having no link.
**Type:** interpretation
**Why:** the test incident is the next item and is not written. Its item describes an attacker in an Okta-only incident. If it needs another event, adding one is a change to the pack alone.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 4. Shared tests that fail for one more source are corrected here — shared-tests-corrected

**Source:** `roadmap-item.md`, acceptance criterion 4; `.aidlc/roadmap/inbox/20270101-new-source-fails-tests.md`
**Instruction:** "Any other change is listed in `docs/ocsf-okta-mapping.md` as a design fault."
**Decided:** this item corrects the tests and documents that fail only because a source was added, and lists each as a design fault. It does not wait for the inbox item, which proposes to correct the tests first.
**Type:** interpretation
**Why:** the criterion provides for such changes, and without them `npm test` cannot pass. The inbox item is not accepted into the backlog, and this item does not depend on it. AC-21 keeps the tests as strict as before. To switch, do the inbox item first and bring `main` into this branch: the list of design faults then gets shorter.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 5. Okta files need a manifest and have one record per line — okta-file-form

**Source:** a situation that no listed stop covers; `roadmap-item.md`, "What success looks like"
**Instruction:** "Okta exports load, validate and map to techniques, with no change to the core."
**Decided:** there is no fixed file name for Okta. The manifest names the file, which has one JSON record per line. The document says how to turn a JSON list into lines.
**Type:** interpretation
**Why:** an Okta record does not say which organisation it is from, and only a manifest can state that. The fixed names exist for older AWS bundles. To switch, give the entry in `tools/src/backends/sources.ts` a fixed name.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 6. Stored answers of `list_sources` change — stored-answers-change

**Source:** aidlc-requirements, Exit criteria; `requirements-questions.md`, question 1
**Instruction:** "A risk or note in `requirements.md` whose check is a person's review is an open decision"
**Decided:** option A: the stored answers get one more entry, `okta` with the state `absent`, and no other stored answer changes.
**Type:** open-question
**Why:** it follows the current spec and changes no tool, and it is undone by removing the registration. A person approves changed stored answers before the merge. To switch, answer the question with B.
**Review:** kept 2027-01-01 (by Rodrigo Asensio in the autopilot watcher)

## 7. The pack uses a parent technique for two events — okta-pack-parent-techniques

**Source:** `requirements.md`, AC-12 and AC-20
**Instruction:** "The bundles under `evidence/` are not changed and give the same answers as before from every tool."
**Decided:** `user.lifecycle.create` is linked to T1136 (Create Account) and not to T1136.003 (Cloud Account), and `system.api_token.create` to T1098 (Account Manipulation) and not to T1098.001 (Additional Cloud Credentials). No Okta event is linked to a technique that a stored or frozen answer of `catalog_lookup` holds. Answers about other techniques get the Okta events beside those of CloudTrail.
**Type:** interpretation
**Why:** `catalog_lookup` shows the events of every pack with a technique. A link to T1136.003 was tried in a copy, and the frozen answer for `iam:CreateUser` changed, which AC-20 does not allow. The parent techniques are right, but less exact. To switch, allow that change in AC-20 through an amendment, change the two entries in `catalog/packs/okta.json`, and correct the stored and frozen answers.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 8. All tasks were done in one session — task-agents-mode

**Source:** aidlc-implementation, Instructions, step 4; `.aidlc/resources/rules/task-agents.md`
**Instruction:** "offer it before the first task — or take the mode `task_agents`, the prompt, the roadmap item or a recorded answer already names"
**Decided:** one session did every task.
**Type:** default
**Why:** nothing names a mode, and one session is the default of an unattended run. The review phase still reads the whole change.

## 9. The table of event types has another form than in the design — event-type-rows

**Source:** `design.md`, "Conversion"
**Instruction:** "type Kind = | { class: 3002; activity: number; name?: string; factor?: number }"
**Decided:** each row of `EVENT_TYPES` holds the OCSF numbers and the name as they go into the event, instead of a class and an activity from which they are worked out.
**Type:** deviation
**Why:** with the form in the design, the types of OCSF need a cast, and a test of this repository allows none in a normalizer. The values are the same, and a test has the expected ones written by hand. Only code in `tools/src/okta/` reads the table.

## 10. `is_mfa` is not named as missing — is-mfa-not-expected

**Source:** `design.md`, the expected fields
**Instruction:** the list of expected fields does not name `is_mfa`, which the trial converter always reported as missing
**Decided:** the list in the design was followed, and `is_mfa` is not reported.
**Type:** interpretation
**Why:** no tool returns this field, so no answer changes. To switch, add it to the expected fields in `tools/src/okta/system-log.ts` and to the document.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 11. The session ends after the implementation phase — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the implementation phase only, commit on this branch, and stop."
**Decided:** committed each task on this branch, completed the phase and stopped.
**Type:** default
**Why:** the prompt names one phase, and autopilot starts the next one.

## 12. The session ends after the testing phase — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the testing phase only, commit on this branch, and stop."
**Decided:** completed testing, ran the transition to review, committed and stopped.
**Type:** default
**Why:** the prompt names one phase, and autopilot starts the next one.

## 13. No blog post files were written — release-blog-post

**Source:** the launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** wrote the release plan and no blog post.
**Type:** default
**Why:** the repository has no blog and no release post, and earlier instances recorded the same.

## 14. The session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** completed the review, committed on the instance branch and ended the session. Nothing was pushed, and no pull request was opened.
**Type:** default
**Why:** whatever runs the agent owns the push, the pull request, the merge and the release.
