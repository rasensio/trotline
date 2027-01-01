# Unattended stops

## 1. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. After a fetch, local `main` has every commit of `origin/main`.

## 2. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 3. A value outside a URL counts too — value-outside-url

**Source:** `roadmap-item.md`, AC-1 and AC-3
**Instruction:** "A report with a value for `X-Amz-Signature` or `X-Amz-Security-Token` in a URL fails" and "`report-secrets.test.ts` no longer leaves out these two forms"
**Decided:** AC-2 of `requirements.md` also counts a value after `X-Amz-Signature=` or `X-Amz-Signature:` outside a URL, and the same for the token.
**Type:** interpretation
**Why:** AC-1 of the item names only URLs, but its table lists the form with `:` as a miss, and the examples that its AC-3 brings back include the form with `=` outside a URL. A placeholder or an ordinary word there still does not count.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 4. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.

## 5. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. After a fetch, local `main` has every commit of its upstream.

## 6. A value counts from 32 characters — least-length

**Source:** `requirements.md`, AC-1, AC-3 and AC-4
**Instruction:** "a URL with a value for `X-Amz-Signature` or for `X-Amz-Security-Token`" and "a value that is cut short"
**Decided:** a value is an unbroken run of at least 32 characters with a digit; anything shorter is read as a word, a placeholder or a shortened value.
**Type:** interpretation
**Why:** the roadmap item asks that a *usable* presigned URL fails. A signature always has 64 characters and a token hundreds, so a shorter value opens no file, while "`X-Amz-Signature:` 64 hex characters" must pass. To switch, change the one number in `evaluation/secrets.ts`.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 7. Session ends after design — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once the design was complete; implementation starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the design phase only.

## 8. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. After a fetch, local `main` has every commit of its upstream.

## 9. One session does all tasks — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** One session, recorded in `implementation-questions.md`.
**Type:** default
**Why:** `task_agents` is not set, and neither the prompt nor the roadmap item names a mode. It does not change what is built.

## 10. Session ends after implementation — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once implementation was complete; testing starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only.

## 11. Session ends after testing — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once testing was complete and the instance was moved to review; review starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the testing phase only.

## 12. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. After a fetch, local `main` has every commit of its upstream.

## 13. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. After a fetch, local `main` has every commit of its upstream.

## 14. No blog post for the release — no-blog-post

**Source:** the launch prompt, and aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** wrote none, and said so in `deployment-record.md`.
**Type:** default
**Why:** the repository has no blog folder, and earlier instances recorded the same.

## 15. Session ends after review — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, "The release boundary"
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** ended the session once the review was complete. The release plan is in `deployment-record.md`. Nothing was pushed, and no pull request was opened.
**Type:** default
**Why:** the normal end of an unattended run. Whatever runs the agent does the release.
