# Retrospective: build the technique catalog from official ATT&CK data

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #35. The catalog has the 706 active techniques of ATT&CK Enterprise 20.2, and `T1562.008` now gives `T1685.002` and says that the ID changed. "Build and test" passed on the pull request and on the merge commit.

## What surprised us?

- **A folder check accepted the wrong folder.** `catalog:update` took any folder with a `catalog/` in it for the root of the repository. After a build, `dist/` has one too, and a catalog written there would have been used instead of the real one (`code-review.md.review.md` F3).
- **Five descriptions stop before a list.** The design kept the first paragraph because it "is whole". For five techniques it ends with "such as:" or similar, and the list is missing (F4, accepted).
- **More texts described the catalog than the four in AC-21.** `docs/product/architecture.html`, `tools/src/index.ts` and `evaluation/README.md` were found only in the review phase (`unattended-stops.md`, entry 13; F8).
- Testing found no defect in the implementation, and the review found nothing critical or major.

## What would we do differently?

- List every file that describes the catalog in the requirements, as `.aidlc/guidance/removing-a-feature.md` asks. Neither `requirements.md` nor `design.md` names that page.
- Read how the shortened descriptions end, not only how long they are.
- When the design drops a text from the answers, plan the sentence that tells users. The loss of the longer AWS descriptions was in the design and in `code-complete.md`, but in no user document until the review (F5).

## What took longer than expected?

- **Review was the longest phase:** 16m 53s of 57m 53s, with two passes for seven minor points.
- **Implementation cost the most:** $2.83 of $7.56, for the build command, the data, the lookup and the documents.
- The record gives no expected times to compare with.

## Review findings

- **By lens:** security 1 minor (resolved); adversarial 5 minor (4 resolved, 1 accepted); project rules 1 minor (resolved); compliance none, because no pack is installed. None was rejected. The other 7 entries only record what was checked.
- **By phase that could have caught it:** requirements 1 (F8), design 4 (F2, F3, F4, F5), implementation 1 (F6). F7 was about a record that the review phase itself had written.

**F8, minor: two texts about the catalog were left as they were** (`code-review.md.review.md` F8)

- **Could have been caught in:** requirements. AC-21 names four documents, and there is no list of all files that describe the catalog.
- **What stops it next time:** the page on changing a feature asks for that list, but it is on-demand and only the reviewer cited it. Having it read at the start of each phase is queued as `20261229-read-change-guidance-early`. [guidance: .aidlc/guidance/removing-a-feature.md]
- repeats: "After a tool was added, a diagram, its text alternative and a knowledge entry still gave the old number of tools. The test for the number read only the files that the task had listed, so it passed." — from 20261227-evidence-honesty, 2026-12-28

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 2m 49s |
| Design | 5m 50s |
| Implementation | 12m 25s |
| Testing | 5m 25s |
| Review | 16m 53s |
| Deployment | 14m 31s |
| Total | 57m 53s |

## Cost

From `aidlc cost`: $7.56 at API prices, 9.7M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 667k | $0.80 |
| Design | 1.5M | $1.80 |
| Implementation | 3.5M | $2.83 |
| Testing | 1.6M | $0.56 |
| Review | 2.5M | $1.57 |
| Deployment | no data | no data |

## Queued

- `20261229-read-change-guidance-early`: have the page on changing a feature read at the start of each phase.

## Observed, not queued

- **Two leftovers are named in no open item.** `20261227-mapping-packs` is already in progress and owns the AWS entries, so a person may want to add them there:
  - The longer AWS descriptions in `ttc.json` are no longer returned. For `T1098.001` they held the limit of two access keys for each user (F5).
  - The AWS-only technique `T1562.A001` still has the revoked `T1562` as its parent (F6). `20261227-current-tactics` covers tactics and answer keys, not parents.
- The answer keys still expect `T1562.008` and Defense Evasion until `20261227-current-tactics`. A report with only the new names can lose points until then.
- No test finds a description that ends with a colon, so a later ATT&CK version can add more without a sign.
- `design.md`, section 1, still describes the command without the size limit and with the earlier folder check. `code-review.md` records the difference.
- The knowledge entry `catalog-first-paragraph-description` does not say that five descriptions stop before a list.
- A test container without `--init` failed 5 tests of `run-tests.test.ts`, because its first process did not collect ended processes. `test-results.md` has the way round it.
- No run showed that the new tests fail on the old code, except those for F2 and F3: `verify.baseline` is not configured. `verify.command` is not configured either, so there is no test receipt.
- The autopilot watcher, not a person, kept the six interpretations in `unattended-stops.md`.
- The description of pull request #35 is a list of commit titles. It does not tell users about the changed answers.
- The rollback has not been rehearsed.
- `lessons.md` is over 20 KB and has more than 25 sections, so consolidation is due. That needs a person.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`.
