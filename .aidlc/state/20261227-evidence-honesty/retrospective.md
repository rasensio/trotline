# Retrospective: originals, missing fields and unreadable records

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #18. Every event has an ID that returns its unmodified record, gaps are named, and unusable records are counted. "Build and test" passed on the pull request and on the merge commit.

## What surprised us?

- **A DNS search was already too long before this change.** A search for `s3` at the `limit` of 30 gave up to 54,000 characters, and Claude Code shows about 50,000 (`code-complete.md`, "Size of the answers"). Implementation and testing had measured runs of neighbouring records and found 47,397. A search by a part of a name picks the longest records, so it goes higher. The review asked for the check (`code-review.md.review.md` F4), and the `limit` is now 22.
- **The number of tools stood in more places than the task named.** "Eight" was left in a diagram and its text alternative (F6), and in a knowledge entry (F12). A heading on the same line as the diagram had been corrected.
- **All 41 deliberate breakages made a test fail** (`test-results.md`). They covered the server and the README, but not the `limit` values, where the review then found the problem.

## What would we do differently?

- Measure the size of an answer with the searches an analyst would type, and with gaps and `coverage` included, before choosing a `limit`.
- Search the whole repository for the old number when the number of tools changes, instead of working from a list of files.
- Write a person's approval where the question was asked. Rodrigo Asensio kept entry 5 of `unattended-stops.md`, which covers the changed stored answers. `requirements-questions.md` question 2 still says "(unattended default)", and `deployment-record.md` still shows the approval as open.

## What took longer than expected?

- **Review:** 23m 36s, the longest phase of work. It took three passes. The second pass found a weakness in the test that the first pass had led to (F11).
- **Deployment:** 1h 32m, almost all of it waiting. The branch was brought up to date with `main` about three minutes after the review, and was merged about an hour and a half later. The record does not say when the approval was given.
- **Implementation:** 13m 10s, but about half of the total cost. It had eight tasks in one session.

## Review findings

- **By lens:** adversarial 4 minor (3 resolved, 1 accepted); project rules 2 minor (both resolved); security 1 minor (accepted); compliance none. The other 12 entries only record what was checked. None was rejected.
- **By phase that could have caught it:** design 1 (F2), implementation 4 (F4, F6, F12, F17). F5 and F11 came from text and a test written during the review phase.

There was no critical or major finding. Three minor findings repeat an earlier lesson:

**F6 and F12, minor: two places still said eight tools** (`code-review.md.review.md` F6, F12)

- **Could have been caught in:** implementation, by searching for the old number.
- **What stops it next time:** the test now reads both product pages. It does not read the knowledge entries, so F12 could happen again. [test: tools/src/__tests__/evidence-honesty-docs.test.ts]
- repeats: "After a feature was removed, a test that searched the guides for known wording passed while the agent's prompt still told people to use the feature in other words. The list of files to correct had named the generated prompt but not the source that held the text." — from 20261227-remove-live-aws, 2026-12-28

**F11, minor: the size test did not check that the answer was full** (`code-review.md.review.md` F11)

- **Could have been caught in:** the review's own fix for F4. With fewer matching records in the sample, the test would have passed whatever the `limit`.
- **What stops it next time:** the test now expects as many records as the `limit`, the gaps and `coverage` before it checks the length. This protects that test only. [test: tools/src/__tests__/answer-size.test.ts]
- repeats: "It passed although the pattern had skipped a file named without its folder, because it only required that at least one path was found." — from 20261228-feature-removal-guidance, 2026-12-28

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 3m 28s |
| Design | 4m 9s |
| Implementation | 13m 10s |
| Testing | 6m 32s |
| Review | 23m 36s |
| Deployment | 1h 32m 22s |
| Total | 2h 23m 17s |

## Cost

From `aidlc cost`: $10.74 at API prices, 14.7M tokens, most of them cache reads. It has no data for deployment.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 1.3M | $1.43 |
| Design | 1.0M | $1.56 |
| Implementation | 7.4M | $5.27 |
| Testing | 1.8M | $0.65 |
| Review | 3.2M | $1.82 |

## Queued

Nothing.

## Observed, not queued

- No test guards the `network_search` `limit` of 40 (F17, accepted). The longest case measured is 48,052 characters, so about 2,000 are left.
- `answer-size.test.ts` covers `dns_search` only. The `limit` values of the other tools rest on measurements made by hand.
- Two log lines made to share an ID would stop a whole source with an error (F2, accepted, because it needs about 2^64 hash calls).
- The conflict with `main` in `docs/ocsf-aws-mapping.md` was resolved after the last review pass, and that text was not reviewed again. It keeps both tables, as the release plan asked, and its introduction describes them.
- How a model uses `coverage` and the lists of gaps has not been tested. The requirements leave that to a later stage.
- Memory use with originals kept has not been measured. `20261227-offline-safety-and-scale` covers large bundles.
- Until that item is done, `get_original` returns a secret in a log as it stands, as `raw` already did.
- The rollback has not been rehearsed.
- The description of pull request #18 is only a list of commit titles. It does not mention that scripts reading the answers have to change.
- `verify.command` is not configured, so there is no test receipt.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`, and `transitions.log` again holds only the last transition.
