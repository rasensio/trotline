# Deployment record: today's answers for incomplete AWS records

## Release plan

### What is released

- A folder of made-up evidence that only tests read, `tools/src/__tests__/fixtures/incomplete-bundle/` (five files).
- One test file, `tools/src/__tests__/incomplete-records.test.ts`, which states what the tools answer today for incomplete and unusual AWS records.

The tools, the sample evidence, the stored reference results, the documents and the lock file do not change. There is no new version, package or image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. Once merged, the existing "Build and test" check runs these tests on every pull request and every push to `main`.

### Steps, in order

1. Open the pull request from `feat/20261228-incomplete-record-answers` to `main`. Whatever runs this instance does this, not the review session.
2. Wait for "Build and test" on that pull request. It must pass.
3. Merge before `20261227-aws-normalizers` changes `tools/src/`. The tests must describe the behaviour from before that work.

## Rollback

Revert the merge commit through a pull request. That removes the fixture and the test file together. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

If the AWS normalizers already rely on these tests, reverting removes their protection against unnoticed changes.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes.

There is nothing else to monitor.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and all 533 tests pass on macOS, Node 24.15.0 | done, run again after the review's fixes |
| Build and tests pass on Linux, Node 22 | done in a container after the review's fixes, `test-results.md` |
| Check passes on GitHub | not seen yet; needs the pull request |
| Dependencies pinned | done, by `package-lock.json`, unchanged |
| Dependency audit | done, `npm audit` reports no advisories |
| Deferred tasks | none |

## Docs

- Topic page: none applied. No tool behaves differently, and `requirements.md` leaves `docs/ocsf-aws-mapping.md` out of scope.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change adds test evidence and tests only; it ships no package, image or service.
