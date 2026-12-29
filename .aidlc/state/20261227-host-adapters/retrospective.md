# Retrospective: the Claude Code adapter allows exactly the server's tools

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #30. `start.sh` approves the ten tools by name, and both guides say before the start that tool results go to a model provider. "Build and test" passed on the pull request and on the merge commit.

## What surprised us?

- **Most of the problem in the roadmap item was already gone.** Two earlier items had replaced the old tool names and most of the AWS wording, and a notice existed, but late in the text. What was left was a pattern that approved every tool, also ones added later (`requirements.md`, "What happens today").
- **The list in `start.sh` decides what is approved, not what the session shows.** With one tool left out, Claude Code still showed ten tools and refused only the call (`design.md`, part 1). So the start that AC-5 asks for would have looked the same with a wrong list.
- **A rule on `main` changed during the work.** `20261229-tests-on-a-busy-machine` was merged about two minutes before this item's first code commit. The new tests had the short time limits that it had just removed elsewhere, and a trial merge passed without showing it (`code-review.md.review.md` F8).

## What would we do differently?

- When a criterion asks for a check by hand, ask in the requirements also for the run that should fail. It was added only in the review (F2).
- Run the build as well as the tests before each commit, also for a small fix in a test (F13).
- Read what has changed on `main` before writing the tests, not only before the merge.

## What took longer than expected?

- **Review:** 18m 04s, more than the four phases before it together (12m 56s). It had two passes, two more starts of the real Claude Code, a run on Linux and a trial merge.
- **Deployment:** 30m 50s, almost all of it waiting. The check on the pull request had passed at 17:24 UTC and the merge came at 17:49. The record does not say why.

## Review findings

- **By lens:** security 1 minor, adversarial 3 minor, project rules 5 minor, compliance none. Six are resolved, three are accepted (F3, F5, F13) and none was rejected. The other seven entries only record what was checked.
- **By phase that could have caught it:** requirements 2 (F2, F5), design 2 (F3, F9), implementation 2 (F4, F8). The other three came from the review's own work (F13, F14, F15).

There was no critical or major finding. Two minor ones repeat an earlier lesson:

**F8, minor: five new tests had a limit of 30 seconds that `main` had just removed elsewhere** (`code-review.md.review.md` F8)

- **Could have been caught in:** implementation, by comparing the new tests with the current rule on `main`.
- **What stops it next time:** a test that fails when a test has a shorter limit of its own than `vitest.config.ts`. It does not exist yet and is queued as `20261229-no-short-test-limits`. [test: tools/src/__tests__/test-limits.test.ts]
- repeats: "A change that removed short time limits from the tests, because they fail on a busy machine, gave two of its own new tests a limit of 15 seconds that they did not need." — from 20261229-tests-on-a-busy-machine, 2026-12-29

**F2, minor: the recorded start did not show that the list decides what is approved** (`code-review.md.review.md` F2)

- **Could have been caught in:** requirements. AC-5 asks only for a start that works.
- **What stops it next time:** steps in the adapter guide for a start with one tool removed. They do not exist yet and are queued as `20261229-repeat-the-approval-check`. [guidance: adapters/claude-code/README.md]
- repeats: "A guide told people to confirm that a new profile was loaded by checking that its tools were listed. An older setup listed the same tools, so the check would have passed without the profile, and the program gave no error for a missing one." — from 20261227-free-root-agent-instructions, 2026-12-28

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 1m 43s |
| Design | 3m 30s |
| Implementation | 5m 00s |
| Testing | 2m 43s |
| Review | 18m 04s |
| Deployment | 30m 50s |
| Total | 1h 01m 50s |

## Cost

From `aidlc cost`: $4.96 at API prices, 6.1M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 691k | $0.83 |
| Design | 1.1M | $1.24 |
| Implementation | 1.5M | $1.21 |
| Testing | 535k | $0.19 |
| Review | 2.1M | $1.44 |
| Deployment | 161k | $0.05 |

## Queued

- `20261229-no-short-test-limits`: a test that finds time limits shorter than the common one, and the removal of the two that are left.
- `20261229-repeat-the-approval-check`: steps for checking what Claude Code approves, for when its version changes.

## Observed, not queued

- **A test reads this instance's state folder** (F3, accepted). `npm test` fails if `.aidlc/state/20261227-host-adapters/test-results.md` is moved or deleted.
- **The manual shows its start commands before it says where data goes** (F5, accepted). `docs/product/manual.html` has the statement under "Safety rules". `README.md` also has a `--bundle` command under "Evidence scope" with no notice in that section, but the notice comes earlier in the file (F12).
- **Commit `4815ed3` does not build** (F13, accepted), and it is now in the history of `main`. A `git bisect` can stop there.
- **`LISTING_LIMIT_MS` in `start-server.test.ts` repeats the number in `vitest.config.ts`.** It is no longer needed (F12).
- **User settings and options after `--` can still approve more tools.** This is as before, and the guide mentions the settings.
- The description of pull request #30 is a list of commit titles. It does not mention the new notice or the narrower approval.
- The autopilot watcher, not a person, kept six interpretations: entries 2, 3, 4, 6, 10 and 14 in `unattended-stops.md`.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 20 KB and has more than 25 sections, so consolidation is due. That needs a person.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`.
