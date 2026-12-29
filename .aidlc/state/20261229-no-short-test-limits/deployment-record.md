# Deployment record: no test with a shorter time limit than the common one

## Release plan

### What is released

- **`npm test` fails when a test, a group of tests or a setup function has a shorter time limit than the common one** in `vitest.config.ts`, and names the file and line. It reads limits given as a number or as a constant from the same file.
- **The two short limits that were left are removed**, in `start-server.test.ts` (30 seconds) and `workflow-safeguards.test.ts` (60 seconds). So is a constant that repeated the common limit.
- `AGENTS.md` says not to give a test or its setup a shorter limit.

The tool server does not change. There is no new version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`: in "Build and test", and on each computer that has pulled `main`. A branch that is already open gets the check when it takes in `main`. If that branch has a short limit in a test, `npm test` then fails until the limit is removed.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`. If that brings in new tests, run `npm test` again: one of them can have a short limit.
2. Open the pull request from `feat/20261229-no-short-test-limits` to `main`.
3. Wait for "Build and test" on the pull request. It must pass.
4. Merge. No question to a person is open.
5. At the close-out, run `aidlc spec fold 20261229-no-short-test-limits` and commit the result on `main`. It changes one requirement in `continuous-checks`.

## Rollback

Revert the merge commit through a pull request. The check is then gone and the two short limits are back. If the spec was already folded, revert that commit too. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- "Build and test" passes on the merge commit.
- Its test step takes at most a few seconds longer than before.

There is nothing else to monitor. If the check reports a limit that a test needs, see `tools/src/__tests__/time-limits.ts`, which says what counts as a limit.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests, macOS, Node 24.15 | pass, 2,747 tests, `code-review.md` |
| Build and tests, Linux, Node 22.24 | pass in the testing phase, before the fixes of the review, `test-results.md` |
| Dependencies | unchanged and pinned by `package-lock.json`; `npm audit` reports no advisories |
| Code review, security included | see `code-review.md` |
| "Build and test" on GitHub | not run; needs the pull request |
| Deferred tasks | none in `tasks.md` |

## Docs

- Updated: `AGENTS.md`, during implementation. No page in `docs/` describes the time limits of tests, so none needed a change.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change is in tests and a guide; it ships no package, image or service.
