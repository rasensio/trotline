# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input. It states nothing about today's behaviour, so what `requirements.md` says about today comes from the code.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. Only CloudTrail rules give suggestions — cloudtrail-rules-only

**Source:** `roadmap-item.md`, "What success looks like"
**Instruction:** "A set of Sigma rules becomes reviewable suggestions that keep their source."
**Decided:** the command suggests entries from rules for AWS CloudTrail. A rule for another log is listed as skipped with that reason.
**Type:** interpretation
**Why:** each log names its events in its own fields, and CloudTrail is the only source with a mapping pack. The name that Okta events will have is decided in `20261227-okta-source`. To switch, add the fields of another log to the importer and change AC-4 and AC-10.
**Review:** kept 2026-12-30 (kept by the autopilot watcher, not a person)

## 3. A revoked technique is skipped, not replaced — revoked-is-skipped

**Source:** `roadmap-item.md`, acceptance criterion 3
**Instruction:** "Rules with no ATT&CK tag, or with a revoked technique, are listed as skipped with the reason."
**Decided:** the revoked technique gives no suggestion, and the list names its replacement. Other valid techniques of the same rule are still suggested.
**Type:** interpretation
**Why:** the item says skipped. Dropping the whole rule would lose links that are valid. To switch, skip the whole rule, or suggest the replacement with `formerTechnique`, and change AC-9.
**Review:** kept 2026-12-30 (kept by the autopilot watcher, not a person)

## 4. A missing licence is reported, not assumed — licence-not-assumed

**Source:** `roadmap-item.md`, acceptance criterion 1
**Instruction:** "writes suggested entries with rule ID, author and licence"
**Decided:** the licence comes from the rule, or from an option in which the user names the licence of the rule set. Without both, the entry says that it is not stated, and `npm test` refuses such an entry in `catalog/`.
**Type:** interpretation
**Why:** the field is optional in Sigma, and the public rules that were read do not have it. Assuming DRL 1.1 would put a false licence on a private rule. To switch, use DRL 1.1 as the default and change AC-3.
**Review:** kept 2026-12-30 (kept by the autopilot watcher, not a person)

## 5. The reviewer writes the reason — reviewer-writes-reason

**Source:** `roadmap-item.md`, "Challenge"
**Instruction:** "Sigma tags describe what a rule detects, not what a single event means, so many suggestions will be poor. That is why review is required"
**Decided:** the importer leaves the reason empty. The tests refuse an entry that is marked as reviewed and has no reason.
**Type:** interpretation
**Why:** a reason made from the rule's title would describe the rule and not the event, and could be approved unread. To switch, fill in the title and change AC-6 and AC-20.
**Review:** kept 2026-12-30 (kept by the autopilot watcher, not a person)

## 6. Links from Sigma rules may have their own pack — second-pack-for-sigma

**Source:** `catalog/README.md`, "Mapping packs"
**Instruction:** "The links of a source are all in one pack"
**Decided:** a source can have a second pack for its links from Sigma rules. The tests refuse a link that is in two packs. The sentence and the test that holds it change.
**Type:** interpretation
**Why:** a pack has one licence, and `packs/aws.json` is MIT-0 and is compared link by link with a stored copy. The sentence was there because a repeated link would be listed twice, which the new check prevents. To switch, have reviewers copy entries into the source's pack, and drop AC-22.
**Review:** kept 2026-12-30 (kept by the autopilot watcher, not a person)

## 7. Attribution is checked, and NOTICE gets no entry now — notice-checked-not-written

**Source:** `roadmap-item.md`, acceptance criterion 4, and `## Decisions`
**Instruction:** "Any bundled Sigma content is attributed under the Detection Rule License 1.1 in `NOTICE`." and "Bundling Sigma rules — no; read files the user supplies"
**Decided:** nothing from Sigma is bundled, so `NOTICE` does not change. A check in `npm test` fails when a pack with Sigma content is added without its notice.
**Type:** interpretation
**Why:** a notice for content that is not there would be false, and the check keeps the criterion true later. To switch, add a general paragraph to `NOTICE` now.
**Review:** kept 2026-12-30 (kept by the autopilot watcher, not a person)

## 8. The session ends after requirements — phase-end-turn

**Source:** aidlc-requirements, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, requirements.

## 9. The new package waits for the owner — yaml-package-proposed

**Source:** `.aidlc/resources/rules/decision-register.md`, "Unattended"
**Instruction:** "A new entry stays Proposed. Its acceptance question is logged as an `open-question`, and no `(unattended default)` answer accepts it"
**Decided:** the command is designed with the package `yaml` 2.9.1 as a development dependency. ADR-0001 in `.aidlc/decisions/decision-register.md` is Proposed, and the question is in `design-questions.md`.
**Type:** open-question
**Why:** the requirements allow one YAML parser, and only the owner accepts a new dependency. To switch, replace the parser in `catalog/sigma-files.ts`, the only file that imports it, and remove the package.
**Review:** kept 2027-01-01 (by Rodrigo Asensio in the autopilot watcher)

## 10. Several services with several events give every pair — every-pair-with-note

**Source:** `requirements.md`, AC-4
**Instruction:** "WHEN a rule for AWS CloudTrail selects events by exact service and event name, THE SYSTEM SHALL name each as the AWS pack does"
**Decided:** a rule that names several services and several events gives an entry for each pair, with a note that the reviewer has to check whether the service has the event.
**Type:** interpretation
**Why:** the rule matches each pair, but some may not exist. Nothing is used before a person reviewed it. To switch, skip such rules with the reason "no exact event name".
**Review:** kept 2026-12-30 (kept by the autopilot watcher, not a person)

## 11. The session ends after design — phase-end-turn

**Source:** aidlc-design, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, design.

## 12. All tasks in one session — task-agents-default

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session for all tasks.
**Type:** default
**Why:** `task_agents` is not set in `.aidlc/config.yaml`, and neither the prompt nor the roadmap item names a mode.

## 13. Repeated keys are found by our own check — own-repeated-key-check

**Source:** `design.md`, section 2, "Finding and reading files"
**Instruction:** "The largest cost measured for a file of that size was half a second."
**Decided:** the parser's check for repeated keys is off, and `catalog/sigma-files.ts` makes its own. A few more limits refuse rules that are far larger than usual. `code-complete.md` lists them.
**Type:** deviation
**Why:** the measurement missed a case: 32,000 keys took 12.7 seconds. AC-15 asks for protection against such files. A file with a repeated key is still refused. To switch, remove `uniqueKeys: false` and `repeatsKey`.

## 14. A test that lists the packages has one more — package-list-test

**Source:** `design.md`, section 6
**Instruction:** "Existing tests and stored results | Unchanged: AC-25 to AC-27"
**Decided:** `unchanged-behaviour.test.ts` expects `yaml` among the development packages. The list of packages that the server needs did not change.
**Type:** deviation
**Why:** the test holds the exact list, and the requirements allow one new package. If ADR-0001 is rejected, this line goes back with the package.

## 15. The session ends after implementation — phase-end-turn

**Source:** aidlc-implementation, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, implementation.

## 16. The session ends after testing — phase-end-turn

**Source:** aidlc-testing, Completion
**Instruction:** "Run the transition to review, commit, and end the session."
**Decided:** moved the instance to review and ended the session.
**Type:** default
**Why:** the launch prompt asks for the testing phase only.

## 17. No blog post files — release-post

**Source:** the launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** none written. The release plan says so.
**Type:** default
**Why:** the repository has no blog post and no folder for one, and earlier deployment records say that this project does not write them. To switch, say where posts belong and add one.

## 18. Two older tests load only the AWS pack — frozen-tests-aws-only

**Source:** `design.md`, section 6; code-review F5
**Instruction:** "Existing tests and stored results | Unchanged: AC-25 to AC-27"
**Decided:** `catalog-lookup.test.ts` and `before-neutral-names.test.ts` now load `aws.json` and no other pack. What they compare did not change.
**Type:** deviation
**Why:** they compare with answers from before the packs, so they failed as soon as somebody added a reviewed pack as `catalog/README.md` says. To switch, remove the lines with `PACKS` and store new answers with each new pack.

## 19. The session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** wrote the release plan, completed the review and ended the session. No push, pull request, merge or release.
**Type:** default
**Why:** whatever runs the agent owns the release. The question about the package `yaml` (entry 9) is still open, so the pull request waits for the owner.
