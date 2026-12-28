# Retrospective: free the root agent instructions

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #4. The root `AGENTS.md` holds development instructions, a stale Claude Code prompt fails `npm test`, and the Codex and Kiro Crew adapters are removed. "Build and test" passed on the pull request and on the merge commit on `main`.

## What surprised us?

The Codex work was finished, tested and reviewed, and then deleted. The run stopped for a person to start a real Codex investigation (`unattended-stops.md` entry 8). Rodrigo answered with a decision to support Claude Code only. Amendment 1 retired nine of the thirteen acceptance criteria and added five. The root `AGENTS.md` and the stale-prompt test survived in a smaller form.

The review also found that a documented safety check could pass when it should fail. Codex gives no error for a missing profile, so the guide told people to look for the investigation tools. An older setup shows the same tools without the investigator's instructions (`code-review.md.review.md` F1).

## What would we do differently?

- Ask which agent hosts to keep supporting before designing for one of them. The roadmap item's questions were answered from the PRD, not by Rodrigo (`roadmap-item.md`, `## Challenge`), and the PRD still listed all three.
- Review again after a change of scope. The recorded review covers `b69caf2`. The removal came later in `d6dd6c8`, which changed 34 files, and was merged without a review. `deployment-record.md` says so, but nothing stopped the merge.
- When a check is meant to show that new settings are in use, look for something only those settings produce.

## What took longer than expected?

Waiting for a person. The phases up to review took 23 minutes. The pull request opened at 03:38 UTC and the answer to entry 8 came at 13:29 UTC, almost 10 hours later. The removal was committed about 4 minutes after that, and the merge followed at 14:06 UTC.

Of the working phases, review was the longest at 11m 05s, with two passes. The second pass found two problems left by the fixes for the first (F6 and F7).

## Review findings

- **By lens:** security 1 minor, adversarial 2 minor, project rules 1 minor, all resolved. Compliance: none. None rejected.
- **By phase that could have caught it:** design 1 (F1). The other three were in records: F2 in the release plan, F6 in the fix for F2, and F7 in a copy of the claim that the fix for F1 missed.

No finding was critical or major, and none repeats an earlier lesson. These counts do not cover the removal of the adapters, which was not reviewed.

During this retrospective, a search of the tracked files outside `evidence/`, `.aidlc/` and the reference results found one mention of Codex or Kiro: the dated note in PRD requirement WRK-005 that AC-16 allows. The removal changed only comments in `tools/src/tools.ts` and `bin/sec-tools-server.sh`. This was a search and a partial read, not a review.

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 1m 45s |
| Design | 3m 21s |
| Implementation | 4m 27s |
| Testing | 2m 24s |
| Review | 11m 05s |
| Deployment | 10h 29m 11s |
| Total | 10h 52m 12s |

Deployment includes the wait and the work for Amendment 1, because the amendment did not reopen the earlier phases (`unattended-stops.md` entry 11).

## Cost

From `aidlc cost`: $5.31 at API prices, 6.9M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 327k | $0.31 |
| Design | 783k | $0.81 |
| Implementation | 1.6M | $1.26 |
| Testing | 749k | $0.34 |
| Review | 1.8M | $0.97 |
| Deployment | 1.6M | $1.63 |

## Queued

Nothing. No remaining problem was worth a roadmap item.

## Observed, not queued

- `design.md`, `code-complete.md` and `code-review.md` still describe the Codex work as it was done. Amendment 1 explains this only in `requirements.md`.
- The amendment was never recorded with the CLI, because only a person may confirm it. The phase files do not show that the scope changed.
- The review comment on pull request #4 describes the version before the removal.
- Anyone who installed the Codex or Kiro Crew adapter may have settings that point at deleted files. `deployment-record.md` describes this, but `README.md` does not.
- The real start in entry 8 was run by Claude in print mode at Rodrigo's request. Nobody has recorded an interactive session or a full investigation since the change.
- `transitions.log` has kept only the last transition in all four finished instances.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`. A person needs to add it, because an unattended run may not edit the index.
