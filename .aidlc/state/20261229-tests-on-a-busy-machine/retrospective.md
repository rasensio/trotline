# Retrospective: tests that fail for the code, not for the load

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #29. `npm test` passed in every recorded series of five full runs under load, and a test that never ends now fails the run by itself. "Build and test" passed on the pull request and on the merge commit. These were the first runs on Linux.

## What surprised us?

- **The test limit of Vitest does not stop a test that loops.** In a trial, the run had not ended after 60 seconds and had to be stopped by hand (`requirements.md`, "What happens today"). A longer limit alone would have left that open, so the change became a script around Vitest.
- **The clean-up missed processes when a test had started a run of its own.** The inner run has a process group of its own, which the outer run cannot reach. Stopping the outer run could leave the inner one's processes running. The test for Ctrl-C covered only one level (`code-review.md.review.md` F4).
- **The first fix covered one of the ways a run ends.** Ctrl-C was corrected first. The same fault was still there when Vitest ended by itself (F14).

## What would we do differently?

- In the design, list every way a run can end (time limit, Ctrl-C, normal end, force) and test each one with a run inside a run.
- When two limits guard the same thing, give each a test that only it can fail (F3).
- Apply the new rule to the change's own tests. Two of them had a 15-second limit that they did not need (F2).

## What took longer than expected?

- **Review:** 35m 38s of 1h 23m 23s, in four passes. The second and third pass each found something in the fix before them (F13, F19). Five full runs under load were repeated after each of the first two fixes (`test-results.md`, "After the review").
- **Testing:** 17m 06s, longer than implementation (12m 19s). It included five runs under load and a run that waited for the real limit of 7 minutes.

## Review findings

- **By lens:** adversarial 11 minor, project rules 1 minor, security and compliance none. Ten are resolved, two are accepted (F25, F26) and none was rejected. The other 16 entries only record what was checked.
- **By phase that could have caught it:** design 4 (F4, F5, F14, F25), implementation 4 (F2, F3, F6, F8). The other four came from the review's own fixes (F13, F19, F20, F26).

There was no critical or major finding. Three minor ones repeat an earlier lesson:

**F14, minor: a run that ended by itself did not clean up runs inside it** (`code-review.md.review.md` F14, after F4)

- **Could have been caught in:** design, by listing every way a run ends. The first fix was a second chance.
- **What stops it next time:** one function now stops the run in all cases, and tests cover Ctrl-C and a failed test with a run inside a run. [test: tools/src/__tests__/run-tests.test.ts]
- repeats: "The author noticed this in one rule and corrected it there, and two other rules with the same replacement stayed too narrow." — from 20261227-neutral-workflow, 2026-12-29

**F3, minor: the 2-second limit of the search check could be deleted without a failing test** (`code-review.md.review.md` F3)

- **Could have been caught in:** implementation, by deleting each limit of the check in turn.
- **What stops it next time:** a test with a search that is steady but too slow, which only this limit rejects. [test: tools/src/__tests__/search-growth.test.ts]
- repeats: "One of two overlapping rules for finding secrets could be turned off without a failing test, because the other rule also found the simple examples." — from 20261227-offline-safety-and-scale, 2026-12-28

**F2, minor: two new tests had a fixed time limit that they did not need** (`code-review.md.review.md` F2)

- **Could have been caught in:** implementation, by checking the new tests against the rule that the change itself added.
- **What stops it next time:** `AGENTS.md` now says not to compare the time that passed with a fixed number. No test checks this. [guidance: AGENTS.md]
- repeats: "Tests with a limit of a few seconds failed on correct code while other work used the processor." — from 20261227-list-sources, 2026-12-29

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 3m 33s |
| Design | 8m 39s |
| Implementation | 12m 19s |
| Testing | 17m 06s |
| Review | 35m 38s |
| Deployment | 6m 09s |
| Total | 1h 23m 23s |

## Cost

From `aidlc cost`: $5.79 at API prices, 8.1M tokens, most of them cache reads. It has no data for deployment.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 646k | $0.60 |
| Design | 713k | $0.90 |
| Implementation | 2.0M | $1.28 |
| Testing | 1.1M | $0.40 |
| Review | 3.7M | $2.61 |

## Queued

Nothing.

## Observed, not queued

- **Ctrl-\ and Ctrl-Z do not stop Vitest** (F25, accepted). This was read from the code and not tried. Adding SIGQUIT to the signals in `tools/run-tests.mjs` would cover the first.
- **SIGKILL of the script leaves the run without a limit** (F5, accepted in `design.md`). A tool that stops `npm test` by force can leave a looping test running.
- **The test for a run inside a run does not always notice a mistake in counting the runs** (F26, accepted). It caught equal pauses in 2 of 3 runs.
- **An inner run must stop its processes within a margin of time.** The tests reach 1.25 seconds. If a machine is too busy for that, a process can stay (`test-results.md`, "Findings").
- **The test step on GitHub took 80 seconds on the merge commit**, and 49 and 50 seconds in the two runs on the pull request. All are far below 7 minutes. The slower one was not looked into.
- **The load rose far above what the 36 added processes explain.** Nobody looked into what else added to it.
- **Speed on an idle machine was never measured**, because the laptop was not idle. At a load of 8 to 26 at the start, old and new took about the same time (`code-complete.md`).
- The description of pull request #29 is a list of commit titles. The change has no steps for users of the product, but contributors have new limits.
- The autopilot watcher, not a person, kept four interpretations: entries 2, 3, 4 and 12 in `unattended-stops.md`.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 20 KB, the size at which consolidation is offered. That needs a person.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`.
