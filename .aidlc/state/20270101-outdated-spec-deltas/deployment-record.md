# Deployment record: fail the tests when a spec delta is out of date

## Release plan

### What is released

- **Test:** `tools/src/__tests__/spec-deltas.test.ts`, with its reader `spec-deltas.ts`. `npm test` now fails when an unfinished change plans to modify or remove a requirement of a spec whose text has changed since. It names the change, the spec, the requirement and both revisions.
- **Example:** five files of `fbb720f`, stored unchanged in `tools/src/__tests__/fixtures/outdated-spec-delta/`.
- **Knowledge entry:** one design decision, `.aidlc/knowledge/decisions/spec-delta-rules-written-again.yaml`.

The tool does not change. No stored or frozen answer changes, so no answer needs approval. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. Maintainers and agents get the new test when their branch has this change from `main`. People who only use the tool have nothing to do.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`.
2. Open the pull request from `feat/20270101-outdated-spec-deltas` to `main`.
3. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on Linux.
4. Merge. No question to a person is open.

### Known after the release

- **An outdated delta that reaches `main` fails the tests of other branches too,** until somebody corrects it. The message names the change to correct.
- **Not every case is found before a merge.** A pull request is not tested again when `main` changes after its last run.
- **`aidlc` could calculate revisions in a new way.** The test would then report entries that are right. The message says how to tell this apart, and the comparison with `.aidlc/specs/archive/` in the same test file fails too once a delta is archived with the new calculation.

## Rollback

Revert the merge commit through a pull request. The test, its example and the knowledge entry go back together. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes.
- In the log of that run, `spec-deltas.test.ts` passes.

There is nothing else to monitor.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests, macOS, Node.js 24.15 | pass, 4,877 tests, `test-results.md` |
| Linux, Node.js 22 | not run; "Build and test" on the pull request runs it |
| Dependencies | unchanged and pinned by `package-lock.json`; `npm audit` reports 0 vulnerabilities, `test-results.md` |
| Code review, security included | see `code-review.md` |
| Deferred tasks | none in `tasks.md` |

## Docs

- `docs/`, `README.md` and `AGENTS.md`: none applied. None of them describes spec deltas or how a change is closed, and the message of the test says what to do.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change adds a test, its example files and one knowledge entry; it ships no package, image or service.
