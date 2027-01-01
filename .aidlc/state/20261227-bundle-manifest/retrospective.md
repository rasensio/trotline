# Retrospective: a manifest for bundles, and OCSF files

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #41 on 2027-01-01, with CI passed. A bundle can list its files in `bundle-manifest.json`, and OCSF 1.10.0 files load as they are.
- **Checked after the merge:** in a fresh copy of `main` at `f2d1347`, the tool server loads `fixtures/mixed-bundle`. `list_sources` gives `cloudTrail` with 2 events and `ocsf` with 10. This asked the server directly. The start through `start.sh` and Claude Code, which `deployment-record.md` asks for, was not repeated, because it uses the sign-in of this machine.

## What surprised us?

- **Adding the next source fails 30 tests.** For this retrospective, a second source was registered in a copy, in the two places that `sources.ts` names. One of the failing tests is this change's own proof that old bundles give the same answers: it leaves out only the entry named `ocsf`. `20261227-okta-source` is next and may change only its own files.
- **A scope that could not be read counted as no scope.** The record then got the scope of the manifest and could look like part of the case (`code-review.md.review.md` F1). The design had closed this for numbers only.
- **The review kept finding the same kind of fault.** A statement was corrected where the finding named it, and another copy turned up in the next pass (F7 and F17, F8 and F16, F15 and F25).

## What would we do differently?

- Ask for each fallback what happens when the value is there but cannot be read, and not only when it is missing.
- Read the specs about the changed tools in full while writing the spec delta. Four of its eight entries were added in review.
- Try the next planned change in a copy when a test is meant to stay for good.

## What took longer than expected?

- **Review took 3h 23m of the 4h 16m before deployment,** and $36.24 of $53.30. It had four passes over the whole change, and none found anything critical or major. `aidlc cost` counts 2.0 hours of it as active.
- **The merge came more than two days after the review.** The retrospective of `20261227-sigma-import` says that the whole run was paused on 2026-12-30.
- The record gives no expected times to compare with.

## Review findings

- **By lens:** security 3 minor, adversarial 7 minor, project rules 7 minor; compliance none, because no pack is installed. 13 are resolved and 4 are accepted risks. None was rejected. The other 15 entries only record what was checked.
- **By phase that could have caught it:** requirements 3 (F3, F15, F25), design 4 (F1, F2, F9, F28), implementation 9 (F4, F5, F7, F8, F13, F16, F17, F21, F22), none 1 (F23). This is the judgement of this retrospective.

There are no critical or major findings. Listed are the minor ones that repeat an earlier lesson.

**F15 and F25, minor: the spec delta left statements of the specs untrue** (`code-review.md.review.md` F15, F25)

- **Could have been caught in:** requirements, by reading the specs about the changed tools in full.
- **What would stop it next time:** the guidance names the specs, queued as `20270101-specs-in-change-guidance`. [guidance: .aidlc/guidance/removing-a-feature.md]
- repeats: "The sentence was corrected in the guide and in the record, and a knowledge entry kept the wider claim until the next review pass, because only the places named in the finding were corrected." — from 20261229-no-short-test-limits, 2026-12-29

**F7 and F17, minor: texts said of every source what holds only for OCSF files** (`code-review.md.review.md` F7, F17)

- **Could have been caught in:** implementation. The fix of F3 added the second wrong sentence, in the description of `list_sources`.
- **What stops it next time:** a test checks that sentence. Nothing checks the three documents. [test: tools/src/__tests__/ocsf-source.test.ts]
- repeats: "Several tools shared one sentence in their descriptions, and a change made it untrue for two of them." — from 20261227-neutral-tools, 2026-12-29

**F8 and F16, minor: the decision register kept rules that the change had replaced** (`code-review.md.review.md` F8, F16)

- **Could have been caught in:** implementation, and again when F1 was fixed.
- **What stops it next time:** the guidance already names the knowledge entries, and it was not followed. [guidance: .aidlc/guidance/removing-a-feature.md]
- repeats: the same lesson as F15, from 20261229-no-short-test-limits, 2026-12-29

**F28, minor, accepted: two very large account numbers can become one scope** (`code-review.md.review.md` F28)

- **Confirmed for this retrospective:** events with the account numbers 9007199254740992 and 9007199254740993 both got the scope of the first and the status `inScope`. The finding had only read this from the code.
- **Could have been caught in:** design, which decided to accept numbers as IDs.
- **What would stop it next time:** taking a number only when it is exact, with a test. This is not queued. [test: tools/src/__tests__/ocsf-events.test.ts]
- repeats: "Numbers that parsing rounds are still not reported, which was accepted." — from 20261227-compact-results, 2026-12-29

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 2m 39s |
| Design | 6m 32s |
| Implementation | 37m 38s |
| Testing | 6m 36s |
| Review | 3h 22m 47s |
| Deployment | 63h 7m, nearly all of it waiting |
| Total | 67h 24m |

## Cost

From `aidlc cost`: $53.30 at API prices, 44.1M tokens, most of them cache reads. It has no data for deployment.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 693k | $1.02 |
| Design | 1.2M | $2.11 |
| Implementation | 15.8M | $12.97 |
| Testing | 2.9M | $0.96 |
| Review | 23.4M | $36.24 |

**Autopilot's log gives more:** $62.00 for five sessions, of which $42.26 is the review. The record does not explain the difference.

## Queued

- `20270101-new-source-fails-tests`: let a new source be added without failing tests about older changes. It should come before `20261227-okta-source`.
- `20270101-specs-in-change-guidance`: name the specs in the guidance on changing a feature.

## Observed, not queued

- F13, which the review had only read from the code, is confirmed: a deeply nested CloudTrail record without a usable time makes the whole source fail with "This is a fault in the tool server", although the evidence is the cause.
- `20261229-correct-aws-event-names`, now in progress, does not disturb the stored digests: with five of its names changed in a copy, `before-bundle-manifest.test.ts` passes. Its other names were not tried.
- The digests do not show what changed when that test fails (F9). The older answers have to be made again at `013feec`.
- A manifest with about 500 files that are missing or have a stated scope makes the answer of `list_sources` too long for Claude Code (`unattended-stops.md`, entry 15).
- No export of a real product was tried, and no test shows that a model follows the new rules SG-190 to SG-195.
- The measurement with 500,000 events was not repeated after the review's fixes.
- The text of the pull request lists only commit titles. It does not say that the system prompt changed, or that the server before this change silently ignores a manifest.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 20 KB and has more than 25 sections, so consolidation is due. That needs a person.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`.
