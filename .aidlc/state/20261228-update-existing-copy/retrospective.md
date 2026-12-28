# Retrospective: tell people with an existing copy to rebuild it

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #10. `README.md` now has the section "Update an existing copy", with the update commands and the clean-up for copies that were set up for AWS. "Build and test" passed on the pull request, the first Linux run of this change, and on the merge commit on `main`.

## What surprised us?

- **The key sentence was wrong although the fact behind it was known.** The requirements added a restart because a running server keeps the old code (`unattended-stops.md`, entry 2). The AWS warning still said that access ends at the rebuild (`code-review.md.review.md` F2). The roadmap item's wording had been copied into AC-2, the design and the README.
- **A test on a real old copy could not show this.** It followed the steps and gave the expected results, but it started the server afresh each time (`test-results.md`, "A real old copy"). No server was left running during the update.

## What would we do differently?

- When a requirement gains a detail, reread the other criteria that describe the same event. AC-1 had the restart; AC-2 did not.
- When testing an update, include a server that is already running.
- List the statements the requirements ask for, and check that each has an assertion. Two had none (F4).

## What took longer than expected?

Review took 8m 14s of the 18m 50s total, for one README section and two tests. It needed two passes and a final correction to the requirements (F11).

## Review findings

- **By lens:** adversarial 3 minor; project rules 2 minor; security and compliance none. All five were resolved. Six other entries only record what was checked. None was rejected.
- **By phase that could have caught it:** requirements 2 (F2, F3), design 2 (F4, F6). F11 came from a review fix.

There was no critical or major finding. One minor finding repeats an earlier lesson:

**F4, minor: two required statements could be deleted without a test failing** (`code-review.md.review.md` F4)

- **Could have been caught in:** design, which wrote the tests, by comparing them with each statement in the requirements.
- **What stops it next time:** an assertion for each of the two statements. [test: tools/src/__tests__/guides.test.ts] It protects this section only.
- repeats: "A test that guards a configuration file by looking for known bad settings passed on every setting nobody had listed, and trying only the listed breakages did not reveal it." — from 20261227-automated-checks, 2026-12-27

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 1m 20s |
| Design | 2m 09s |
| Implementation | 1m 35s |
| Testing | 2m 00s |
| Review | 8m 14s |
| Deployment | 3m 32s |
| Total | 18m 50s |

## Cost

From `aidlc cost`: $1.69 at API prices, 2.5M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 444k | $0.31 |
| Design | 315k | $0.27 |
| Implementation | 284k | $0.17 |
| Testing | 253k | $0.09 |
| Review | 1.0M | $0.80 |
| Deployment | 125k | $0.05 |

## Queued

Nothing. No problem found here needs a roadmap item of its own.

## Observed, not queued

- Two parts of the section still have no assertion: step 2, which points to a folder of exported logs, and the advice to clean up before restarting the MCP host. The second matters because the new server refuses to start while `SEC_BACKEND` is `aws` (`design.md`, decision 3).
- The clean-up in an MCP host and in AWS was not tried. It needs a real host setup and account (`test-results.md`, "Gaps").
- The launcher still starts an old build without a warning. The section helps only people who read `README.md`.
- `design.md` and `code-complete.md` say that the existing wording test did not change. Its title did change, to cite AC-4; the check itself is the same (F5).
- The reviewer has not read the last fix, `3d802da`. It changes only `requirements.md` in this instance.
- The description of pull request #10 is only a list of commit titles, as in #7, #8 and #9. The steps for users are in `README.md`, so nothing was lost.
- The rollback has not been rehearsed.
- `transitions.log` again holds only the last transition.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`. A person needs to add it, because an unattended run may not edit the index.
