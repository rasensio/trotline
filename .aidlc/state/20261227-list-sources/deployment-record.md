# Deployment record: list the available evidence and its gaps

## Release plan

### What is released

- **A tenth read-only tool, `list_sources`.** One call lists all six sources: the logs, the findings and the resource snapshot. It takes no argument.
- **Four states for a source:** available, empty, absent and failed. A failed source has a reason and does not hide the others.
- **What each source covers and lacks:** its scopes, time range, number of events, records that could not be used, and the fields that events lack, with counts. For the snapshot it names the resource types that are missing.
- **"Not known" instead of zero** when a source cannot say how much it holds, as a later live source may not.
- **The prompts, guides, tests, benchmark and stored answers** for the new tool.

There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main`, run `npm run build` and restart the server. Evidence files and settings stay as they are.

People who update will notice these differences:

- **There is one more tool.** The nine others keep their names, filters, descriptions and answers.
- **The prompt names the tool but does not tell the agent to call it.** Requiring it in Phase 1 is the item `20261227-neutral-workflow`.
- **Loading takes slightly longer,** because missing fields are counted then: about 0.7 seconds of processor time for 500,000 events.
- **The other tools still answer for an absent source as if it were empty.** Only `list_sources` tells the two apart.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`. At the last check in review, `main` was four commits ahead, at `120addb`. They change only files under `.aidlc/`, and a trial merge had no conflict.
2. Open the pull request from `feat/20261227-list-sources` to `main`.
3. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on GitHub.
4. Merge. No question to a person is open. Rodrigo answered entry 17 in `unattended-stops.md` on 2026-12-29: there is no amendment before the merge.
5. At the close-out, fold the spec delta. It adds one requirement. Three sentences of the spec stay outdated until the backlog item `20261229-spec-text-for-list-sources` corrects them.

If "Build and test" fails only because tests ran out of time, run it again before looking for a fault. Existing tests did so on a busy laptop, see `test-results.md`. If a later merge fails the test that the generated prompt is up to date, run `adapters/claude-code/compose-prompt.sh` and commit the result.

## Rollback

Revert the merge commit through a pull request, then run `npm run clean` and `npm run build` in each copy and restart the server. That removes the tool, and restores the prompt and the docs with it. The change writes no data and alters no evidence file, so nothing else needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes. That run includes the tests of the four states, the counts for both bundles, and the comparison of the other tools with their stored answers.

There is nothing else to monitor: the server runs only on the analyst's own machine.

## Checklist

| Check | State |
|---|---|
| Build and tests on macOS (Node 24) and Linux (Node 22) | passed in testing, `test-results.md`; see `code-review.md` for the final code |
| 500,000 events within the targets | yes, in three of five runs: two of three in implementation (`docs/ARCHITECTURE.md`) and the second of two in testing (`test-results.md`). One run missed the target for searches on a busy laptop, and the figures of another were not kept. See `code-review.md` for the run in review |
| Dependencies pinned | done, by `package-lock.json`; unchanged here |
| Dependency audit | 0 vulnerabilities |
| Code review, security included | see `code-review.md` |
| Check passes on GitHub | not seen yet; needs the pull request |
| A real session with the new tool | not done. How a model reads the list is left to the evaluation runs of Stage 4 |
| Questions to a person | none open. Entry 17 in `unattended-stops.md` was answered on 2026-12-29 |
| Deferred tasks | none in `tasks.md` |

## Docs

- Updated during implementation: `README.md`, `docs/ARCHITECTURE.md`, `docs/ocsf-aws-mapping.md`, `docs/product/manual.html`, `docs/product/architecture.html`, `workflow/README.md`, `workflow/system-prompt.md`, and the Claude Code adapter with its generated prompt.
- Changed again in review: `README.md`, `workflow/README.md`, `workflow/system-prompt.md`, the generated prompt, `docs/ARCHITECTURE.md` and `docs/ocsf-aws-mapping.md` say that `list_sources` has no `coverage` and where its counts are. The guides also name the three other tools without it.
- Checked in review: no guide still counts nine tools.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
