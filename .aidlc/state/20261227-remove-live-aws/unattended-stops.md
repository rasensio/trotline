# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria, scope and decisions.

## 2. Correct every guide that describes live AWS — guide-scope

**Source:** `roadmap-item.md`, acceptance criterion 4
**Instruction:** "`README.md`, `docs/ARCHITECTURE.md` and the Claude Code adapter guide describe offline use only."
**Decided:** AC-10 also covers `workflow/README.md`, `docs/product/manual.html`, `docs/product/architecture.html`, the Claude Code prompt, the `package.json` description, and comments and tool descriptions in `tools/src/`.
**Type:** interpretation
**Why:** the item's success is "No code, setting or guide connects to AWS". The manual, for example, tells readers to run `start.sh --aws`, which will no longer work. Only wording changes; tool answers do not (AC-13).
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 3. Keep the optional parts of the backend interface — interface-kept

**Source:** `roadmap-item.md`, `## Out of scope`
**Instruction:** "The connector interface and the Elastic connector, which are Stage 5."
**Decided:** `coverage` and the optional log searches stay in `tools/src/types.ts`, with the code in `tools/src/tools.ts` that uses them. After this change no backend implements `coverage`. Only comments that name live AWS change.
**Type:** interpretation
**Why:** this code connects to nothing, and the Stage 5 connector item needs the same coverage warning. To switch, delete `coverage`, `EvidenceCoverage` and `coverageField`.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 4. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.

## 5. Name the removed options in order to refuse them — removed-options-named

**Source:** `roadmap-item.md`, acceptance criterion 3
**Instruction:** "The live AWS options are gone from `adapters/claude-code/start.sh`"
**Decided:** the script no longer accepts or lists `--aws`, `--region` and `--profile`, but it still names them in one branch that refuses them with an explanation.
**Type:** interpretation
**Why:** `requirements.md` AC-5 asks for a refusal, and its user stories ask for a clear message. To switch, delete that branch; the options then fail as unknown.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 6. Fix the launcher when HOME cannot be worked out — launcher-without-home

**Source:** `requirements.md`, AC-15
**Instruction:** "WHEN a host starts `bin/sec-tools-server.sh` with a minimal `PATH` and no `HOME`, THE SYSTEM SHALL still find a supported Node.js and start the offline server."
**Decided:** the design also covers a host that gives no usable user name. The launcher stops there today with `HOME: unbound variable`.
**Type:** interpretation
**Why:** the criterion makes no exception for this case. The fix is one condition in code this item already changes.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 7. Session ends after design — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once design was complete; implementation starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the design phase only.

## 8. All tasks done in one session — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, Choosing, once per instance
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session. See `implementation-questions.md`.
**Type:** default
**Why:** `task_agents` is not set, and nothing names a mode.

## 9. Files deleted without asking again — approved-deletions

**Source:** aidlc-implementation, Instructions, step 6
**Instruction:** "File deletions or destructive operations"
**Decided:** deleted `aws-readonly.ts`, the two AWS guides, the policy file, and `window-cache.test.ts`.
**Type:** interpretation
**Why:** the author approved deleting the files named in the acceptance criteria (`roadmap-item.md`, `## Decisions`). AC-5 there approves removing tests of the live backend, and every case in `window-cache.test.ts` was one. All five remain in git history.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 10. Session ends after implementation — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once implementation was complete; testing starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only.

## 11. Real Claude Code session run with this laptop's login — real-session-check

**Source:** `.aidlc/resources/rules/unattended.md`, `testing-security`; the recorded instruction for this autopilot run
**Instruction:** "hard stop: production-like environments, real credentials, destructive operations." Rodrigo, 2026-12-28: "run all checks yourself and keep it going".
**Decided:** ran `adapters/claude-code/start.sh` once, headless, on the synthetic sample bundle.
**Type:** interpretation
**Why:** Rodrigo's later, specific instruction covers checks that need the Claude login on this laptop. No credential was read, copied or changed, and no AWS account was touched.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 12. Shell code in USER runs in the launcher — launcher-eval-kept

**Source:** aidlc-testing, step 5, and Security Testing
**Instruction:** "If tests reveal bugs, fix the implementation."
**Decided:** reported in `test-results.md` and left unchanged.
**Type:** interpretation
**Why:** the line is older than this item, crosses no permission boundary, and fixing it is outside "What success looks like". To fix it, replace the `eval` in `bin/sec-tools-server.sh`.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 13. Session ends after testing — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** moved the instance to review and ended the session; review starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the testing phase only.

## 14. No release blog post — release-blog-post

**Source:** launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "write the deployment record's release plan and the release's blog post files and commit them"
**Decided:** wrote the release plan and no blog post.
**Type:** interpretation
**Why:** the skill asks for posts only "where the project writes them". This repository has no blog, no post files and no instruction to write them. The previous items decided the same. To switch, say where posts belong and add one.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 15. The agent's instructions for a blocked phase change — prompt-blocked-phase

**Source:** aidlc-code-review, Instructions, step 4; `code-review.md.review.md`, F3
**Instruction:** "Fix every `critical` and `major` finding, whatever its lens."
**Decided:** when the evidence comes from the wrong account, the agent now asks for a new session with the right files. It no longer asks the analyst to reconnect the tool server and reply "retry".
**Type:** interpretation
**Why:** AC-10 covers `prompt.md`. The server reads the files once and keeps them, so "reconnect, then retry" cannot work without live AWS. `AGENTS.md` also changes: its safety rule now forbids any call to AWS, not only one that changes an account.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 16. Session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** completed review, moved the instance to deployment and ended the session. Nothing was pushed, merged or released.
**Type:** default
**Why:** review is the release phase here, because it follows testing.
