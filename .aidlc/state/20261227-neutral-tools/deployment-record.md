# Deployment record: neutral tool names, filters and cross-class search

## Release plan

### What is released

- **One search covers every kind of event.** `evidence_search` returns sign-ins, API calls, user and role changes, data access, DNS lookups and network connections in one list, in time order. `evidence_aggregate` groups them. The filter `classes` limits both. The answer names what it could not cover.
- **Neutral names.** `query_state` is now `inventory_search`, and `s3_access_search` is `data_access_search`. The filters `principal`, `eventName` and `eventSource` are `actor`, `operation` and `service`, and the returned fields match them.
- **Neutral resource types.** `inventory_search` takes `user`, `credential`, `role`, `host` or `data-store`.
- **One severity scale.** Findings have the name of an OCSF level in `severity`, and the vendor's own score in `vendorScore`.
- **Unknown arguments are refused** by all nine tools, so that an old filter name is not silently ignored.
- **The prompts, tests, docs, demo tour and stored answers** for all of this. The prompt describes both event tools as they work now: they cover all classes, `classes` limits them, and the answer says what it covers.

There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main`, run `npm run build` and restart the server. Evidence files and settings stay as they are.

People who update will notice these differences. `docs/ocsf-aws-mapping.md`, "Answers that changed to neutral names", lists them, and "Types of resource in `inventory_search`" gives the type for each old kind.

- **Old names fail.** There are no aliases. A script or prompt of their own that uses an old tool, filter or resource kind gets an error.
- **A search without `classes` returns more.** It no longer covers CloudTrail alone, and an action that two logs recorded is returned twice, each with its source.
- **`minSeverity` takes a level, such as `High`**, and no longer a score, such as `8`.
- **A script that reads answers must be adapted.** In findings, `severity` is a level name and the score is in `vendorScore`. In events, `principal`, `eventName`, `eventSource`, `sourceIPAddress` and `awsRegion` are `actor`, `operation`, `service`, `sourceIP` and `region`. In the two event tools, `coverage` is a list with an entry per source, and events are ordered by moment, with those without a usable time first. Inventory records have a neutral `type` beside `kind`.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`. When this plan was written, `main` was one commit ahead, at `0630095`. It changes only `.aidlc/guidance/lessons.md` and the retrospective of another instance, and a trial merge had no conflict.
2. Open the pull request from `feat/20261227-neutral-tools` to `main`.
3. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on GitHub.
4. Merge. No question to a person is open: Rodrigo answered entry 18 in `unattended-stops.md` on 2026-12-29, and amendment 1 corrected the prompt and the two sentences of the spec from entry 19.

If a later merge fails the test that the generated prompt is up to date, run `adapters/claude-code/compose-prompt.sh` and commit the result.

## Rollback

Revert the merge commit through a pull request, then run `npm run clean` and `npm run build` in each copy and restart the server. That restores the tools, the prompt and the docs together. Scripts that already use the new names must go back to the old ones. The change writes no data and alters no evidence file, so nothing else needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes. That run includes the tests of the names, the search over all classes, the severity levels, and the comparison with the answers from before the change.

There is nothing else to monitor: the server runs only on the analyst's own machine.

## Checklist

| Check | State |
|---|---|
| Build and tests on macOS (Node 24) and Linux (Node 22) | passed in testing, `test-results.md`; see `code-review.md` for the final code |
| 500,000 events within the targets | yes, in every run. Two runs in testing came close to the 2 seconds for a search (1.63 and 1.79), probably because the laptop was busy. A run in review took 0.36 |
| Dependencies pinned | done, by `package-lock.json`; unchanged here |
| Dependency audit | see `code-review.md` |
| Code review, security included | see `code-review.md` |
| Check passes on GitHub | not seen yet; needs the pull request |
| A real session with the new names | three sessions, in testing, two of them with the corrected prompt. Whether the model chooses tools as well as before is left to the evaluation runs of Stage 4 |
| Deferred tasks | none in `tasks.md` |

## Docs

- Updated during implementation: `README.md`, `docs/ARCHITECTURE.md`, `docs/ocsf-aws-mapping.md`, `docs/product/manual.html`, `workflow/README.md`, `workflow/system-prompt.md`, `evaluation/README.md`, and the Claude Code adapter with its generated prompt.
- Changed again after amendment 1: `workflow/system-prompt.md`, the preamble and the generated prompt in implementation, and the benchmark in `docs/ARCHITECTURE.md` in review.
- Checked at the start of the first review: no guide names a tool, filter or resource kind that is gone, except where it explains the change or an earlier one. `docs/product/prd.md` also names them, as the state before Stage 2.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
