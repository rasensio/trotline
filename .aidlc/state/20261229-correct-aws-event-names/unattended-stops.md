# Unattended stops

## 1. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. After a fetch, local `main` and this branch have every commit of `origin/main`.

## 2. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 3. A ninth wrong name is corrected too — ninth-name

**Source:** `roadmap-item.md`, "Executive Summary" and "What success looks like"
**Instruction:** "Correct at least eight event names in the AWS mapping pack"; "Every event in the AWS pack has the name that CloudTrail records"
**Decided:** `s3:PutBucketLifecycleConfiguration` becomes `s3:PutBucketLifecycle`, and so does any other name that the full comparison finds wrong. To switch, put the old name back in the pack and take it out of the lists in the two tests.
**Type:** interpretation
**Why:** the item's table has eight names, but its success covers every event. The S3 documentation states the difference, and the sample incident has the recorded name. The old name then gives `noMapping`, which `requirements.md` lists as a risk.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 4. A name that cannot be confirmed stays in the pack — unconfirmed-names

**Source:** `roadmap-item.md`, AC-1 and "Out of scope"
**Instruction:** "The result says which were wrong and which could not be confirmed."
**Decided:** such a link keeps its name unless a source gives a better one, and the record lists it as not confirmed. No link is removed, also when CloudTrail may not record the event at all. To switch, remove the listed links from the pack.
**Type:** interpretation
**Why:** the item does not say what happens to these names. Keeping them loses nothing, and the item corrects names, not the choice of links.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 5. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.

## 6. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. Local `main` has every commit of `origin/main`, `2cc371a`. This branch lacks 28 of them, which entry 7 is about.

## 7. The implementation brings main into this branch — main-into-branch

**Source:** the launch prompt, and `.aidlc/resources/rules/unattended.md`, "The release boundary"
**Instruction:** "Do not push, open a pull request, merge or release"
**Decided:** the first task merges `origin/main` into this branch, locally. The design phase did not do it. To switch, leave T1 out and do the work on `catalog/suggest.ts` and the spec delta once autopilot has brought the branch up to date.
**Type:** interpretation
**Why:** the rule keeps the release of this branch for autopilot, and a local commit on the instance branch releases nothing. Autopilot's own prompt for conflicts asks an agent to merge `origin/main` and also says "Do not push, merge or release". Without this step, two tests of the merged Sigma import fail later, and the spec delta cannot be folded.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 8. The workaround for the wrong names in catalog:suggest is removed — sigma-workaround

**Source:** `roadmap-item.md`, "What success looks like", and `.aidlc/guidance/removing-a-feature.md`
**Instruction:** "Every event in the AWS pack has the name that CloudTrail records"
**Decided:** `OTHER_NAMES` in `catalog/suggest.ts` goes, and two expectations in `sigma-suggest.test.ts` get the corrected name. To switch, keep the table and change only the two expectations.
**Type:** interpretation
**Why:** the requirements do not name this file, because it was merged after them. It exists only because of the wrong names, and its tests expect one of them. The command and its arguments stay as they are.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 9. What confirms a name, and what makes it wrong — name-evidence

**Source:** `requirements.md`, AC-1
**Instruction:** "A name counts as right only when a source shows it as CloudTrail records it. That the API has such a call is not enough"
**Decided:** a statement that all calls of a service are recorded does not confirm a name. A name that AWS describes as recorded is not wrong because the public API is recorded under another one, so the `sso-directory` events of the console stay. To switch, change the results in the record and the list of corrected names.
**Type:** interpretation
**Why:** this is the strict reading of the criterion. Names that are not confirmed stay in the pack, so no lookup loses its answer.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 10. Session ends after design — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once the design was complete; implementation starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the design phase only.

## 11. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop.

## 12. All tasks in one session — task-agents-default

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session. Only the check of the sources (T3) went to a fresh agent, as its task says.
**Type:** default
**Why:** `task_agents` is not set in `.aidlc/config.yaml`, and neither the prompt nor the roadmap item names a mode.

## 13. A call that a page only mentions is not confirmed — mentioned-calls

**Source:** `design.md`, section 1, "What counts as a source"
**Instruction:** "A sentence that a certain call is recorded, without showing its `eventName`"
**Decided:** a list of recorded calls confirms a name, as for `bedrock:Converse`. A sentence such as "calls to DeleteCluster generate entries" does not, so `route53domains:RegisterDomain` and four others are not confirmed. To switch, change these rows and the numbers in `catalog/aws-event-names.md`.
**Type:** interpretation
**Why:** the line between the two is thin, and the check in T3 asked for one rule. No name in the pack depends on it, so every lookup stays the same.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 14. Session ends after implementation — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once the implementation was complete; testing starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only.

## 15. Session ends after testing — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once testing was complete and the instance moved to review; review starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the testing phase only.

## 16. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. Local `main` is at `0d43caa`, the same as `origin/main`.

## 17. No blog post is written for the release — no-blog-post

**Source:** aidlc-code-review, Instructions, step 1, and the launch prompt
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** none was written, and `deployment-record.md` says so. To switch, write one from `deployment-record.md`.
**Type:** interpretation
**Why:** the repository has no blog post files, and no earlier release wrote one.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 18. Two names of STS count as right — sts-table

**Source:** `catalog/aws-event-names.md`, "How they were compared", and a second check of the AWS pages in the review
**Instruction:** "in a list of the events or calls that are recorded"
**Decided:** `sts:GetFederationToken` and `sts:GetSessionToken` went from not confirmed to right. To switch, change these two rows and the numbers in the record.
**Type:** interpretation
**Why:** AWS has a table of how CloudTrail records each of these calls. That is a list of recorded calls, and entry 13 says that such a list confirms a name. The names in the pack do not change, so every lookup stays the same.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 19. Session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, "The release boundary"
**Instruction:** "Do not push, open a pull request, merge or release"
**Decided:** ended the session once the review was complete and the release plan was committed.
**Type:** default
**Why:** this is the normal end of an unattended run. Autopilot does the release.
