# Retrospective: say how to check which tools Claude Code approves

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #33. The adapter guide has the steps of the check, and a comment at `CLAUDE_CODE_VERSION` in the `Dockerfile` points to them. The steps were followed once with Claude Code 2.1.358, and both starts gave the expected result. "Build and test" passed on the pull request. On the merge commit it was still running when this was written.

## What surprised us?

- **A trial with a stand-in started the real Claude Code, twice.** The stand-in was first on the `PATH`, but zsh reads its own startup file and put the real program before it (`unattended-stops.md`, entry 8). Only made-up sample data was sent.
- **Saying how to read the results was harder than the commands.** No command changed after implementation. The list of other results was corrected twice in review, and one combination still fits two points (`code-review.md.review.md` F2, F13, F19).
- **The run that the item asked for is in a hard-stop class.** The session made it with the sign-in of this machine and first recorded no permission for it (F7).

## What would we do differently?

- When a criterion needs a signed-in program, name in the requirements who allowed that, and when.
- For a guide that explains results, write down every combination of the output lines before writing the explanations. The design had named the case of two calls, and the guide did not carry it over.
- Before a trial with a stand-in, print which program the shell will start, and use a shell that reads no startup file.

## What took longer than expected?

- **Review:** 16m 2s, almost half of the 33 minutes before deployment, for one major and eight minor points. It had three passes. The second found a conflict that the first correction had caused.
- **Deployment:** 25m 23s by the phase file. The pull request's check had passed about 20 minutes before the merge, and the record does not say why the merge came later.
- The record gives no expected times to compare with.

## Review findings

- **By lens:** security none; adversarial 6 minor (5 resolved, 1 accepted); project rules 1 major (resolved) and 2 minor (1 resolved, 1 accepted); compliance none, because no pack is installed. None was rejected. The other 12 entries only record what was checked.
- **By phase that could have caught it:** requirements 2 (F7, F8), design 1 (F4), implementation 2 (F2, F3). The other four (F5, F13, F15, F19) came from the review's own work.

**F7, major: a step in a hard-stop class was recorded as an interpretation** (`code-review.md.review.md` F7)

- **Could have been caught in:** requirements. AC-7 asks for a run with a signed-in Claude Code, and nothing there says who allowed it.
- **What was done:** entry 10 of `unattended-stops.md` and `test-results.md` now name the maintainer's permission of 2026-12-28. The permission itself is only in the maintainer's own notes. The entry was kept by the autopilot watcher, not by a person.
- **What stops it next time:** nothing yet. [observation]

**F3, minor: the test did not guard the lines on which the result depends** (`code-review.md.review.md` F3)

- **Could have been caught in:** implementation. The test looked for the first line of the `check` command and not for its content, so both starts could have used the same script without a failure. It also left out that a build is needed, and did not compare the number of tools with the list.
- **What stops it next time:** the test now covers these, for this guide only. [test: tools/src/__tests__/approval-check-docs.test.ts]
- repeats: "Tests that pinned the main statements of a guide left two required ones unprotected, and the deliberate breakages tried were only of statements the tests covered." — from 20261228-update-existing-copy, 2026-12-28

**F13, minor: a correction made the clearest sign of a broken list look like no result** (`code-review.md.review.md` F13)

- **Could have been caught in:** the review itself, when F2 was corrected.
- **What stops it next time:** the test holds the corrected words, for this guide only. [test: tools/src/__tests__/approval-check-docs.test.ts]
- repeats: "A text check was narrowed because it rejected a harmless phrase, and it then missed two wrong phrases it had caught before." — from 20261227-correct-tool-docs, 2026-12-28

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 2m 38s |
| Design | 3m 56s |
| Implementation | 5m 12s |
| Testing | 5m 25s |
| Review | 16m 2s |
| Deployment | 25m 23s |
| Total | 58m 35s |

## Cost

From `aidlc cost`: $3.10 at API prices, 4.6M tokens, most of them cache reads. The two starts by mistake and the two of the check were not measured; the guide gives about $0.07 for two.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 396k | $0.35 |
| Design | 541k | $0.55 |
| Implementation | 429k | $0.49 |
| Testing | 998k | $0.35 |
| Review | 2.2M | $1.35 |
| Deployment | no data | no data |

## Queued

Nothing.

## Observed, not queued

- **The permission to use the sign-in of this machine is not in the repository.** `20261227-host-adapters` relied on it too. Whether to write it down, and what it covers, is the maintainer's decision, so no item was queued for an unattended run.
- **One result still fits two points of the guide** (F19, accepted): with the copy, a call that failed and then one that ran. Both points refuse the new version. The sentence "Take the first point that fits" would settle it.
- **AC-8 has no test** (F8, accepted). A test that fixes the version would fail at the next version change.
- **Nothing forces the check.** The comment stands at the line that has to be edited, and the next version change will show whether it is followed.
- **The commands were not run on Linux** with the real Claude Code.
- A later version of Claude Code may name its output fields differently. The guide then says that the check showed nothing.
- The deployment record pointed to a section of `code-review.md` before that file existed (F5), and two records described the review as finished before its second pass (F15). Both were corrected.
- The knowledge entry `approval-check-in-guide.yaml` names no source document (F9).
- The autopilot watcher, not a person, kept four interpretations: entries 2, 8, 10 and 13 in `unattended-stops.md`.
- The description of pull request #33 is a list of commit titles.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 20 KB and has more than 25 sections, so consolidation is due. That needs a person.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`.
