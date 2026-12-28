# Retrospective: update the two packages with known security advisories

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #6. "Build and test" passed there and on the merge commit on `main`, which completes AC-2. These were the first runs of the new versions on x64 Linux. `npm audit` on `main` reported 0 vulnerabilities during this retrospective.

## What surprised us?

The update commands moved a package that did not need to move. `@rolldown/pluginutils` went from 1.0.1 to 1.1.2, although the new `rolldown` still accepts 1.0.1. The requirements allowed only `vite`, `hono` and what their new versions require. The design listed the extra package as part of the change, so implementation's comparison with that list found nothing wrong. Review found it (`code-review.md.review.md` F3).

The first answer to F3 was to keep the new version and explain it (`unattended-stops.md` entry 8). The second review pass pointed out that an unattended run may not widen the agreed scope (F9), and the old version was put back (entry 9).

## What would we do differently?

- In the design, compare each package that moves with the version range that asks for it, and leave it alone if its old version still fits.
- When a finding says a change is out of scope, check the scope rule in `.aidlc/resources/rules/departures.md` before choosing to keep the change. That would probably have saved repeating the Node 22 run and one review pass.
- List the demo image among the design's checks. It installs from the same lock file, but was first built during review (F5).

## What took longer than expected?

Review took 12m 44s, 56% of the time from start to finish and 59% of the cost, for a change to one file. It made three passes. F4, F5 and F6 were fixed after the first, F3 and F9 after the second.

## Review findings

- **By lens:** adversarial 4 minor (3 resolved, 1 accepted risk), project rules 2 minor, both resolved. Security and compliance: none. None rejected.
- **By phase that could have caught it:** design 3 (F3, F5, F6). F4 arose in the testing record and F9 in the first answer to F3. F2, the pull request check, could not be shown before the pull request existed; it has since passed.

No finding was critical or major, and none repeats an earlier lesson.

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 1m 17s |
| Design | 2m 54s |
| Implementation | 1m 54s |
| Testing | 1m 57s |
| Review | 12m 44s |
| Deployment | 2m 01s |
| Total | 22m 47s |

## Cost

From `aidlc cost`: $2.61 at API prices, 4.1M tokens, most of them cache reads. Deployment has no cost data, so the total leaves it out.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 315k | $0.33 |
| Design | 494k | $0.42 |
| Implementation | 243k | $0.20 |
| Testing | 250k | $0.13 |
| Review | 2.7M | $1.53 |

## Queued

Nothing. No remaining problem was worth a roadmap item.

## Observed, not queued

- The guided tour and the `agent` image were not run with the new versions (`test-results.md`). The demo image was built and its tool server started.
- `vite` 8.4.6 was available and passed the design's trial. The design left it for a later update.
- `package.json` still allows the affected versions. `npm ci` installs what the lock file says, but a lock file rebuilt from nothing is held back only by which versions are newest.
- `transitions.log` has kept only the last transition in all three finished instances.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`. A person needs to add it, because an unattended run may not edit the index.
