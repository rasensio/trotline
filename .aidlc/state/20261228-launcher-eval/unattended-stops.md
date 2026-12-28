# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. The server must still start when USER is not an account — unknown-user-starts

**Source:** `roadmap-item.md`, What success looks like
**Instruction:** "The launcher finds the home folder as it does today, and never executes the content of `USER`."
**Decided:** AC-2 also asks that the launcher warns and starts the server when `USER` is not an account name. Today it does so on macOS, but on Linux it stops with exit code 2 and no message.
**Type:** interpretation
**Why:** without `eval`, a value with shell code after a valid name becomes an unknown name. On Linux the server would then stop starting for a value with which it starts today, and a test for AC-2 could pass only because the launcher stopped early. The change stays in the same few lines. To switch, drop the warning and the start from AC-2 and from the spec delta.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 3. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.


## 4. Values that are not account names no longer give a folder — non-account-values-warn

**Source:** `requirements.md`, AC-2 and "Left to the design"
**Instruction:** "IF `HOME` is unset and `USER` is not the name of an account [...] THEN THE SYSTEM SHALL create no such file, warn that the home folder could not be resolved, and start the server."
**Decided:** the launcher does not look up numbers, and the `/Users/$USER` fallback is removed. So a numeric user ID on Linux and `USER=Shared` on macOS, which give a folder today, now give the warning.
**Type:** interpretation
**Why:** neither is the name of an account, so AC-2 asks for the warning. Real account names give the same folder as before; this was checked on macOS, Debian and Alpine. To switch, remove the number check from `account_home`, or add the `/Users/$USER` check after it, and change AC-2.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 5. Session ends after design — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once design was complete; implementation starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the design phase only.

## 6. The task ran in this session — task-agents-mode

**Source:** `.aidlc/resources/rules/task-agents.md`, Choosing, once per instance
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** One session (unattended default).
**Type:** default
**Why:** `.aidlc/config.yaml` sets no `task_agents`, and neither the prompt nor the roadmap item names a mode.

## 7. Session ends after implementation — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once implementation was complete; testing starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only.

## 8. Session ends after testing — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once testing was complete and moved to review; review starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the testing phase only.

## 9. No release blog post — release-blog-post

**Source:** the launch prompt, and aidlc-code-review, Instructions, step 1
**Instruction:** "write the deployment record's release plan and the release's blog post files and commit them"
**Decided:** wrote the release plan and no blog post.
**Type:** interpretation
**Why:** the skill asks for posts only "where the project writes them". This repository has no blog, no post files and no instruction to write them. The previous items decided the same. To switch, say where posts belong and add one.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 10. The lookup changed in review — lookup-after-review

**Source:** `design.md`, component 1 and decision 1; `code-review.md.review.md`, F3 and F4
**Instruction:** "with `getent` where that command exists, otherwise with `/usr/bin/id -P`, which macOS ships"
**Decided:** `account_home` now tries `id -P` also when `getent` fails, and reads the folder from the end of the record. `design.md` is updated.
**Type:** deviation
**Why:** both keep "finds the home folder as it does today" true: for an account whose full name contains a colon, and for a Mac with another `getent`. The commands, the criteria and the scope do not change. To switch, revert the fix commit that cites F3 and F4.

## 11. Three minor findings accepted — accepted-minor-findings

**Source:** aidlc-code-review, Instructions, step 4; `code-review.md.review.md`, F12, F13 and F14
**Instruction:** "A `minor` finding may instead be `accepted-risk`, with one line saying why."
**Decided:** accepted all three. F12 is the only one about the launcher: a lookup result that is not an absolute path is not refused.
**Type:** interpretation
**Why:** F12 needs an unusual `getent` on `PATH`, or a colon in an account's folder or shell, and `main` had the same exposure. F13 and F14 are a date and a comment. To switch, add `"$RESOLVED_HOME" == /*` to the folder check in `bin/sec-tools-server.sh`, with a test, and review again.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 12. Session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** wrote the release plan, completed the review and ended the session. No push, pull request, merge or release.
**Type:** default
**Why:** whatever runs the agent owns the release.
