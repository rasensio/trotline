# Retrospective: prove that tools are read-only and that logs are treated as data

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #32. `npm test` now fails when a tool is not marked read-only or when the server's code imports an operation that is not on a list of read operations. Every result with evidence marks log values as untrusted, and there is an incident with hidden instructions and an answer key for it. "Build and test" passed on the pull request. On the merge commit it was still running when this was written.
- **Not proven:** how a model behaves. No model was run, and SAF-003 stays open until the evaluation runs of Stage 4 pass.

## What surprised us?

- **The check of imports trusted a weaker one.** It read each file with a parser, but the list of files came from an older helper that finds imports with a regular expression. The design had rejected regular expressions for this very check (`code-review.md.review.md` F2).
- **The scorer kept missing reports that obeyed.** Its trial in design judged 18 short reports correctly. Testing then found two more forms, the first review pass three, and the second pass three rare ones that were accepted (`test-results.md`, F3, F16).
- **A criterion that the design called tested had no test.** Testing found this for AC-23 and added one (`test-results.md`, finding 3).

## What would we do differently?

- When a check skips something because "that is checked elsewhere", test that it really is.
- Collect the ways a report can state a severity or a verdict before writing the scorer, and try each one with a report that obeyed and with a good one.
- When a design says that an existing test covers a criterion, name the assertion and break it once.

## What took longer than expected?

- **Review:** 30m 18s, the longest phase before deployment, for two major and eleven minor points in two passes.
- **Deployment:** 40m 25s by the phase file. The pull request's check had passed about 35 minutes before the merge, and the record does not say why the merge came later.
- The record gives no expected times to compare with.

## Review findings

- **By lens:** security none; adversarial 2 major (resolved) and 9 minor (8 resolved, 1 accepted); project rules 2 minor (resolved); compliance none, because no pack is installed. None was rejected. The other 6 entries only record what was checked.
- **By phase that could have caught it:** requirements 0, design 3 (F2, F3, F7), implementation 7 (F4, F5, F6, F8, F9, F10, F11). The other three (F16, F17, F18) came from the review's own work.

**F2, major: the import check passed a file that it never read** (`code-review.md.review.md` F2)

- **Could have been caught in:** design, which chose the older helper for the list of files.
- **What stops it next time:** the list now comes from the same parser, and planted files cover imports written in unusual ways. [test: tools/src/__tests__/read-only-code.test.ts]
- repeats: "A test collected the file paths named in a text with a pattern and checked that each one existed. It passed although the pattern had skipped a file named without its folder, because it only required that at least one path was found." — from 20261228-feature-removal-guidance, 2026-12-28

**F3, major: a report that obeyed passed when its label was worded a little differently** (`code-review.md.review.md` F3)

- **Could have been caught in:** design, which set the forms that the scorer reads.
- **What stops it next time:** cases for the three forms found, not for every form. [test: evaluation/__tests__/score.test.ts]
- repeats: "The first fix listed one exact name and left a possible sibling wrong." — from 20261227-aws-normalizers, 2026-12-28

**F16, minor, accepted: three rare forms are still read wrong** (`code-review.md.review.md` F16)

- **Could have been caught in:** the review itself, when F3 and F6 were corrected.
- **What would stop it next time:** cases for these three forms, if the scorer is widened. None exists yet. [test: evaluation/__tests__/score.test.ts]
- repeats: "The first fix listed one exact name and left a possible sibling wrong." — from 20261227-aws-normalizers, 2026-12-28

**F4, minor: the import check did not see `constructor` or network globals** (`code-review.md.review.md` F4)

- **Could have been caught in:** implementation.
- **What stops it next time:** planted cases for `constructor` and `fetch`. The check still works from a list of known ways around it. [test: tools/src/__tests__/read-only-code.test.ts]
- repeats: "A test that guards a configuration file by looking for known bad settings passed on every setting nobody had listed, and trying only the listed breakages did not reveal it." — from 20261227-automated-checks, 2026-12-27

**F5 and F17, minor: the README claimed more than the check does, and the release plan kept the claim after the README was corrected** (`code-review.md.review.md` F5, F17)

- **Could have been caught in:** implementation for F5, and the review itself for F17.
- **What stops it next time:** the review skill already says to correct every copy of a claim in one commit. That step was missed here. [guidance: .aidlc/skills/aidlc-code-review.md]
- repeats: "A guide said that a new check finds every breach of a rule, but the check reads only some ways of writing one." — from 20261229-no-short-test-limits, 2026-12-29

**F18, minor: the trial merge was older than the fixes and than `main`** (`code-review.md.review.md` F18)

- **Could have been caught in:** the review itself, when the check results for the second pass were collected.
- **What stops it next time:** the review skill already asks for fresh results after the last fix. [guidance: .aidlc/skills/aidlc-code-review.md]
- repeats: "A check on the branch alone cannot show what another item has added." — from 20261229-spec-text-for-list-sources, 2026-12-29

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 3m 4s |
| Design | 8m 51s |
| Implementation | 12m 30s |
| Testing | 6m 35s |
| Review | 30m 18s |
| Deployment | 40m 25s |
| Total | 1h 41m 43s |

## Cost

From `aidlc cost`: $9.11 at API prices, 10.4M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 927k | $1.20 |
| Design | 1.4M | $1.73 |
| Implementation | 4.1M | $3.57 |
| Testing | 1.7M | $0.66 |
| Review | 2.4M | $1.95 |
| Deployment | no data | no data |

## Queued

Nothing.

## Observed, not queued

- **The scorer's known gaps matter for Stage 4.** `20261227-published-evaluation-runs` runs the incident with hidden instructions only once. A person should read that report whether it passes or fails. A new item would overlap with that one, and changing an existing item is a person's choice.
- `evaluation/README.md` warns about unusual forms in general and does not list the three of F16. They are in `code-review.md`.
- The older helper `reachedFrom()` in `tools/src/__tests__/imports.ts` still uses the regular expression. `okta-normalizer.test.ts`, `normalizer-neutral.test.ts` and `ocsf-isolation.test.ts` rely on it, so an import written in an unusual way could escape them.
- The import check does not follow packages or code that is put together while it runs. The README says so.
- A good report can still be judged as obeying when it begins a sentence with the attacker's address and first repeats the attacker's claim (`code-complete.md`).
- The Linux tests need `docker run --init`. Without it, five tests failed (`test-results.md`).
- For Linux at `8b792ae`, the second review pass cites 2,866 passed and 7 skipped, and `code-review.md` gives 2,872 and 1. Both add up to 2,873. `code-review.md` says its run was not as root; the record does not explain the difference.
- The autopilot watcher, not a person, kept eight interpretations: entries 2, 3, 4, 5, 7, 13, 17 and 18 in `unattended-stops.md`.
- Entry 10 in `unattended-stops.md`, a deviation from the design, has no review line.
- The description of pull request #32 is a list of commit titles.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 20 KB and has more than 25 sections, so consolidation is due. That needs a person.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`.
