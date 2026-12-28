# Deployment record: hide secrets, stay offline and handle large bundles

## Release plan

### What is released

- **Known secrets are hidden.** Every tool answer and error, original records included, has known kinds of secret replaced by a marker such as `[hidden: AWS secret key]`. The new field `hiddenSecrets` counts them by kind. `README.md`, "Hidden secrets", lists the kinds and says that other secrets are not found.
- **An offline check.** `npm test` runs the real server, calls every tool, and fails when a network connection is opened.
- **Large bundles.** Log files are read in blocks, and less is kept in memory for each record. `npm run benchmark` generates 500,000 events and measures the server. The results are in `docs/ARCHITECTURE.md`, "Large bundles".
- **The scorer** accepts a marker, or the name of a secret without a value, in a report.
- **Tests, docs, workflow guides and the investigator prompt** for all of this.

There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main`, run `npm run build` and restart the server. No setting and no evidence file has to change.

A script that reads the answers has to expect two changes. `docs/ocsf-aws-mapping.md`, "Answers that changed to hide secrets", lists them:

- An answer that held a known kind of secret now has a marker in its place, and the field `hiddenSecrets`.
- `query_state` fails with a fixed message when `account-state.json` is not valid JSON.

Answers without a known secret are the same as before. No stored answer changed.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`. See "Together with `main`" below.
2. Open the pull request from `feat/20261227-offline-safety-and-scale` to `main`.
3. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on GitHub.
4. Merge.

### Together with `main`

`main` was 20 commits ahead when this plan was written. `20261228-agent-reads-failed-sign-ins` changed `workflow/system-prompt.md` and the generated `adapters/claude-code/prompt.md`, as this branch does.

Tried on 2026-12-28 in a separate copy, with `main` at `204d104`: git merged both files without a conflict, and the build and all 1791 tests passed, with the fixes of the review. One of them checks that the generated prompt is up to date. If a later merge fails that test, run `adapters/claude-code/compose-prompt.sh` and commit the result.

## Rollback

Revert the merge commit through a pull request, then run `npm run clean` and `npm run build` in each copy and restart the server. That restores the tools, the prompt and the docs together. The change writes no data and alters no setting or evidence file, so nothing else needs undoing. The revert has not been rehearsed.

After a revert, the tools return secrets in logs as they are again. Do not use exported logs that can hold secrets with an AI host until a fix is merged.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes. That run includes the offline check, the tests for hidden secrets and the stored answers.

There is nothing else to monitor: the server runs only on the analyst's own machine.

## Checklist

| Check | State |
|---|---|
| Build and tests on macOS (Node 24) and Linux (Node 22) | see `code-review.md` for the final code |
| 500,000 events within the targets | done in testing, and again after the fixes of the review, `code-review.md` |
| Dependencies pinned | done, by `package-lock.json`; unchanged here |
| Dependency audit | see `code-review.md` |
| Code review, security included | see `code-review.md` |
| Check passes on GitHub | not seen yet; needs the pull request |
| Deferred tasks | none |

## Docs

- Updated during implementation: `README.md`, `docs/ARCHITECTURE.md`, `docs/ocsf-aws-mapping.md`, `evaluation/README.md`, the guides in `workflow/`, and the Claude Code adapter with its generated prompt.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
