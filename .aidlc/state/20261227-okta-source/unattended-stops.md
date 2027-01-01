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

## 7. The pack uses a parent technique for two events — okta-pack-parent-techniques

**Source:** `requirements.md`, AC-12 and AC-20
**Instruction:** "The bundles under `evidence/` are not changed and give the same answers as before from every tool."
**Decided:** `user.lifecycle.create` is linked to T1136 (Create Account) and not to T1136.003 (Cloud Account), and `system.api_token.create` to T1098 (Account Manipulation) and not to T1098.001 (Additional Cloud Credentials). No Okta event is linked to a technique that a stored or frozen answer of `catalog_lookup` holds. Answers about other techniques get the Okta events beside those of CloudTrail.
**Type:** interpretation
**Why:** `catalog_lookup` shows the events of every pack with a technique. A link to T1136.003 was tried in a copy, and the frozen answer for `iam:CreateUser` changed, which AC-20 does not allow. The parent techniques are right, but less exact. To switch, allow that change in AC-20 through an amendment, change the two entries in `catalog/packs/okta.json`, and correct the stored and frozen answers.
