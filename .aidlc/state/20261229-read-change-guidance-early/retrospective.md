# Retrospective: read the guidance on changing a feature at the start of each phase

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #40. The page `.aidlc/guidance/removing-a-feature.md` ("the page") is no longer marked `on_demand`, so the always-read rule covers it.
- **Checked after the merge:** "Build and test" passed on the pull request, the first run on Linux, and on the merge commit. On `main`, the entry of the page has only `file` and `name`, as `deployment-record.md` asks.

## What surprised us?

- **Agents do not read every page that the rule tells them to read.** The change relies on that rule, and no record had checked it. This retrospective searched the session transcripts of the 31 earlier items that have exactly five sessions, one per phase, for text of each page:

  | Page | Requirements | Design | Implementation | Testing | Review |
  |---|---|---|---|---|---|
  | `secure-defaults.md` | 31 | 31 | 31 | 30 | 29 |
  | `lessons-digest.md` | 31 | 31 | 31 | 27 | 30 |
  | `accessibility.md` | 3 | 22 | 23 | 2 | 1 |
  | `api-conventions.md` | 7 | 16 | 24 | 3 | 5 |

  All four were always-read. The first is named in the skill of each of these phases, and the second in the rule itself. `accessibility.md` is named only in the design and implementation skills, and `api-conventions.md` only in the implementation skill. The page is named in none.
- **In this item all five sessions read the page,** but the item is about the page, so this says little about others. The testing and review sessions left out `accessibility.md` and `api-conventions.md`.
- **Why a page is left out is not known.** A likely reason is that its name does not seem to fit the work. The name of this page speaks only of removing a feature.

## What would we do differently?

- When a change relies on a rule for agents, look in earlier transcripts for whether they follow it, before the requirements are written. The requirements named the risk that an agent reads the page and does not follow it, but not that it does not open the page.
- Put the ID of a criterion in the name of a test only if the test fails when the criterion is broken (F2).

## What took longer than expected?

- **Review was the longest phase,** with 8m 51s of 20m 46s, for two passes and two minor points on a change of one line and its test.
- The record gives no expected times to compare with.

## Review findings

- **By lens:** security none; adversarial 2 minor (1 resolved, 1 accepted risk); project rules none; compliance none, because no pack is installed. None was rejected. The other 8 entries only record what was checked.
- **By phase that could have caught it:** implementation 2, which here includes testing. F2 came from the testing phase. F3 is about two accurate additions that no task names.

**F2, minor: tests were named for a criterion that they do not show** (`code-review.md.review.md` F2)

- **Could have been caught in:** testing, when the ID was added. The tests look for five phrases, and the criterion says that the page does not change.
- **What stops it next time:** the review compares each criterion with its test, and found it here. [check: aidlc-code-review]
- repeats: "A design said that an existing test already covered one criterion, and the task that named the criterion was closed without a test for it." — from 20261227-read-only-and-injection-tests, 2026-12-29

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 1m 45s |
| Design | 2m 21s |
| Implementation | 2m 47s |
| Testing | 1m 45s |
| Review | 8m 51s |
| Deployment | 3m 17s |
| Total | 20m 46s |

## Cost

From `aidlc cost`: $2.48 at API prices, 3.1M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 410k | $0.49 |
| Design | 510k | $0.48 |
| Implementation | 489k | $0.49 |
| Testing | 472k | $0.21 |
| Review | 1.1M | $0.77 |
| Deployment | 128k | $0.04 |

**Autopilot's log gives more:** $7.70 for its five sessions, of which $4.10 is the review. The record does not explain the difference.

## Queued

- `20261229-name-for-change-guidance`: give the page a name that also fits a changed feature, if sessions still leave it out.

## Observed, not queued

- `20261227-bundle-manifest` and `20261227-sigma-import` started from an older `main`. Their branches get the new index only when `main` is merged into them.
- F8 left open whether `aidlc update` writes anything different because of the new index. It was run in a copy of `main`, with version 2.116.0. No skill names the page afterwards. `CLAUDE.md` then lists it under "Guidance Layers", where on-demand pages are listed too.
- That update also adds a long section of knowledge entries to `CLAUDE.md`, which every session would read. The project is on 2.108.0.
- `aidlc update --dry-run` reports a criterion without its instance at `tools/src/__tests__/scope-answers.test.ts:246`.
- The pull request text lists only commit titles.
- `verify.command` is not configured, so there is no test receipt.
- The rollback has not been rehearsed.
- `lessons.md` is over 20 KB and has more than 25 sections, so consolidation is due. That needs a person.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`.
