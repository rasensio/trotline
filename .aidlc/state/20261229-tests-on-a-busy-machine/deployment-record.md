# Deployment record: tests that fail for the code, not for the load

## Release plan

### What is released

- **`npm test` starts Vitest through `tools/run-tests.mjs`.** The script stops the whole run after 7 minutes, with every process that the run started, and the run then fails. Ctrl-C stops all of them too.
- **Every test and its setup may take 2 minutes**, set once in `vitest.config.ts`. Before, the limit was 5 seconds, or between 30 seconds and 2 minutes where a test set its own.
- **The search for secrets is judged by how its time grows** with the length of the text, no longer by a fixed 2 seconds.
- `AGENTS.md` describes the limits.

The tool server does not change. There is no new version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`: in "Build and test", and on each computer that has pulled `main`. A branch that is already open keeps the old limits until it takes in `main`.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`. A trial merge with `main` at `161bcd8` had no conflict, and all tests passed.
2. Open the pull request from `feat/20261229-tests-on-a-busy-machine` to `main`.
3. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on Linux with Node 22.
4. Merge. No question to a person is open.
5. At the close-out, run `aidlc spec fold 20261229-tests-on-a-busy-machine` and commit the result on `main`. It adds one requirement to `continuous-checks`.

## Rollback

Revert the merge commit through a pull request. `npm test` then starts Vitest directly again, with the old limits. If the spec was already folded, revert that commit too. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- "Build and test" passes on the merge commit.
- Its test step takes about as long as before (63 seconds in run 52553233436), and far less than 7 minutes.

There is nothing else to monitor. If a run says that its time limit was reached, look for a test that hangs before raising the limit in `tools/run-limit.mjs`. CI stops the whole job after 10 minutes.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests on this branch, macOS, Node 24.15.0 | pass, 2,497 tests on `6883aac`, `test-results.md` |
| Build and tests on a trial merge with `main` at `161bcd8` | pass, 2,501 tests in 69 files, with `6883aac` |
| Five full runs under load | pass, again on `6883aac`, `test-results.md` |
| Dependencies | unchanged and pinned by `package-lock.json`; `npm audit` reports 0 vulnerabilities |
| Code review, security included | see `code-review.md` |
| Build and tests on Linux with Node 22 | not run; needs the pull request |
| Deferred tasks | none in `tasks.md` |

## Docs

- Updated: `AGENTS.md`, during implementation. `README.md` and `docs/ARCHITECTURE.md` say nothing about time limits of tests, so they did not need a change.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change is in tests, the script that starts them and a guide; it ships no package, image or service.
