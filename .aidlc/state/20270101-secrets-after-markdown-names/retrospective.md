# Retrospective: hide a secret whose name has Markdown around it

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #49 on 2027-01-01. A password, key or token is now also hidden when the name before it is in bold or in backticks, such as `**password:** V`. `V` stands for the secret.
- **Checked:** "Build and test" passed on the pull request, on the merge commit and on the close-out commit. For this retrospective, nine forms were tried on `main`, and each gave the result that the records state.

## What surprised us?

- **The change made some secrets readable that were hidden before, and testing had set the sign of it aside.** Random texts had shown a few such cases. `test-results.md` explained them as scrambled text, or as an ARN that "stays after a plain name too". The review found a form that a person could write, `` **password:** `<ARN>,password=V` `` (`code-review.md.review.md` F2). After a plain name without quotes or backticks, `V` is hidden there.
- **The first fix covered backticks and not quotes.** The next review pass found the same leak in quotes (F11). One part remains by choice: when the text in the quotes or backticks has more than 200 characters, `V` stays readable, and it was hidden before (`unattended-stops.md`, entry 18).
- **Ten new timing tests could not fail.** Their texts held only signs and no name, so the search ended before it reached the new code (F4).

## What would we do differently?

- Try the plain form of each leftover case before calling it harmless, and write down how many were looked at.
- After a leak is found in one kind of value, try the other kinds at once: a word, quotes and backticks.
- For a new timing test, make the new code slow in a copy and see the test fail. The review did this, and 26 tests failed.

## What took longer than expected?

- **Review and testing took 50 of the 71 minutes.** Implementation took 6m 34s. `aidlc cost` counts 51 minutes of the whole as idle. The record does not say what was waited for, but both phases ran the whole suite on Linux about 20 times each.
- **Those runs were needed because timing tests fail now and then on Linux,** on `main` too: 1 of 12 and 1 of 10 runs there, and 4 of 11 on the branch before the review (`test-results.md`, `code-review.md`). The final branch had 0 of 10. The check measures the full length only once, so one slow measurement is enough. Correcting that is queued.
- The record gives no expected times to compare with. The roadmap item said "hours".

## Constitution and register

- `ADR-0001` (reading YAML with a package) is cited in `design.md` only to say that it is not touched. Should it change? Not asked: this was written unattended.

## Review findings

- **By lens:** security none; adversarial 6 minor; project rules 1 minor; compliance none, because no pack is installed. 6 are resolved and 1 is an accepted risk. None was rejected. The other 12 entries only record what was checked.
- **By phase that could have caught it:** requirements 1 (F7), design 3 (F2, F3, F11), implementation 2 (F4, F5), none 1 (F16: the sentence was written during the review). This is the judgement of this retrospective.

There are no critical or major findings. Listed are the minor ones that repeat an earlier lesson.

**F2 and F11, minor: a secret behind an ARN became readable, first in backticks and then in quotes** (`code-review.md.review.md`)

- **Could have been caught in:** design, which says that only a value without quotes is read again.
- **What stops it next time:** a test covers both kinds of value, with four separators and four forms. [test: tools/src/__tests__/hide-markdown-names.test.ts]
- repeats: "The first fix listed one exact name and left a possible sibling wrong." — from 20261227-aws-normalizers, 2026-12-28

**F4, minor: the timing tests for "the signs alone" never reached the new code** (`code-review.md.review.md` F4)

- **Could have been caught in:** implementation, by asking what has to break for the test to fail.
- **What stops it next time:** the texts now end in a name with a password, and the tests expect one hidden value. [test: tools/src/__tests__/hide-text.test.ts]
- repeats: "Its text never reached the one place where the result quotes the report, so it passed whatever the code did." — from 20261229-presigned-urls-in-reports, 2027-01-01

**F5, minor: the required check may fail more often on Linux** (`code-review.md.review.md` F5)

- **Could have been caught in:** implementation, which added 85 timed searches.
- **What stops it next time:** the check measures again before it fails. Queued as `20270101-repeat-slow-timings`. [test: tools/src/__tests__/search-growth.test.ts]
- repeats: "Tests with a limit of a few seconds failed on correct code while other work used the processor." — from 20261227-list-sources, 2026-12-29

**F7, minor: the list of texts that describe hiding was incomplete** (`code-review.md.review.md` F7)

- **Could have been caught in:** requirements. They cite the guidance that asks for the full list, and still missed the agent's prompt and its source. None of the missed texts had to change.
- **What stops it next time:** step 1 of that guidance. [guidance: .aidlc/guidance/changing-or-removing-a-feature.md]
- repeats: "The list of files to correct had named the generated prompt but not the source that held the text." — from 20261227-remove-live-aws, 2026-12-28

**F16, minor: two of three records gave the limit of 200 characters wrongly** (`code-review.md.review.md` F16)

- **Could have been caught in:** none of the three phases. The fix of F11 wrote the sentence three times, and not in the same way.
- **What stops it next time:** the part of the same guidance on correcting a statement. [guidance: .aidlc/guidance/changing-or-removing-a-feature.md]
- repeats: "The three were corrected, but the fourth repeated the wrong claim in two other lines, one of them in the rollback steps." — from 20261229-knowledge-entries-in-guidance, 2026-12-29

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 2m 14s |
| Design | 5m 46s |
| Implementation | 6m 34s |
| Testing | 20m 17s |
| Review | 29m 32s |
| Deployment | 6m 32s |
| Total | 1h 10m 55s |

## Cost

From `aidlc cost`: $13.12 at API prices, 8.6M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 0.5M | $0.69 |
| Design | 1.3M | $1.25 |
| Implementation | 0.7M | $1.03 |
| Testing | 1.9M | $0.73 |
| Review | 4.2M | $9.43 |
| Deployment | no data | no data |

**Autopilot's record gives more:** $15.76 and 10.4M tokens for five sessions, of which $9.84 is the review. The record does not explain the difference.

## Queued

- `20270101-repeat-slow-timings`: measure a slow search again before its timing test fails.

## Observed, not queued

- **These stay readable on `main`:** `_**Admin password:**_ V`, `1.**Admin password:** V`, `**Admin password (old):** V` and `` `--password` V ``. All were so before this change, and the records name them.
- **After a plain name in quotes, `password: "<ARN>,password=V"` is readable too,** at any length. It was so before (F11), and the release plan does not name it.
- No test fixes the limit of 200 characters, so a change to it would go unnoticed (F16).
- In the last comparison of 22 million random texts, 53 had a value that was hidden before and is readable now. 18 were looked at, and 35 were not.
- The script for these comparisons is not in the repository, so the next change to the search has to write it again.
- `design.md` still describes the code from before `unattended-stops.md`, entries 10 and 13, and before F2 and F11.
- Why a timing test is sometimes slow on Linux was not found out.
- No real log with such text was tried. None is known, as the roadmap item says.
- The autopilot watcher, not a person, kept five interpretations: entries 3, 4, 14, 17 and 18 in `unattended-stops.md`. Entry 18 accepts that a secret hidden before can now be readable.
- The title of pull request #49 is only the name of the branch.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 20 KB and has more than 25 sections, so consolidation is due. That needs a person.
