# Retrospective: official names for OCSF numbers

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #15. The stored OCSF schema now holds the official name of each allowed number, except 46 observable types. The tests of converted Okta events compare these names with names written by hand. No tool, answer or server code changed. "Build and test" passed on the pull request and on the merge commit.

## What surprised us?

- **The code had no defect, but its descriptions did.** Testing found nothing to fix, and both review findings were wrong statements in documents or records (`test-results.md`; `code-review.md.review.md` F2 and F9).
- **A passing test protected one of the wrong statements.** The README and `NOTICE` said that the names of types are kept from the source, but the build script puts them together. The test for these documents expected that same sentence, so it passed.
- **Not every allowed number has an official name.** For 11 of the 46 observable types that the script collects, the source gives none where the number is defined. The copy leaves all 46 without a name and says so (`unattended-stops.md` entry 2).

## What would we do differently?

- Compare each sentence about the schema copy with the script that writes it before a test fixes the wording. `requirements.md` already said that a type name is the class name and the activity name joined. The design still said that type names are kept.
- Look at the knowledge entries when a statement is corrected elsewhere. The first fix corrected four documents. The decision entry was also imprecise about type names, and only the second review pass found it (F9).

## What took longer than expected?

Review took 12m 29s of the 26m 29s total, in three passes. The first two led to changes of text only, and the build, the tests and the rebuild from the OCSF source were run again on the final code. Deployment took 1m 33s.

## Review findings

- **By lens:** adversarial 2 minor; security, project rules and compliance none. Both were resolved. The other 15 entries only record what was checked. None was rejected.
- **By phase that could have caught it:** design 2 (F2 and F9).

There was no critical or major finding. One minor finding repeats an earlier lesson:

**F2, minor: README and `NOTICE` said the type names are kept, but the script composes them** (`code-review.md.review.md` F2)

- **Could have been caught in:** design, which gave the wrong sentence for the README, although its own table showed how the name is made.
- **What stops it next time:** the test now expects the corrected sentences, so this statement cannot go back unnoticed. It does not check whether other sentences are true. [test: tools/src/__tests__/ocsf-isolation.test.ts]
- repeats: "A test proved that every field and number in a mapping document existed in the schema, but not that they meant the right thing." — from 20261227-ocsf-types-and-validation, 2026-12-28

## Earlier lessons this closes

`20261227-ocsf-types-and-validation` and `20261227-normalizer-interface` both found that a valid number with the wrong meaning passed every check. For converted Okta events, a test now fails and shows both names. The testing phase confirmed this for nine changed numbers, and implementation for the account lock.

A name does not show everything. "Create" does not say whether a user or a key is created, so a person still has to read the description in such cases.

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 1m 53s |
| Design | 4m 41s |
| Implementation | 3m 50s |
| Testing | 2m 03s |
| Review | 12m 29s |
| Deployment | 1m 33s |
| Total | 26m 29s |

## Cost

From `aidlc cost`: $4.60 at API prices, 6.2M tokens, most of them cache reads. It has no data for deployment.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 620k | $0.63 |
| Design | 1.3M | $1.35 |
| Implementation | 2.1M | $1.40 |
| Testing | 547k | $0.27 |
| Review | 1.5M | $0.95 |

## For `20261227-aws-normalizers`

This instance leaves the check of AWS events by name to that item, but the item's acceptance criteria do not mention it. AC-2 there asks only that events are valid, and a valid number can still have the wrong meaning.

`namesIn` in `tools/src/__tests__/ocsf/names.ts` lists the names of the numbers in an event, except the category and the type, which follow from the class and the activity. `okta-normalizer.test.ts` shows how to compare them with names written by hand.

## Queued

Nothing. The hand-over above belongs to `20261227-aws-normalizers`, which is already in progress. A separate item would duplicate it.

## Observed, not queued

- The numbers in `docs/ocsf-aws-mapping.md` are not compared with the stored names by a test. The requirements left this out of scope.
- No automated test compares the whole schema copy with the OCSF source, because that needs a checkout of it. The rebuild was run by hand and left no difference; a few names are also checked against values written by hand.
- The rollback has not been rehearsed.
- The description of pull request #15 is only a list of commit titles, as in #13 and #14.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`, and `transitions.log` again holds only the last transition.
