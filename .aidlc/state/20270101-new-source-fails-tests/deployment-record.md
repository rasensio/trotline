# Deployment record: let a new source be added without failing tests about older changes

## Release plan

### What is released

- **Tests:** six test files no longer fail only because one more source is registered. They name the sources they are about, or take the list from `SCOPED_SOURCES`.
- **New test:** `tools/src/__tests__/new-source.test.ts` registers a made-up source in two temporary copies of the repository. It compares the tests that fail there with the list in the document, then does the steps and expects the tests to pass.
- **Test of the Docker build:** `tools/src/__tests__/docker-build.test.ts` fails when a compiled file imports one that the build stage of the `Dockerfile` does not copy.
- **New document:** `docs/adding-a-source.md` lists the three test files that still fail for a new source, with what to do for each.
- **Corrected text:** `README.md`, `docs/ocsf-okta-mapping.md`, `evaluation/README.md`, `AGENTS.md`, the comment in `vitest.config.ts` and one comment in `tools/src/backends/sources.ts`.
- **Knowledge entries:** two new ones record why the tests name their sources and why the list is checked in a copy. Two existing ones, `test-run-limits` and `whole-run-test-limit`, now allow a test a longer limit of its own.

The tool does not change. No stored or frozen answer changes, so no answer needs approval. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. Whoever adds a source gets the new behaviour when their branch has this change from `main`. People who only use the tool have nothing to do.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`.
2. Open the pull request from `feat/20270101-new-source-fails-tests` to `main`.
3. Wait for "Build and test" on the pull request. It must pass.
4. Merge. No question to a person is open.

### Known after the release

- **`npm test` takes longer.** The new test runs 44 test files twice more. On Linux with four processors, three runs took 68 to 113 seconds, and 41 to 64 without it. The limit is seven minutes.
- **Tests that compare processor times can be disturbed.** An earlier version of the new test probably made one fail in two of five runs. With less work at a time, 11 of 11 runs pass, see `test-results.md`. If "Build and test" fails only with "processor time in ms", look at this first.
- **The new test has a limit of its own.** Its programs run with a low priority and have four minutes together. The longest whole run so far took 113 seconds, so they needed less than half of that. If "Build and test" fails with "Stopped at the time limit", either the machine was very busy or a program hangs; the output in the message shows which program it was.
- **A new source of AWS is no longer brought up by a failing test.** The document says what to add to the AWS guidance. See entry 7 in `unattended-stops.md`.
- **A stopped test run can leave copies** in the temporary folder of the system. They hold the files that git has and new ones that it does not ignore, but no `.env` file and no new file under `evidence/`.

## Rollback

Revert the merge commit through a pull request. Tests, documents and the comment go back together. No data, setting or published artifact needs undoing. If only the new test causes trouble, delete `new-source.test.ts` and the text about it in `docs/adding-a-source.md`, `AGENTS.md`, the comment in `vitest.config.ts` and two knowledge entries (`test-run-limits` and `new-source-list-checked-in-a-copy`); the other changes work without it. Neither has been rehearsed.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes.
- In the log of that run, `new-source.test.ts` passes, and the run stays far below seven minutes.

There is nothing else to monitor.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build, type check and tests, macOS, Node.js 24 | pass, 4,652 tests, see `code-review.md` |
| Type check and tests, Linux, Node.js 22 | pass in Docker, 11 runs of the final code, `test-results.md` |
| Docker image | the build stage builds on macOS with Docker, after code-review F2. "Build and test" does not build it |
| Dependencies | unchanged and pinned by `package-lock.json`; `npm audit` reports no known vulnerabilities, `test-results.md` |
| Code review, security included | see `code-review.md` |
| Deferred tasks | none in `tasks.md` |

## Docs

- **Touched by the tasks:** `docs/adding-a-source.md` (new), `docs/ocsf-okta-mapping.md`, `README.md` and `evaluation/README.md`.
- **Touched in review:** `docs/adding-a-source.md` says what else a source of AWS needs which test files the check runs, and that new files under `evidence/` have to be added to git first. `AGENTS.md` says that a test may have a longer limit. `evaluation/README.md` now also names a change to the list of sources as a reason to run `npm run reference:update`. Before, it contradicted the new document.
- **Release blog post:** none. This project does not write them.
- **System diagram:** none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change alters tests, documents and one comment; it ships no package, image or service.
