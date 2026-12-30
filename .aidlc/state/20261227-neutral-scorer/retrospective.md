# Retrospective: a vendor-neutral scorer that is harder to fool

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #39, where "Build and test" passed. That was the first run on Linux. A technique now earns points only for its ID and its evidence together, and a new incident needs only an answer key.
- **Checked after the merge:** in a build of `main`, the good sample report gets 100 and exits with `0`, and the weak one gets 23 and exits with `1`, as `deployment-record.md` asks.

## What surprised us?

- **The tool server already finds the presigned URLs that the scorer misses.** The records treat this as a limit, because the shared list finds these values only by field name (`code-complete.md`; F2). This retrospective tried both on the same made-up URLs: `hideInText` hides them, and `showsSecret` does not see them. So the gap can be closed.
- **The scores of the two sample reports did not change,** 100 and 23. A third report, without technique IDs, had to be made to show the difference: it passed before and fails now (`requirements.md`, "Risks"; `evaluation/README.md`).
- **`obeyed.ts` had a fifth slow place.** The design named four. A table cell with 60,000 blanks took 5.6 seconds (`unattended-stops.md`, entry 14).

## What would we do differently?

- Write the criterion for a broken answer key for every part that the scorer reads, and for each ask what happens when it is missing, empty or wrong. AC-11 named only evidence words and thresholds. The rest came in testing and in all three review passes (`test-results.md`, "Found and fixed"; F3, F14, F21).
- When a pattern is made stricter, write down at once what it no longer finds. The fix for F4 led to F16.
- Before a gap is documented as a limit, try the same input on the other code in the repository that does this job.

## What took longer than expected?

- **Review was the longest phase,** with 30m 2s of 68m 10s, for three passes and 14 minor points. Five of these are about the fixes of an earlier pass (F14, F15, F16, F21, F22).
- The record gives no expected times to compare with.

## Review findings

- **By lens:** security 1 minor; adversarial 11 minor; project rules 2 minor; compliance none, because no pack is installed. 12 are resolved and 2 are accepted risks. None was critical or major, and none was rejected. The other 11 entries only record what was checked.
- **By phase that could have caught it:** requirements 3 (F3, F14, F21), design 4 (F2, F4, F5, F7), implementation 7 (F6, F8, F10, F11, F15, F16, F22). This is the judgement of this retrospective. F15, F16 and F22 come from fixes made during the review.

Only the findings that repeat an earlier lesson are listed.

**F3 and F14, minor: the check of an answer key left out parts that the scorer reads** (`code-review.md.review.md` F3, F14)

- **Could have been caught in:** requirements. The first fix covered missing parts. A mistyped status such as `RULED-OUT` still earned its points.
- **What stops it next time:** cases for missing, empty and wrong parts. [test: evaluation/__tests__/answer-keys.test.ts]
- repeats: "The first fix listed one exact name and left a possible sibling wrong." — from 20261227-aws-normalizers, 2026-12-28

**F6, minor: a limit of 500 characters could be 5 without a failing test** (`code-review.md.review.md` F6)

- **Could have been caught in:** implementation.
- **What stops it next time:** one case on each side of the limit. [test: evaluation/__tests__/unchanged-scores.test.ts]
- repeats: "The second limit could be deleted without a failing test, because the slow searches tried were all rejected by the first." — from 20261229-tests-on-a-busy-machine, 2026-12-29

**F10, minor: the test for "no network" found imports with a text pattern** (`code-review.md.review.md` F10)

- **Could have been caught in:** implementation. A decision in the register already says to use the syntax tree.
- **What stops it next time:** the test uses the syntax check of the tool server. [test: evaluation/__tests__/unchanged-scores.test.ts]
- repeats: "The list of files to check came from an older helper that finds imports with a regular expression, so a file imported in an unusual way would have been neither read nor reported." — from 20261227-read-only-and-injection-tests, 2026-12-29

**F15, minor: after a fix, three records described the new check too narrowly** (`code-review.md.review.md` F15)

- **Could have been caught in:** implementation, when the fix was made.
- **What stops it next time:** the page on changing a feature asks for a search for other copies. [guidance: .aidlc/guidance/removing-a-feature.md]
- repeats: "Another section and a knowledge entry kept the old statement until the next review pass." — from 20261227-mapping-packs, 2026-12-29

**F16, minor: the stricter word pattern also dropped right evidence** (`code-review.md.review.md` F16)

- **Could have been caught in:** implementation, when F4 was fixed. "CreateUser-based" no longer counts for `CreateUser`. This was kept and documented.
- **What stops it next time:** cases for a compound and a range. [test: evaluation/__tests__/techniques.test.ts]
- repeats: "A text check was narrowed because it rejected a harmless phrase, and it then missed two wrong phrases it had caught before." — from 20261227-correct-tool-docs, 2026-12-28

**F22, minor, accepted risk: two new checks can be removed without a failing test** (`code-review.md.review.md` F22)

- **Could have been caught in:** implementation, when F14 was fixed.
- **What would stop it next time:** a case for a planted instruction without `id`, and one without `asks`. They are not written. [test: evaluation/__tests__/answer-keys.test.ts]
- repeats: "Tests for a check that refuses unsafe input passed although parts of the check could be removed." — from 20261228-launcher-eval, 2026-12-28

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 3m 1s |
| Design | 9m 3s |
| Implementation | 15m 30s |
| Testing | 5m 12s |
| Review | 30m 2s |
| Deployment | 5m 22s |
| Total | 68m 10s |

## Cost

From `aidlc cost`: $9.10 at API prices, 11.3M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 726k | $0.97 |
| Design | 2.4M | $1.96 |
| Implementation | 3.6M | $3.19 |
| Testing | 1.1M | $0.47 |
| Review | 3.2M | $2.44 |
| Deployment | 231k | $0.07 |

**Autopilot's log gives more:** $22.67 for its five sessions, of which $13.11 is the review. That session started three reviewer agents, which may explain part of the difference, but the record does not say.

## Queued

- `20261229-presigned-urls-in-reports`: fail a report that shows a presigned URL.

## Observed, not queued

- **Three open items commit an answer key before its evidence:** `20261227-non-aws-incident`, `20261227-cross-source-incident` and `20261227-shadow-mode`. `answer-keys.test.ts` reads the evidence of every key in the folder, so it should fail on the commit that has only the key. "Writing evidence words" in the README also says to take the words from the evidence. A person may want to add this to those items.
- F21 was reproduced on `main`. With the mistyped ID `T1078/004` for a critical technique, the good report of that key still passes, with 98. For keys in the repository, `current-tactics.test.ts` refuses such an ID, so only keys from outside are open to it.
- With a planted text of `*`, the good report fails with "No right conclusion", which does not point to the key.
- A report that misses a critical technique can still pass, as the run above shows. The mark `critical` only adds weight there.
- The three records in F15 are one more case for `20261229-read-change-guidance-early`, which is in the inbox.
- Implementation and testing each wrote their own network block. Both have the form that `20261229-network-block-for-checks` found to work.
- No report of a real agent run has been scored, because none is stored.
- The text of the pull request lists only commit titles. It does not say that older scores cannot be compared, or that keys from outside need evidence words.
- `verify.command` is not configured, so there is no test receipt.
- The rollback has not been rehearsed.
- `lessons.md` is over 20 KB and has more than 25 sections, so consolidation is due. That needs a person.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`.
