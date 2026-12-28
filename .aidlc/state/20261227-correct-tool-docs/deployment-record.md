# Deployment record: correct the flow-log statement in the workflow guide

## Release plan

### What is released

- `workflow/README.md` now says that `network_search` reads VPC Flow Logs from `flow-logs.jsonl` when the evidence bundle includes that file, and that an empty result is a visibility gap, not proof that nothing happened. Before, it said that flow logs are not read.
- Eight new tests in `tools/src/__tests__/guides.test.ts`. Three keep this guide and `docs/ARCHITECTURE.md` correct and in agreement; the other five test that check itself.

No tool, prompt, permission or dependency changes. There is no new version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the corrected guide when they pull `main`. They do not need to rebuild.

### Steps, in order

1. Open the pull request from `feat/20261227-correct-tool-docs` to `main`. Whatever runs this instance does this, not the review session.
2. Wait for "Build and test" on the pull request. It must pass.
3. Merge.

No step needs a person.

## Rollback

Revert the merge commit through a pull request. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes.
- On `main`, the "Evidence sources and their limits" section of `workflow/README.md` names `flow-logs.jsonl`.

There is nothing else to monitor.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests pass on macOS (Node 24) and arm64 Linux (Node 22) | done, `test-results.md` |
| Dependencies pinned | done, by `package-lock.json`; unchanged here |
| Dependency audit | done, 0 vulnerabilities |
| Code review | see `code-review.md` |
| Check passes on GitHub | not seen yet; needs the pull request |
| Deferred tasks | none |

## Docs

- Updated: `workflow/README.md`, which is the change itself. `docs/ARCHITECTURE.md` was already correct. No other page applied.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change corrects a guide and adds tests; it ships no package, image or service.
