# Retrospective: support Okta System Log exports

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #46 on 2027-01-01. Exports of the Okta System Log load when a manifest names them. 44 event types are converted, and 21 of them are linked to ATT&CK techniques.
- **Checked:** "Build and test" passed on the pull request, and the CI run on the close-out commit passed.

## What surprised us?

- **A new source still needed changes outside its own files.** The branch changed 16 shared files, each listed as a design fault in `docs/ocsf-okta-mapping.md`. They are tests, documents and stored answers. No tool, answer field, prompt or OCSF type changed (`code-complete.md`). So the claim of the project holds for those, and not yet for the tests and documents.
- **The item could not be closed after the merge.** `20261229-correct-aws-event-names` had changed a requirement that Okta's spec delta also changes. The review had tried the delta before that (`code-review.md`). `main` was then merged into the branch with the new text (`fbb720f`). That session ran the build and the tests, which passed, but did not try the delta again. Autopilot found it at the close-out. The delta was corrected on `main` (`148050e`), and the item was closed by hand (`9e0a5c2`).
- **The technique lookup misses an Okta event in the form that its description asks for** (`code-review.md.review.md` F9). It was tried again for this retrospective on `main`, with the same result.

## What would we do differently?

- Try the spec delta again each time `main` is merged into a branch.
- List every document about the changed parts in the requirements. Neither the requirements nor the design mention the guidance page that asks for this, and three review passes each found another outdated text (F5, F10, F14).
- Test a tool also in the form that its own description gives, not only in the form of our data.

## What took longer than expected?

- **Deployment lasted 2h 5m,** nearly all of it waiting. Solving the conflict changed code after the review, so autopilot asked for a merge by hand. The pull request was ready at 19:52 UTC and was merged at 21:49 (autopilot's run log).
- **Review was the longest working phase,** with 34m 31s and $20.59 of $33.45. It had four passes and found ten minor points. None changed product code.
- The record gives no expected times to compare with. The roadmap item said "days", and the work before the pull request took 1h 11m.

## Constitution and register

- `ADR-0001` (reading YAML with a package) is cited in `design.md` only to say that it is not affected. Should it change? Not asked: this was written unattended.

## Review findings

- **By lens:** security none; adversarial 6 minor; project rules 4 minor; compliance none, because no pack is installed. 8 are resolved and 2 are accepted risks. None was rejected. The other 10 entries only record what was checked.
- **By phase that could have caught it:** requirements 4 (F5, F10, F14, F15), design 2 (F4, F9), implementation 3 (F2, F3, F8), none 1 (F18: autopilot wrote the line during the review). This is the judgement of this retrospective.

There are no critical or major findings. Listed are the minor ones that repeat an earlier lesson, and F9, which is queued.

**F5, F10, F14 and F15, minor: documents still described only AWS, or one pack** (`code-review.md.review.md`)

- **Could have been caught in:** requirements, by listing every file that describes the catalog and the sources.
- **What stops it next time:** step 1 of the guidance page, which asks for that list. It existed and was not used here. [guidance: .aidlc/guidance/changing-or-removing-a-feature.md]
- repeats: "A data set was replaced, and the requirements named four documents to correct. A diagram, a code comment and the notes on two older comparisons also described it, and only the review phase found them." — from 20261227-attack-catalog, 2026-12-29

**F8, minor: the sentence that corrected F2 was itself one file short** (`code-review.md.review.md` F8)

- **Could have been caught in:** implementation. The list was written by reading the direct imports only.
- **What stops it next time:** a test now compares the sentence with all files that the code for Okta loads. [test: tools/src/__tests__/okta-mapping.test.ts]
- repeats: "The three were corrected, but the fourth repeated the wrong claim in two other lines, one of them in the rollback steps." — from 20261229-knowledge-entries-in-guidance, 2026-12-29

**F9, minor: `catalog_lookup` finds no technique for `Okta:user.session.start`** (`code-review.md.review.md` F9)

- **Could have been caught in:** design, by asking how the agent will name an Okta event.
- **What stops it next time:** a test fixes what both forms answer today. Making both work is queued as `20270101-okta-events-in-catalog-lookup`. [test: tools/src/__tests__/okta-pack.test.ts]

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 3m 9s |
| Design | 8m 24s |
| Implementation | 21m 19s |
| Testing | 3m 31s |
| Review | 34m 31s |
| Deployment | 2h 5m 25s |
| Total | 3h 16m 20s |

## Cost

From `aidlc cost`: $33.45 at API prices, 28.6M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 1.4M | $1.73 |
| Design | 3.3M | $3.63 |
| Implementation | 7.6M | $7.01 |
| Testing | 1.0M | $0.49 |
| Review | 15.3M | $20.59 |
| Deployment | no data | no data |

**Autopilot's log gives more:** $35.96 for six sessions, of which $21.14 is the review and $0.38 the session that solved the conflict. The record does not explain the rest of the difference.

## Queued

- `20270101-okta-events-in-catalog-lookup`: make the lookup find an Okta event in the form that the tool asks for.
- `20270101-outdated-spec-deltas`: fail the tests when a spec delta was written against an older text.

## Observed, not queued

- **No real Okta export was tried.** All records are made up from Okta's public description.
- Tokens in a format of Okta's own are not recognised as secrets, so they are not hidden. The document says so.
- `workflow/README.md:68` still says that the lookup resolves "observed CloudTrail events". Four review passes did not name it. The first queued item includes it.
- `20270101-new-source-fails-tests` was written before this merge. Okta already corrected the tests that failed, so its numbers are out of date. With a ninth source in a copy, 25 tests failed (`code-complete.md`).
- The description of the tool `list_sources` names only `ocsf` as a source whose other files still load when one fails. That is true for `okta` too.
- Two Okta events are linked to a parent technique, because the exact one would have changed a frozen answer (`unattended-stops.md`, entry 7).
- The product manual and the architecture page still name only AWS logs (F15). They follow the stages of the plan.
- The list of design faults is compared with the branch by hand (F4).
- One timing test in `hide-json.test.ts` failed once in a Linux container on a busy computer, with 376 ms against a limit of 320 ms. It passed in every later run.
- The autopilot watcher, not a person, kept six interpretations, entries 2, 3, 4, 5, 7 and 10 in `unattended-stops.md`. Rodrigo Asensio kept entry 6, the changed stored answers.
- The merge that solved the conflict was not reviewed by the reviewer. The build and all 4,641 tests passed on it.
- The title of pull request #46 is only the name of the branch.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 20 KB and has more than 25 sections, so consolidation is due. That needs a person.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`.
