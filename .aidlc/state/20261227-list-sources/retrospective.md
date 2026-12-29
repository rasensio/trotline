# Retrospective: list the available evidence and its gaps

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #24. `list_sources` lists all six sources in one call and tells an empty, an absent and a failed source apart. "Build and test" passed on the pull request and on the merge commit.

## What surprised us?

- **Adding a tool made general sentences untrue.** Several texts said that an answer without `coverage` means every record was read. The new tool never has `coverage` (`code-review.md.review.md` F4). The first correction said "only" this tool lacks it, which was also untrue: three older tools lack it too (F11).
- **A new test passed without the change.** It looked for the tool's name in the manual, which already had it as a planned tool marked "Not available" (F2).
- **Existing tests failed on a busy laptop.** With the normal limit of 5 seconds, three of five full runs in testing had two to five failures (`test-results.md`). The same code passed with a limit of 60 seconds. On GitHub it passed with the normal limit.

## What would we do differently?

- When a tool is added, look for sentences about "every answer" or "all tools", and check them against each tool, not only the new one.
- Check that a new documentation test fails on the text from before the change.
- Keep the output of every failed test run and benchmark. The names or figures of three were lost (`code-complete.md`, `test-results.md`, `code-review.md`).
- When finished requirements need a correction, ask a person at once. The review first edited them itself, which only an amendment may do (F5).

## What took longer than expected?

- **Review:** 30m 53s in three passes, the longest phase. The second pass was needed for the fixes of the first, and found two more problems (F11, F12).
- **Repeated test runs:** time limits made it necessary to run the tests again in implementation, testing and review. The time this took was not recorded.

## Review findings

- **By lens:** security none; adversarial 1 minor; project rules 5 minor; compliance none. All six are resolved and none was rejected. The other 12 entries only record what was checked.
- **By phase that could have caught it:** requirements 1 (F4), testing 1 (F2). The other four come from the records or from the review itself: F5, F6, F11 and F12.

There was no critical or major finding. These minor ones repeat an earlier lesson:

**F2, minor: the test for the manual passed without the change** (`code-review.md.review.md` F2)

- **Could have been caught in:** testing, where the test was written, by running it on the manual of `main`.
- **What stops it next time:** for this manual, the test now checks the table cell. Nothing checks this for other new tests. [test: tools/src/__tests__/list-sources-docs.test.ts]
- repeats: "A guide told people to confirm that a new profile was loaded by checking that its tools were listed. An older setup listed the same tools, so the check would have passed without the profile, and the program gave no error for a missing one." — from 20261227-free-root-agent-instructions, 2026-12-28

**F4 and F11, minor: general sentences about `coverage` were untrue for some tools** (`code-review.md.review.md` F4, F11)

- **Could have been caught in:** requirements for F4, by listing every text that says what all answers contain. F11 came from the fix, and comparing "only" with the other tools would have caught it.
- **What stops it next time:** tests hold the corrected sentences in the guides and the prompt. They do not find a new sentence of this kind. [test: tools/src/__tests__/list-sources-docs.test.ts]
- repeats: "Several tools shared one sentence in their descriptions, and a change made it untrue for two of them. After it was corrected there, a document and the spec still made the same claim, one of them in other words, so a search for the sentence did not find it." — from 20261227-neutral-tools, 2026-12-29

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 4m 29s |
| Design | 5m 59s |
| Implementation | 26m 57s |
| Testing | 7m 11s |
| Review | 30m 53s |
| Deployment | 3m 38s |
| Total | 1h 19m 7s |

## Cost

From `aidlc cost`: $10.97 at API prices, 17.4M tokens, most of them cache reads. It has no data for deployment.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 1.0M | $1.15 |
| Design | 1.5M | $2.06 |
| Implementation | 8.7M | $4.88 |
| Testing | 1.9M | $0.60 |
| Review | 4.3M | $2.27 |

## Queued

- `20261229-tests-on-a-busy-machine`: stop correct code from failing `npm test` when the computer is busy.

## Observed, not queued

- **The guidance on changing a feature does not name adding one.** The open item `20261229-changed-feature-guidance` covers features that are removed, renamed, replaced or changed. F4 came from an added tool. Whether to widen that item is a person's choice.
- **Three sentences of the spec are outdated** until the open item `20261229-spec-text-for-list-sources` corrects them. Rodrigo chose this on 2026-12-29 (`unattended-stops.md` entry 17).
- **The other tools still answer for an absent source as if it were empty.** The prompt does not yet tell the agent to call `list_sources` first. `20261227-neutral-workflow` will require it.
- No real Claude Code session used the tool, so how a model reads the list is not known.
- The description of pull request #24 is a list of commit titles. It does not give the differences for users that the release plan lists. The same happened with #22 and #23.
- One of five benchmark runs before the review missed the target for searches, with 5.7 seconds against 2, on a busy laptop. The figures of another were not kept. The run in review met every target.
- No test through the server checks a number above zero for missing fields added up over the two CloudTrail files (`code-review.md.review.md` F16).
- The autopilot watcher, not a person, kept eight interpretations that are still in force: entries 2 to 6, 8, 9 and 12 in `unattended-stops.md`.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 20 KB, the size at which consolidation is offered. That needs a person.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`.
