# Retrospective: remove live AWS access

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #7. The tool server reads exported files only, and asking for live AWS stops with an explanation. "Build and test" passed on the pull request, which was its first run on x64 Linux, and on the merge commit on `main`.

## What surprised us?

- **The agent's own instructions still told analysts to reconnect to an account.** Requirements listed the generated `prompt.md` and one of its two sources, but not the other, `workflow/system-prompt.md`. The new guide test passed because it searches for listed wording, and "reconnect" was not on the list. The review found it by reading (`code-review.md.review.md` F3).
- **The upgrade warning never reached the pull request.** An existing copy keeps its live AWS access until it is rebuilt. The review closed this finding (F12) by adding a step to `deployment-record.md`: put the advice in the pull request description. The description of #7 is only a list of commit titles, and its one comment is the code review, which does not give the steps. `README.md` does not mention it either.

## What would we do differently?

- When removing a feature, list the sources of generated files along with the files, and read each guide in full. A word search finds only the wording someone thought of.
- Put advice for users where they will read it, in the change itself. A step written for whoever opens the pull request is not done until someone checks it.
- Save the command, commit and exit code when a check runs. The testing record gave results without them, so the review asked for the Linux and Docker checks again (F4).

## What took longer than expected?

Nothing took unusually long: 33 minutes from start to merge. Review was the longest phase at 13m 23s, 41% of the total. It had two passes, repeated every check, and fixed four findings before the second pass and one after it.

## Review findings

- **By lens:** security 1 minor; adversarial 1 major and 6 minor; project rules 1 minor; compliance none. Five were resolved and four accepted as risks. Three more entries only record what was checked. None was rejected.
- **By phase that could have caught it:** requirements 2 (F3, F9), design 1 (F6), implementation 1 (F7). Three were in the testing record and release plan (F4, F5, F12), one was left by a review fix (F11), and one is older than this change (F1).

**F3, major: the prompt still told the analyst to reconnect** (`code-review.md.review.md` F3)

- **Could have been caught in:** requirements, by listing `workflow/system-prompt.md`.
- **What would stop it next time:** short guidance on removing a feature. `guides.test.ts` now covers that file and the wording found, but other wording would still pass. [guidance: .aidlc/guidance/removing-a-feature.md], queued below.
- repeats: "A test that guards a configuration file by looking for known bad settings passed on every setting nobody had listed, and trying only the listed breakages did not reveal it." — from 20261227-automated-checks, 2026-12-27

**F6, minor, accepted: the package test knows only `@aws-sdk/`, while the guides promise no network calls** (`code-review.md.review.md` F6)

- **Could have been caught in:** design, which saw the gap and left it to Stage 1 (`design.md`, decision 5).
- **What would stop it next time:** a test that fails when an offline run opens a connection. The backlog item `20261227-offline-safety-and-scale` already asks for it in AC-3, so nothing new is queued. The item names no test file yet. [check: 20261227-offline-safety-and-scale AC-3]
- repeats: the same lesson as F3.

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 2m 05s |
| Design | 4m 51s |
| Implementation | 6m 14s |
| Testing | 3m 18s |
| Review | 13m 23s |
| Deployment | 2m 55s |
| Total | 32m 46s |

## Cost

From `aidlc cost`: $6.63 at API prices, 8.5M tokens, most of them cache reads. There is no data for deployment.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 977k | $1.02 |
| Design | 1.2M | $1.57 |
| Implementation | 3.5M | $2.46 |
| Testing | 815k | $0.30 |
| Review | 2.0M | $1.29 |

## Queued

- `.aidlc/roadmap/inbox/20261228-update-existing-copy.md`: tell people with an existing copy to rebuild it.
- `.aidlc/roadmap/inbox/20261228-feature-removal-guidance.md`: write the guidance from F3.

## Observed, not queued

- `bin/sec-tools-server.sh` still runs shell code held in `USER` when `HOME` is missing (F1). It is older than this change, and whoever sets `USER` can already run any command. The review decided that it needs no roadmap item.
- The guide tests read untracked files too, so a local note can fail `npm test` on one machine (F7).
- The closing line of a blocked phase still says "what to reply", although one way out is now a new session (F11).
- No investigation has run inside the `agent` Docker image since the change. The real Claude Code session ran on the host.
- The rollback has not been rehearsed.
- `transitions.log` has kept only the last transition in all five finished instances.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`. A person needs to add it, because an unattended run may not edit the index.
