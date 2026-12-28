# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria, scope and decisions.

## 2. The Okta converter is test code — okta-trial-location

**Source:** `roadmap-item.md`, acceptance criterion 3 and Out of scope
**Instruction:** "Tests in `tools/src/__tests__/` convert those fixtures" and "A complete Okta source, which is Stage 4."
**Decided:** the converter for the Okta fixtures lives under `tools/src/__tests__/`, and the running server does not load it.
**Type:** interpretation
**Why:** the item does not say where the converter goes. Beside the server code it would look like supported Okta input. To switch, move the file; Stage 4 can start from it.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 3. Which five Okta event types — okta-event-types

**Source:** `roadmap-item.md`, acceptance criterion 2
**Instruction:** "cover at least five event types, including a failed sign-in"
**Decided:** five different `eventType` values: session start, session end, multi-factor sign-in, single sign-on and account lock. The failed sign-in is an extra record of the session start type.
**Type:** interpretation
**Why:** Okta records a failed sign-in as a session start with the outcome `FAILURE`, so counting it as a type would leave only four. Account lock is not a sign-in, but it should need a second OCSF class and so tests the interface harder. To switch, replace a fixture and its expected values.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 4. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.

## 5. A factor check is not counted as a sign-in — okta-mfa-activity

**Source:** `requirements.md`, `## Decisions`, "An account lock is one of the five"
**Instruction:** "The design confirms the class of each type against the OCSF descriptions."
**Decided:** `user.authentication.auth_via_mfa` becomes Authentication with the activity Other (99), named `Factor verification`. `is_mfa` is left out and listed as missing. Single sign-on is a Logon (1) at the app, and an account lock is User Management, Lock (6).
**Type:** interpretation
**Why:** Okta also writes this event for a first factor, so it does not prove that several were used, and as a Logon it would count one sign-in twice. No OCSF activity describes it exactly. Only test code depends on this. To switch, change one row in the converter and its expected values; Stage 4 decides it for real Okta data.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 6. Who locked an account is not documented — okta-lock-actor

**Source:** `requirements.md`, "What happens today", the item marked unconfirmed
**Instruction:** "The design must check this before the fixtures are written."
**Decided:** the locked user is the `User` entry in `target`, never the actor. The made-up record has a system account as actor.
**Type:** interpretation
**Why:** Okta's API description and event list do not say who the actor or target of `user.account.lock` is. Taking the actor for the locked user could name the wrong person. Without such a target, the user is reported as missing. To switch, change the fixture and one rule in the converter.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 7. Session ends after design — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once the design was complete; implementation starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the design phase only.

## 8. All tasks in one session — task-agents-mode

**Source:** `.aidlc/resources/rules/task-agents.md`, Choosing, once per instance
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session, because `.aidlc/config.yaml` does not set `task_agents`, and neither the prompt nor the roadmap item names a mode.
**Type:** default
**Why:** it is the named default. The review phase still looks at the whole change with a fresh context.

## 9. A record that says its scope is unknown — record-scope-unknown

**Source:** `design.md`, "What `normalizeRecord` does", step 3
**Instruction:** "Sets the scope: the one from the record, else the one from the context, else `"unknown"`."
**Decided:** when a normalizer returns the scope `"unknown"`, the scope from the context is used, as if the normalizer had returned none.
**Type:** interpretation
**Why:** "unknown" names no scope, so it should not hide one that the caller knows. The result is still never empty. To switch, change `isStated` in `tools/src/normalizer.ts` and one test case.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 10. Session ends after implementation — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once implementation was complete; testing starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only.

## 11. Session ends after testing — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** moved the instance to review and ended the session; review starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the testing phase only.

## 12. No release blog post — release-blog-post

**Source:** launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "write the deployment record's release plan and the release's blog post files and commit them"
**Decided:** wrote the release plan and no blog post.
**Type:** interpretation
**Why:** the skill asks for posts only "where the project writes them". This repository has no blog, no post files and no instruction to write them. The previous items decided the same. To switch, say where posts belong and add one.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 13. A blank reason is left as it is — blank-reason

**Source:** aidlc-code-review, Instructions, step 4; `code-review.md.review.md`, F19
**Instruction:** "A `minor` finding may instead be `accepted-risk`, with one line saying why."
**Decided:** a normalizer that gives a blank reason is reported as failed, and neither a comment nor a test says so yet.
**Type:** interpretation
**Why:** nothing is lost, because the record is still counted and kept, and nothing uses the interface yet. To switch, add "never blank" to the comment on `Conversion` in `tools/src/normalizer.ts` and one test case.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 14. Session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** completed the review, committed on the instance branch and ended the session. Nothing was pushed, and no pull request was opened.
**Type:** default
**Why:** whatever runs the agent owns the push, the pull request, the merge and the release.
