# Deployment record: keep three tests from failing on a stray .DS_Store

## Release plan

### What is released

- **Three tests skip a file named exactly `.DS_Store`**, which the Mac file browser can leave in a folder: `workflow-safeguards.test.ts` and `generated-prompts.test.ts` in `tools/src/__tests__/`, and `evaluation/__tests__/reference-results.test.ts`. They still fail for any other unexpected file.
- **A small shared function does this**, `withoutStrayFiles` in `tools/src/__tests__/stray-files.ts`, with its own test.

Only test code changes. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`: on each computer that has pulled `main`, and in "Build and test".

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`. On 2027-01-01 `main` on GitHub had no commit that this branch lacks.
2. Open the pull request from `feat/20261229-stray-files-in-tests` to `main`.
3. Wait for "Build and test" on the pull request. It must pass.
4. Merge. No question to a person is open.

There is no spec to fold: the change has no `## Spec delta`.

## Rollback

Revert the merge commit through a pull request. The three tests then fail again on a Mac that has the file in one of the folders. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

## Post-deployment verification

"Build and test" passes on the merge commit. There is nothing else to monitor.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests, macOS, Node 24.15.0 | pass, 4029 tests, `test-results.md`; run again in review |
| Tests in a Linux container, Node 22.24.0 | pass, 4028 tests and 1 skipped, `test-results.md`; run again in review |
| Trials with real `.DS_Store` and other files | as the criteria ask, `test-results.md` |
| Dependencies | unchanged and pinned by `package-lock.json`; `npm audit` reports 0 vulnerabilities |
| Code review, security included | see `code-review.md` |
| Deferred tasks | none in `tasks.md` |

## Docs

- None needed a change. `docs/`, `README.md`, `CONTRIBUTING.md` and `AGENTS.md` do not mention stray files.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change is in tests only; it ships no package, image or service.
