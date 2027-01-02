# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input, and checked its statements about today's behaviour in the code.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. Only the service Okta is accepted before an Okta event — only-okta-before-the-type

**Source:** `roadmap-item.md`, acceptance criterion 1
**Instruction:** "`catalog_lookup` gives the same techniques for the event type alone and for `Okta:<event type>`, without regard to letter case."
**Decided:** `Okta:` works only before events of the Okta pack, and no other service works before them (AC-4).
**Type:** interpretation
**Why:** the item names only this form, and a looser match could make a made-up event look known. To switch, retire AC-4.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 3. Other texts about the lookup are corrected too — other-texts-about-the-lookup

**Source:** `roadmap-item.md`, acceptance criterion 4; `.aidlc/guidance/changing-or-removing-a-feature.md`, step 1
**Instruction:** "In the requirements, list every file that describes the feature or tells someone to use it"
**Decided:** `catalog/README.md`, comments in `catalog/` and the spec are corrected where they become untrue, besides the two documents that the item names (AC-9).
**Type:** interpretation
**Why:** they say that the whole name is compared, which is no longer all of it. Only text changes. To switch, retire AC-9.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 4. The session ends after the requirements phase — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the requirements phase only, commit on this branch, and stop."
**Decided:** completed the phase, committed and stopped.
**Type:** default
**Why:** the prompt names one phase, and autopilot starts a new agent for the next one.

## 5. The example for Okta in the tool description has no service — okta-example-without-service

**Source:** `requirements.md`, AC-2; `.aidlc/specs/evidence-access.md`, "Name no vendor in the tools"
**Instruction:** "It says that an event is given as service and operation, and has an example of each. Each example, given as it is written there, returns at least one technique."
**Decided:** the example for Okta is `user.session.start`. The description still says that an event is given as service and operation, which now works for Okta too.
**Type:** interpretation
**Why:** `Okta:user.session.start` would name a vendor in a tool, which the spec and `neutral-tools.test.ts` rule out. "An example of each" is read as one for AWS and one for Okta. To switch, allow this one text in `neutral-tools.test.ts`, change the spec, and change the example.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 6. The session ends after the design phase — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the design phase only, commit on this branch, and stop."
**Decided:** completed the phase, committed and stopped.
**Type:** default
**Why:** the prompt names one phase, and autopilot starts a new agent for the next one.

## 7. The tasks were done in one session — task-mode

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session, recorded in `implementation-questions.md`.
**Type:** default
**Why:** `task_agents` is not set in `.aidlc/config.yaml`.

## 8. Two more sentences were corrected than the design names — more-sentences-corrected

**Source:** `design.md`, "Texts"; `requirements.md`, AC-7 and AC-9
**Instruction:** "No file in 'Files that describe the lookup' says something about the form of an event that is no longer true."
**Decided:** `catalog/README.md`, "Adding a pack", says when a new pack also needs an entry in `SERVICES`. The diagram in `workflow/README.md` says "event links" in place of "AWS links".
**Type:** deviation
**Why:** both files are on the list of the requirements, and both sentences were no longer true. Only text changes.

## 9. The session ends after the implementation phase — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the implementation phase only, commit on this branch, and stop."
**Decided:** completed the phase, committed and stopped.
**Type:** default
**Why:** the prompt names one phase, and autopilot starts a new agent for the next one.

## 10. The session ends after the testing phase — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the testing phase only, commit on this branch, and stop."
**Decided:** completed the phase, moved the instance to review, committed and stopped. Review is not started.
**Type:** default
**Why:** the prompt names one phase, and autopilot starts a new agent for the next one.

## 11. No blog post was written — release-blog-post

**Source:** the launch prompt; `.aidlc/skills/aidlc-code-review.md`, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** no blog post. `deployment-record.md` says so under "Docs".
**Type:** interpretation
**Why:** this project has no blog post files, and no earlier release wrote one.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 12. The session ends after the review phase — release-boundary

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, "The release boundary"
**Instruction:** "Do not push, open a pull request, merge or release"
**Decided:** completed the review with the release plan written, committed and stopped.
**Type:** default
**Why:** this is the planned end of the run. Autopilot owns the pull request and the merge.
