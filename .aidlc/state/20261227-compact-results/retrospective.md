# Retrospective: compact results that say what they leave out

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #25. The five search tools return short events that name what they leave out, and a cut result gives the number of matches and a cursor. "Build and test" passed on the pull request and on the merge commit.

## What surprised us?

- **Leaving out the original record was not enough.** With 100 events, most default answers were still over 50,000 characters (`requirements.md`, "What happens today"). The default became 40 events, each written on one line.
- **The agent read two facts only from the original record:** whether a sign-in failed, and whether a log holds a secret. All 16 failed sign-ins of the demo bundle would have looked like successes. The requirements found this before any code was written (`unattended-stops.md` entry 4).
- **The list of left-out fields had two gaps that the tests could not see.** Hiding secrets made the list longer after its length was checked (`code-review.md.review.md` F1). A value under a field name written twice was lost before the comparison began (F4).

## What would we do differently?

- Check a length limit on the finished answer, with planted text that the later steps make longer.
- For a promise about the original record, also test texts that parsing changes, such as repeated names and very large numbers.
- Give slow tests a longer limit when they first run out of time. Testing saw the timeouts and left the limit as it was, and review then had to deal with a failed run (`test-results.md`; F5).

## What took longer than expected?

- **Testing:** 17m 38s, against 7m 11s for `20261227-list-sources`. It included a real Claude Code session, two Docker images, a Linux run, and repeated runs because of the timeouts. The time for each was not recorded.
- **Deployment:** 8m 38s. `20261227-list-sources` was merged first, and the conflicts with it had to be resolved in four files.

## Review findings

- **By lens:** security 1 minor; adversarial 4 minor; project rules 1 minor; compliance none. Four are resolved and two are accepted (F6, F12). One more was rejected. The other seven entries only record what was checked.
- **By phase that could have caught it:** design 3 (F4, F6, F12), implementation 2 (F1, F8), testing 1 (F5).

There was no critical or major finding. These minor ones repeat an earlier lesson:

**F1, minor: the list of names could be over three times its limit once secrets were hidden** (`code-review.md.review.md` F1)

- **Could have been caught in:** implementation, by measuring the list in the answer that a client gets.
- **What stops it next time:** a test plants 60 names that hiding makes longer, and measures them in the answer. [test: tools/src/__tests__/not-shown.test.ts]
- repeats: "A limit on the length of one value from a log did not limit the list that holds it: 20 values just under the limit could still make every answer too long to read." — from 20261227-typed-scopes, 2026-12-28

**F4, minor: a value under a repeated field name was neither shown nor named** (`code-review.md.review.md` F4)

- **Could have been caught in:** design, which compares the event with the parsed record and not with its text.
- **What stops it next time:** tests with a name written twice, at the top level and nested. Numbers that parsing rounds have no test; that was accepted (F12). [test: tools/src/__tests__/not-shown.test.ts]
- repeats: "A test took its expected numbers from the document that the code follows, so the same mistake in both would pass." — from 20261228-aws-event-names, 2026-12-28

**F5, minor: three tests ran out of time on a busy laptop** (`code-review.md.review.md` F5)

- **Could have been caught in:** testing, which saw it and raised no limit.
- **What stops it next time:** these three tests now have 30 seconds. The open item `20261229-tests-on-a-busy-machine` covers the rest. [check: `npm test` under load, as AC-1 of that item asks]
- repeats: "Tests with a limit of a few seconds failed on correct code while other work used the processor." — from 20261227-list-sources, 2026-12-29

**F8, minor: a document still said that the benchmark includes hiding secrets** (`code-review.md.review.md` F8)

- **Could have been caught in:** implementation, by reading the section on the benchmark in full when its check changed.
- **What stops it next time:** the reviewer found it with the existing guidance. No test can tell whether such a sentence is true. [guidance: .aidlc/guidance/removing-a-feature.md]
- repeats: "A check was replaced by a wider one, and the manual still described the old one until the fifth review pass." — from 20261227-typed-scopes, 2026-12-28

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 4m 9s |
| Design | 7m 11s |
| Implementation | 29m 15s |
| Testing | 17m 38s |
| Review | 20m 48s |
| Deployment | 8m 38s |
| Total | 1h 27m 39s |

## Cost

From `aidlc cost`: $13.85 at API prices, 18.5M tokens, most of them cache reads. It has no data for deployment. The autopilot log gives $1.03 for the session that resolved the merge conflicts.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 1.0M | $1.18 |
| Design | 1.9M | $2.38 |
| Implementation | 9.5M | $7.30 |
| Testing | 2.5M | $0.81 |
| Review | 3.7M | $2.18 |

## Queued

Nothing.

## Observed, not queued

- **The merge with `20261227-list-sources` came after the review, and no review of it is recorded.** Commit `14e7551` resolved conflicts in `tools/src/backends/local-bundle.ts`, `tools/src/types.ts` and two test files, and adapted other tests. The type check, all 2,485 tests and the check on GitHub passed. The review record names the earlier commit `207b959`. `20261227-free-root-agent-instructions` also merged changes made after its review.
- **`20261229-tests-on-a-busy-machine` was written before this change was merged.** Three of the slow tests now have 30 seconds, and its text does not say so.
- **Very large numbers are shown rounded, and the event does not say so** (F12, accepted). `get_original` returns the digits as written.
- **A model followed cursors and looked up originals in one real session**, which scored 94 of 100. It ran before the review fixes and the merge. One run does not show how often a model does this; the runs of Stage 4 will.
- **Most API calls name about eight left-out fields**, so an agent may stop reading the list (`design.md`, "Risks").
- For the tactic TA0003, `catalog_lookup` still answers with 72,923 characters, which Claude Code does not show. Stage 3 replaces the catalog.
- Scripts that read `raw`, or relied on 100 events, must change. The description of pull request #25 is a list of commit titles and does not say this. The same happened with #22, #23 and #24.
- The autopilot watcher, not a person, kept six interpretations: entries 2 to 5, 7 and 13 in `unattended-stops.md`.
- The rollback has not been rehearsed.
- `lessons.md` is over 20 KB, the size at which consolidation is offered. That needs a person.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`.
