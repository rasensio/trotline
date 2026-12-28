# Retrospective: stop the server launcher from running shell code in USER

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #12. `bin/sec-tools-server.sh` no longer uses `eval`; it looks up the home folder with `getent`, then with `id -P` on macOS. "Build and test" passed on the pull request, after the branch was updated with `main`, and on the merge commit.

## What surprised us?

- **Removing the `eval` alone could have stopped the server on Linux.** Text with shell code becomes an unknown account name once nothing executes it, and the old launcher stopped without a message on unknown names there. Requirements found this by running the old launcher on both systems (`requirements.md`, "What happens today"; `unattended-stops.md` entry 2).
- **A security test passed without the check it was meant to protect.** The value `-x` gives a warning even when a leading `-` is not refused. `code-complete.md` listed this as not checked, and testing then found `-P` and `-sfiles`, which do need the refusal (`test-results.md`).
- **The first lookup was worse than the `eval` in two cases.** It failed for an account whose full name contains a colon, and on a Mac with another `getent` on `PATH`. The design had compared the old and new launcher with 24 values on three systems, and none of them showed it (`code-review.md.review.md` F3 and F4).

## What would we do differently?

- When a test covers a refusal, choose values that do harm without it, and remove the refusal once to see the test fail.
- When code starts to parse a record that the system used to read for us, list what each field can contain and which other version of the command may answer, before comparing results on ordinary machines.

## What took longer than expected?

Review took 11m 46s of the 32m total, for about 15 lines of shell code and their tests. It needed two passes, because the lookup changed after the first and the tests were repeated on macOS, Debian and Alpine. Deployment took 9m 11s. The record does not say how that time was spent; the CI job itself ran for 22 seconds.

## Review findings

- **By lens:** adversarial 7 minor; project rules 3 minor; security and compliance none. Seven were resolved and three accepted as risks (F12, F13, F14). Five other entries only record what was checked. None was rejected.
- **By phase that could have caught it:** requirements 1 (F6), design 5 (F3, F4, F5, F7, F12), implementation 2 (F2, F8). F13 and F14 concern the review's own fixes, so no earlier phase could have caught them.

There was no critical or major finding. Three minor findings repeat earlier lessons:

**F2, minor: part of the number refusal was not covered by any test** (`code-review.md.review.md` F2)

- **Could have been caught in:** implementation. The design listed `+0` and `+` as values that must warn, but the tests tried only plain digits.
- **What stops it next time:** the tests now include a number with a sign and with a space before it, and they fail on macOS when only digits are refused. [test: tools/src/__tests__/start-server.test.ts]
- repeats: "Stored results that used every search filter still missed part of one: its queries all matched on the same field, so dropping the other two fields would have gone unnoticed." — from 20261227-aws-reference-results, 2026-12-27

**F3 and F4, minor: the new lookup failed for some accounts and some Macs where the old one worked** (`code-review.md.review.md` F3, F4)

- **Could have been caught in:** design, which compared the two versions only on ordinary accounts and with each system's own commands.
- **What stops it next time:** two tests with a stand-in for `getent`, one for each case. The second runs only on macOS, so CI skips it. [test: tools/src/__tests__/start-server.test.ts]
- repeats: "A list of the ways a new format would change today's answers missed six cases, such as events without a caller and the order of findings before a limit. The stored results could show only one of them, because the sample data held no records of the other kinds." — from 20261227-ocsf-types-and-validation, 2026-12-28

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 1m 22s |
| Design | 3m 14s |
| Implementation | 2m 29s |
| Testing | 3m 58s |
| Review | 11m 46s |
| Deployment | 9m 11s |
| Total | 32m 00s |

## Cost

From `aidlc cost`: $2.42 at API prices, 3.4M tokens, most of them cache reads. It has no data for deployment.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 364k | $0.28 |
| Design | 537k | $0.54 |
| Implementation | 375k | $0.26 |
| Testing | 610k | $0.28 |
| Review | 1.5M | $1.06 |

## Queued

Nothing. No problem found here needs a roadmap item of its own.

## Observed, not queued

- CI runs only on Linux, so the `id -P` lookup is tested only on the development machine.
- A lookup result that is not an absolute path is not refused (F12). It needs an unusual `getent` on `PATH`, or a colon in an account's folder or shell. The fix is one more condition and a test.
- A `getent` that succeeds but prints nothing would still stop the lookup before `id -P` (F11). The reviewer knows of none that does this.
- No real host that omits `HOME` was tried. A reduced environment and an MCP client stood in for it, and that run was not repeated after the review fixes.
- The description of pull request #12 is only a list of commit titles. It does not say that a numeric user ID on Linux, or `Shared` on macOS, now gives a warning instead of a folder. `deployment-record.md` does.
- The decision register entry `launcher-account-lookup` has a `lastVerified` time from before its current text (F13).
- After the last review, the branch was updated with `main`. That changed no launcher file or launcher test.
- The rollback has not been rehearsed, and it would bring the `eval` back.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`, and `transitions.log` again holds only the last transition.
