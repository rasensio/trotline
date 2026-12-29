# Retrospective: no test with a shorter time limit than the common one

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #31. `npm test` now fails and names the file and line when a test or its setup has a shorter limit than the common one, and the two limits that were left are gone. "Build and test" passed on the pull request. On the merge commit it was still running when this was written.

## What surprised us?

- **Vitest takes a limit in more ways than the repository used.** A trial found four that stop a slow test or setup function, among them an option on the group around it and `vi.setConfig` (`requirements.md`, "What happens today"). The roadmap item had named only a number and a constant.
- **The check could pass without checking anything.** With no `testTimeout` in the configuration, every limit was compared with a missing value, and no file was reported (`code-review.md.review.md` F3). The design had covered the case of no test files, but not this one.
- **The review found no wrong result of the check on the test files.** Its four minor points were about the missing setting and about what the texts say.

## What would we do differently?

- For a check that compares with a setting, ask in the design what happens when the setting is missing.
- Describe a new check by what it can find, not by the rule it serves. `AGENTS.md` first said that `npm test` fails for any short limit (F2).
- When a claim is corrected, look for its copies in `.aidlc/knowledge/` too, in the same commit (F8).

## What took longer than expected?

- **Review:** 13m 36s, 42% of the whole time, for four minor points. It had three passes. The second found a copy of the claim that the first had corrected, and a reference to a file that did not exist yet.
- Nothing else stands out. The record gives no expected times to compare with.

## Review findings

- **By lens:** security none, adversarial 4 minor, project rules none, compliance none. All four are resolved and none was rejected. The other 11 entries only record what was checked.
- **By phase that could have caught it:** design 1 (F3), implementation 2 (F2, F8). F9 came from the review's own work.

There was no critical or major finding. Two minor ones repeat an earlier lesson:

**F3, minor: a missing common limit would have made every file pass** (`code-review.md.review.md` F3)

- **Could have been caught in:** design. It says what happens when no test file is found, but not when a limit is missing.
- **What stops it next time:** the check now fails when a common limit is missing or 0, and two tests show it. This protects this check only. [test: tools/src/__tests__/time-limits.test.ts]
- repeats: "A test that translated old queries into new ones left out a filter value it had no translation for, so it could have compared the wrong queries without failing." — from 20261227-neutral-tools, 2026-12-29

**F8, minor: a knowledge entry kept the claim that had just been corrected elsewhere** (`code-review.md.review.md` F8)

- **Could have been caught in:** implementation, when the entry was written, or when F2 was corrected.
- **What stops it next time:** a line about knowledge entries in the guidance on changing a feature. It does not exist yet and is queued as `20261229-knowledge-entries-in-guidance`. [guidance: .aidlc/guidance/removing-a-feature.md]
- repeats: "After a tool was added, a diagram, its text alternative and a knowledge entry still gave the old number of tools." — from 20261227-evidence-honesty, 2026-12-28

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 1m 35s |
| Design | 4m 15s |
| Implementation | 3m 50s |
| Testing | 5m 33s |
| Review | 13m 36s |
| Deployment | 3m 32s |
| Total | 32m 21s |

## Cost

From `aidlc cost`: $3.45 at API prices, 4.1M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 431k | $0.32 |
| Design | 815k | $0.84 |
| Implementation | 745k | $0.82 |
| Testing | 636k | $0.31 |
| Review | 1.5M | $1.16 |
| Deployment | no data | no data |

## Queued

- `20261229-knowledge-entries-in-guidance`: name the knowledge entries in the guidance on removing or changing a feature.

## Observed, not queued

- **The check does not see every short limit.** It reports nothing for a value it cannot read, such as an imported constant or a conditional, or for a limit in a helper that is not a test file. `code-complete.md` has the list. No test file does this today.
- **A branch that was open before the merge can start to fail** when it takes in `main`, if one of its tests has a short limit. That is intended, and `deployment-record.md` says so.
- **The lesson from `20261227-host-adapters` names a file that does not exist.** It expected the test in `test-limits.test.ts`. It is in `tools/src/__tests__/time-limits.test.ts`.
- **Linux was tested by hand before the review fixes only.** After them, "Build and test" on the pull request passed.
- The time of the check on an idle machine was not measured. It took about 1 second under load, and the limit is 5.
- The description of pull request #31 is a list of commit titles.
- The autopilot watcher, not a person, kept two interpretations: entries 2 and 3 in `unattended-stops.md`.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 20 KB and has more than 25 sections, so consolidation is due. That needs a person.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`.
