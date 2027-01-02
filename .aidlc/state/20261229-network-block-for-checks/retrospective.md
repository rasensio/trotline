# Retrospective: a tested way to run the checks without a network

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #44 on 2027-01-02. `AGENTS.md` has a code block for macOS that blocks the network, shows that it is blocked, and then runs the build and the tests.
- **Checked:** "Build and test" passed on the pull request and on the merge commit. On the close-out commit it was still running. For this retrospective, the block was copied out of `AGENTS.md` and run in a fresh clone of `main` at `79af73a`: `EPERM`, then 126 files and 5,010 tests pass, exit code 0. `dns.lookup("example.org")` failed under its rules and worked without them.

## What surprised us?

- **The rules that the roadmap item called tested still let names be looked up.** The item had tried connections only. Requirements tried a lookup as well and found it (`requirements.md`, "What happens today"). macOS looks names up in another program, through a local socket that the fourth rule allowed. Rodrigo chose to leave that rule out.
- **The first line of the block does not show that nothing gets out.** A small forwarder on the same computer reached `1.1.1.1` under the rules (`code-review.md.review.md` F1). The tests need local connections, so `AGENTS.md` states this limit.
- **A comment in the code block broke it when pasted.** An interactive `zsh` does not accept comments by default, and printed an error before the first result (`unattended-stops.md`, entry 9).

## What would we do differently?

- When a roadmap item says that something is blocked, try each way out separately: an address, a name, a local socket and a local proxy.
- Run a block that people copy by pasting it, and not only from a file. The review had to ask for this (F3).
- Give a check that has to follow the merge with `main` to somebody by name. Step 2 of the release plan asked for one more run of the block, and no record shows that it was done before the merge. The run above did it afterwards, and it passes.

## What took longer than expected?

- **Waiting, not work.** The pull request was open for 17 hours and 23 minutes. Autopilot's log shows two long waits:
  - 5 hours and 44 minutes from Rodrigo's answer (19:39 UTC) to the start of the amended design (01:23 UTC). Other items were merged in that time, and `main` moved 204 commits ahead of the branch.
  - About 11 hours, overnight, from green CI (01:44 UTC) to the merge (12:43 UTC). Autopilot did not merge by itself, because the merge with `main` had changed files after the review record.
- **The question cost a second round.** Design, implementation, testing and review each ran again for one rule. Together they took about 14 minutes.
- The record gives no expected times to compare with. The roadmap item said "under an hour".

## Review findings

- **By lens:** security 1 minor; adversarial 7 minor; project rules none; compliance none, because no pack is installed. Seven are resolved and one is an accepted risk (F13). None was rejected. The other 10 entries only record what was checked.
- **By phase that could have caught it:** requirements 1 (F1), design 2 (F2, F13), implementation none, none of these 5 (F3 and F15 from testing; F4, F8 and F14 from the review phase itself). This is the judgement of this retrospective.

There was no critical or major finding. Listed are those that repeat an earlier lesson.

**F8 and F15, minor: records that still described the state before a correction**

- **Could have been caught in:** no phase before testing. Testing replaced the trial that two records pointed to, and the review corrected one claim without all its copies.
- **What stops it next time:** the guidance already asks for a search for other copies. It was still missed, twice. [guidance: .aidlc/guidance/changing-or-removing-a-feature.md]
- repeats: "The sentence was corrected in the guide and in the record, and a knowledge entry kept the wider claim until the next review pass, because only the places named in the finding were corrected." — from 20261229-no-short-test-limits, 2026-12-29

## Time per phase

From the phase files, both rounds together. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 2m 42s |
| Design | 4m 20s |
| Implementation | 6m 29s |
| Testing | 10m 9s |
| Review | 23m 12s |
| Deployment, with the wait for the merge | 11h 21m 16s |
| Total | 12h 8m 8s |

From start to completion it was 17 hours and 43 minutes. The phase files leave out most of the wait before the amendment.

## Cost

From `aidlc cost`: $7.69 at API prices, 5.6M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 0.4M | $0.42 |
| Design | 0.8M | $0.91 |
| Implementation | 0.7M | $0.51 |
| Testing | 0.9M | $0.33 |
| Review | 2.7M | $5.52 |
| Deployment | no data | no data |

**Autopilot's record gives more:** $11.71 and 8.3M tokens for nine sessions. The record does not explain the difference.

## Queued

Nothing.

## Observed, not queued

- **Autopilot does not follow the steps of a release plan.** Here the extra run after the merge with `main` is not recorded. In `20261227-remove-live-aws` and `20261227-non-aws-incident` the text for the pull request was not used. The change would belong in aidlc, not in this project.
- **The installed packages of the primary checkout are out of date.** `yaml` is missing in `node_modules`, so `npm run build` failed in a clone that used a copy of them. `npm ci` corrects it.
- `requirements.md`, "Open decisions", still says that question 1 waits for an answer. Amendment 1, below it in the same file, has the answer.
- The description of the pull request lists only the commits from before the amendment.
- `AGENTS.md` says that looking up a name fails, but `localhost` is still found (F13, accepted).
- No automated test covers the block. It needs macOS, and CI runs on Linux. The block checks its rules on each use.
- No test is known to use a local socket file. One that does will fail under the block, and `AGENTS.md` says so.
- Apple marks `sandbox-exec` as deprecated, so the block could stop working.
- The autopilot watcher, not a person, kept three interpretations: entries 12, 15 and 22 in `unattended-stops.md`.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 70 KB and has more than 25 sections, so consolidation is due. That needs a person.
