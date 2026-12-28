# Deployment record: find failed sign-ins with the errors-only filter

## Release plan

### What is released

`errorsOnly: true` in `evidence_search` and `evidence_aggregate` now returns every CloudTrail event that failed. Before, it returned only events with an error code, and so missed failed console sign-ins, which often have none. In the `demo-incident` bundle it returns 21 events instead of 5.

- **The filter** reads the status of the converted event (`status_id`) instead of the error code.
- **The tool description** says that failed sign-ins are included, and that a missing `errorCode` does not mean success.
- **Tests and docs** state the new behaviour.

No event that was returned before is lost, except where `limit` cuts the list: the added sign-ins count towards it. No parameter or returned field changes. There is no new dependency, version number, package or published image, so nothing is deployed.

### Stored reference results that changed

One file, rewritten with `npm run reference:update`:

- `evaluation/reference-results/demo-incident/evidence_aggregate/errors-only.json` gains `ConsoleLogin` with a count of 16. All 16 are failed sign-ins. Rodrigo approved the change of answers on 2026-12-28 (`roadmap-item.md`, "Decisions").

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main`, run `npm run build` and restart the server. No setting and no evidence file has to change.

### Steps, in order

1. Open the pull request from `feat/20261228-failed-sign-ins-in-errors-only` to `main`. Whatever runs this instance does this, not the review session.
2. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on GitHub.
3. Merge.

No step needs a person.

## Rollback

Revert the merge commit through a pull request, then run `npm run clean` and `npm run build` in each copy and restart the server. The revert also restores the stored reference result. The change writes no data and alters no setting or evidence file, so nothing else needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes. That run includes the stored reference answers and the test that finds the 16 failed sign-ins through both tools.

There is nothing else to monitor: the server runs only on the analyst's own machine.

## Checklist

| Check | State |
|---|---|
| Build and tests | see `code-review.md` for the final code |
| Dependencies pinned | done, by `package-lock.json`; unchanged here |
| Dependency audit | see `code-review.md` |
| Code review | see `code-review.md` |
| Check passes on GitHub | not seen yet; needs the pull request |
| Deferred tasks | none |

## Known and left as it is

`workflow/system-prompt.md`, `workflow/schemas/timeline.md` and `adapters/claude-code/prompt.md` still tell the agent to read success or failure from `errorCode`, which a failed sign-in can lack. The roadmap item does not cover them (`unattended-stops.md`, entry 2).

## Docs

- Updated: `docs/ocsf-aws-mapping.md`, during implementation. No other page describes this filter.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
