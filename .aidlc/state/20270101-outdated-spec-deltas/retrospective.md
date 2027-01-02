# Retrospective: fail the tests when a spec delta is out of date

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #53 on 2027-01-01 (local time). `npm test` now fails when an unfinished change plans to modify or remove a requirement whose text has changed since.
- **Checked:** "Build and test" passed on the pull request, which was the first run on Linux. For this retrospective, `spec-deltas.test.ts` was run on `main` at `3bb1004`, after this instance was closed: 48 of 48 tests pass. CI on the merge commit and on the close-out commit was still running, so its result is not known here.
- **Open branches:** the same test file passes on the three branches in progress, each merged with `main` in a copy. This says little, because their deltas only add requirements, so there is no base to compare.

## What surprised us?

- **Every finished change looks out of date.** Closing a change rewrites the requirement, so its base never matches afterwards. All entries with a base in 19 finished instances differ from the specs (`requirements.md`, "What happens today"). The roadmap item left out complete instances. The requirements also left out those whose delta is already archived (`unattended-stops.md`, entry 2).
- **The roadmap item's way to calculate a revision was right, but not complete.** It had been tried on one requirement. `aidlc` also ignores some spaces and blank lines, and letter case in names (`requirements.md`).
- **A file with Windows line ends is read as empty,** by `aidlc` and by the new reader. An outdated entry in such a file is not reported. Testing knew that both gave the same result, but not what the result was; the review asked (`code-review.md.review.md` F2).

## What would we do differently?

- When a comparison with another program is made by a temporary test, write down what both do with each special form, not only that they agree. Keep a small test of each form.
- Keep trying a new check on earlier commits before it is designed. Here 161 commits showed one real case and no false alarm, and this settled most of the requirements.

## What took longer than expected?

- **Deployment took 25 of the 61 minutes.** CI passed on the updated branch at 19:58 and the merge came at 20:15, local time. The record read here does not say what the 17 minutes between them were.
- **Review took 16 minutes** and two thirds of the cost, for two minor findings. `aidlc cost` counts 9 of the 16 minutes as active.
- The record gives no expected times to compare with. The roadmap item said "hours".

## Review findings

- **By lens:** security none; adversarial 2 minor; project rules none; compliance none, because no pack is installed. Both are resolved. None was rejected. The other 8 entries only record what was checked.
- **By phase that could have caught it:** requirements none, design 1 (F2), implementation 1 (F3). This is the judgement of this retrospective.

There was no critical or major finding. Listed is the minor one that repeats an earlier lesson.

**F2, minor: the reader finds nothing in a file with Windows line ends, and the record did not say so** (`code-review.md.review.md` F2)

- **Could have been caught in:** design, whose table of rules does not mention line ends. The unclear statement in the record came from testing.
- **What stops it next time:** a test states what the reader does with such files. It does not show whether `aidlc` still does the same. [test: tools/src/__tests__/spec-deltas.test.ts]
- repeats: "The requirements gave the result for each file, but not where the files are or what was searched for, so the reviewer could not confirm it." — from 20261229-name-for-change-guidance, 2027-01-01

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 2m 31s |
| Design | 5m 26s |
| Implementation | 6m 37s |
| Testing | 5m 4s |
| Review | 15m 42s |
| Deployment | 25m 32s |
| Total | 60m 52s |

## Cost

From `aidlc cost`: $7.95 at API prices, 5.5M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 0.6M | $0.59 |
| Design | 1.0M | $1.06 |
| Implementation | 0.8M | $0.75 |
| Testing | 0.8M | $0.36 |
| Review | 2.3M | $5.19 |
| Deployment | no data | no data |

**Autopilot's record gives more:** $10.39 and 7.2M tokens for five sessions, of which $5.87 is the review. The record does not explain the difference.

## Queued

Nothing.

## Observed, not queued

- **Two tests fail in a copy without a git repository,** in `catalog-data.test.ts` and `catalog-update.test.ts`. Their messages compare lists of files and do not name the cause. This cost testing one run here, and it is already a lesson from `20261229-stray-files-in-tests`. No guide says it. If it happens a third time, a clear message in the two tests would be the smallest fix.
- A pull request is not tested again when `main` changes after its last run, so an outdated delta can still reach `main`. It then fails the tests of other branches until somebody corrects it. The roadmap item accepts this.
- Running the dry run of `aidlc spec fold` after each merge of `main` would find more, but it belongs in autopilot, which is not part of this repository.
- The comparison on 13,513 inputs was made by a test that was not kept, so it cannot be repeated from the record.
- No archived delta removes a requirement, so that operation is tested only with made-up examples.
- In a checkout that Git converts to Windows line ends, the archive tests would fail (F8). The requirements name only macOS and Linux.
- `node_modules` in the primary checkout does not have the package `yaml`, which `package.json` asks for. The build and several test files fail with it until `npm install` is run. CI and the new branches are not affected.
- The autopilot watcher, not a person, kept three interpretations: entries 2, 3 and 9 in `unattended-stops.md`.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 65 KB and has more than 25 sections, so consolidation is due. That needs a person.
