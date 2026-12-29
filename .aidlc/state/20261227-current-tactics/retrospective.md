# Retrospective: use the current ATT&CK tactics everywhere

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #37, where "Build and test" passed. That was the first run on Linux. The prompt, the report formats, the AWS entries of the catalog and the answer keys name the 15 current tactics, and a test compares them with `attack.json`.
- **Checked after the merge:** in a build of `main`, the catalog list shows `T1562.A001` under Defense Impairment and `T1070.A001` under Stealth, as `deployment-record.md` asks.

## What surprised us?

- **The first run without a network did not count, for the second item in a row.** Its block let connections through (`code-complete.md`, "Checks"), as in `20261227-mapping-packs`. This retrospective reproduced the cause: the rule `(local ip "localhost:*")` lets Node connect to any address, while `curl` to a name can still fail. The runs that count used a block without that rule, which does refuse such connections.
- **The prompt also lacked Command and Control,** which the sample answer key expects. This gap was older than the split of the tactic (`requirements.md`, "What happens today").
- **The item named two answer keys, and a third had the same old names** (`unattended-stops.md`, entry 2).
- Testing found no defect, and the review found nothing critical or major.

## What would we do differently?

- Try the network block with a connection to an address before the long run, not only with `curl` to a name.
- When a name goes away, search for each of its words too. The search for "Defense Evasion" missed "evasion" in a table (F3).
- After a finding about one test, try the same fault on the other tests. Three older ones have the fault of F2, and the review did not look there.

## What took longer than expected?

- **Review was the longest phase,** with 11m 44s of 33m 18s for two passes and two minor points. It was also about half of the cost.
- Nothing else stands out. The record gives no expected times to compare with.

## Review findings

- **By lens:** adversarial 2 minor, both resolved; security, project rules and compliance none. No compliance pack is installed. None was rejected. The other 8 entries only record what was checked.
- **By phase that could have caught it:** requirements 0, design 0, implementation 2 (F2, F3).

**F2, minor: the check of the answer keys read every file in the folder as JSON** (`code-review.md.review.md` F2)

- **Could have been caught in:** implementation. A `.DS_Store` made the test fail with an error that says nothing about tactics.
- **What stops it next time:** a test on a list of names with such a file. [test: tools/src/__tests__/current-tactics.test.ts] Three older tests are queued as `20261229-stray-files-in-tests`.
- repeats: "Copying the code into a Linux container with macOS `tar` added `._*` files, which Vitest picked up as tests and failed on." — from 20261227-automated-checks, 2026-12-27

**F3, minor: a README still called the stage "evasion" in its table of sources** (`code-review.md.review.md` F3)

- **Could have been caught in:** implementation. The same file was corrected in two other lines, and the test looks for both words together.
- **What stops it next time:** the page on changing a feature asks to read each listed file in full. The requirements and the design do not mention the page. [guidance: .aidlc/guidance/removing-a-feature.md]
- repeats: "After a feature was removed, a test that searched the guides for known wording passed while the agent's prompt still told people to use the feature in other words." — from 20261227-remove-live-aws, 2026-12-28

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 2m 55s |
| Design | 2m 58s |
| Implementation | 7m 14s |
| Testing | 2m 46s |
| Review | 11m 44s |
| Deployment | 5m 41s |
| Total | 33m 18s |

## Cost

From `aidlc cost`: $5.41 at API prices, 6.4M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 940k | $1.13 |
| Design | 1.1M | $1.40 |
| Implementation | 1.9M | $1.48 |
| Testing | 802k | $0.31 |
| Review | 1.4M | $1.02 |
| Deployment | 140k | $0.06 |

**Autopilot's log gives more:** $13.16 for its five sessions, of which $6.47 is the review. The reviewer agents may explain part of the difference, but the record does not say.

## Queued

- `20261229-network-block-for-checks`: write down a tested way to run the checks without a network.
- `20261229-stray-files-in-tests`: keep three tests from failing on a stray `.DS_Store`.

## Observed, not queued

- F3 is one more case for `20261229-read-change-guidance-early`, which is in the inbox. A person may want to add it there.
- `current-names.test.ts` holds checksums of the answer keys and good reports. It fails when a later item changes one on purpose, and its checksums can be removed then. `20261227-neutral-scorer`, now in progress, may be the first.
- `deployment-record.md` says that a report with the old names loses points. `20261227-neutral-scorer` has the decision that a replaced ID counts as its replacement, so this may change.
- No run with a model was made, so nothing shows how an agent uses the longer list of tactics.
- The text of the pull request lists only commit titles. It does not say that older reports now score lower.
- `verify.command` and `verify.baseline` are not configured, so there is no test receipt, and the run on the old files was made by hand.
- The rollback has not been rehearsed.
- `lessons.md` is over 20 KB and has more than 25 sections, so consolidation is due. That needs a person.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`.
