# Retrospective: gap words that only a statement of the gap earns

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #58 on 2027-01-02. In four of the five answer keys, a gap (something the logs cannot show) is no longer earned by a name or by advice. The Okta key, `larkfield-incident`, was left out.
- **Checked:** "Build and test" passed on the last commit of the branch. On the merge commit it was still running. For this retrospective, `gap-words.test.ts` was run on `main` at `8469c529`: 213 of 213 tests pass.

## What surprised us?

- **Stricter words fail most fair reports that they were not tuned on.** 47 of 54 made-up fair reports used for tuning pass, and 9 of 30 others; before the change it was 27 of 30 (`code-complete.md`). Rodrigo kept the stricter words, and every missed gap is to be read by hand (`unattended-stops.md`, entry 8).
- **Real reports now exist, and the old words misled there too.** They are in pull request #56. Its three AWS reports scored 50, 67 and 67 for gaps with the old words, from words such as "dns" and "logging". With the new ones they score 0, 17 and 0. #56 says that they name almost none of the expected gaps, and that one right statement in each of two reports was missed. The Northgate report names both gaps and still scores 100.
- **One new phrase was earned wrongly in a real report.** "No flow record starts between 16:14:56 and 16:16:30" is about time, and earned the gap about a subnet without flow logs (run 2 on the AWS incident).
- **The Okta key has the same weakness.** A text that says everything is known scores 83 with it and passes. This was measured for this retrospective. Queued.
- **`main` got a fifth answer key during the review,** and the new test would have failed for it (`code-review.md.review.md` F11).

## What would we do differently?

- Check each phrase alone, in a sentence that says the opposite, before the first review. The design measured whole reports only, and none of its careless ones used the weak phrases.
- Turn a finding into a rule that a test applies to every phrase. That came in the third round of fixes, and it found more words of the same kind.
- Look at the changed files of open branches during design. The branch with the fifth key was already being built.
- Leave no key out without scoring a careless text with it first.

## What took longer than expected?

- **The review:** 47 of 89 minutes and 77 % of the cost, for five passes. Four of them found more phrases of the same kind, and the fifth accepted what was left (F2 to F5, F12, F19, F24, F30).
- The roadmap item said hours. The whole work took about one and a half.

## Review findings

- **By lens:** security none; adversarial 4 major and 7 minor; project rules 3 minor; compliance none, because no pack is installed. Twelve are resolved and two are accepted risks. None was rejected. The other 20 entries only record what was checked.
- **By phase that could have caught it:** requirements 0, design 10 (F2 to F6, F12, F13, F19, F24, F30), implementation 1 (F11). Three came from texts written during the review (F15, F26, F33). This is the judgement of this retrospective.

**F2, F3 and F12, major: advice, and claims that all is well, still passed the score for gaps**

- **Could have been caught in:** design, which chose the phrases and measured them with whole reports only.
- **What stops it next time:** single sentences that must earn nothing, and a rule for how a phrase may end. [test: evaluation/__tests__/gap-words.test.ts]
- repeats: "Testing and three review passes each found wordings of denial or doubt that still passed, and each correction covered mainly the forms just found." — from 20261227-cross-source-incident, 2027-01-02

**F19, F24 and F30, minor: more phrases of the same kind after each correction**

- **Could have been caught in:** design, as above.
- **What stops it next time:** the same test, for the endings that it lists. The rest was accepted in F30. [test: evaluation/__tests__/gap-words.test.ts]
- repeats: the same lesson as above.

**F11, major: the new test failed for a key that had just come to `main`**

- **Could have been caught in:** implementation. The test called its list "AWS", but built it by leaving out one name.
- **What stops it next time:** the test names its keys, and a key without a report fails with its name. [test: evaluation/__tests__/gap-words.test.ts]
- repeats: "A check on the branch alone cannot show what another item has added." — from 20261229-spec-text-for-list-sources, 2026-12-29

**F15, F26 and F33, minor: texts claimed more than the test checks**

- **Could have been caught in:** none of the three phases. The corrections during the review brought them in.
- **What stops it next time:** the guidance asks for every copy of a statement to be corrected. It does not ask whether the new statement is true. [guidance: .aidlc/guidance/changing-or-removing-a-feature.md]
- repeats: "A test that pinned the wording of two documents passed while the wording was wrong." — from 20261228-ocsf-value-names, 2026-12-28

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 2m 24s |
| Design | 14m 28s |
| Implementation | 6m 54s |
| Testing | 5m 30s |
| Review | 47m 19s |
| Deployment, with the wait for CI and the merge | 12m 21s |
| Total | 1h 28m 57s |

## Cost

From `aidlc cost`: $27.76 at API prices, 21.2M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 0.8M | $0.93 |
| Design | 2.6M | $3.82 |
| Implementation | 1.2M | $1.25 |
| Testing | 0.6M | $0.28 |
| Review | 15.8M | $21.39 |
| Deployment | 0.3M | $0.09 |

## Queued

- `20270102-gap-words-in-the-okta-key`: should come before `20270102-second-evaluation-runs`, which runs three times on that incident.

## Observed, not queued

- **"No flow record" in the AWS key** is earned by a statement about time, as above. The README says to add such a sentence to `NAMES_NO_GAP`.
- **A scorer that accepts more fair wordings** was option B of question 1. Rodrigo chose A. The AWS reports in #56 would still fail with every missed wording corrected, so they give no reason to reopen it.
- Nothing makes a new key join the strict list `STRICT` (F31). The queued item asks for a test.
- With the Wexcombe key, 1 of 10 unseen fair reports passes, against 2 of 10 before. No run on that incident is planned.
- The lists have 71 to 368 phrases for a gap. Nobody can check them by reading.
- `tasks.md` has no task for the Wexcombe key, which was changed during the review.
- `.aidlc/knowledge/modules/source-guide.yaml` is not valid YAML, so `aidlc knowledge` skips it (`code-complete.md`).
- The autopilot watcher, not a person, kept seven interpretations in `unattended-stops.md`: entries 3, 4, 5, 16, 18, 19 and 20. Entry 17, a deviation, has no review line.
- The rollback has not been rehearsed.
- `lessons.md` is over 78 KB and has more than 25 sections, so consolidation is due. That needs a person.
