# Code complete: run build and tests on every pull request

## What was built

| Task | File | Criteria |
|---|---|---|
| T1 | `.github/workflows/ci.yml` (new) | AC-1 to AC-4, AC-6 to AC-8 |
| T2 | `tools/src/__tests__/ci-workflow.test.ts` (new) | AC-1 to AC-8 |
| T3 | Deferred: a person does it after the pull request opens | AC-9 |

The workflow is the text in `design.md`, unchanged. Product code, `package.json` and the lock file did not change.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `.aidlc/config.yaml` does not set `task_agents`. No separate agent reviewed the tasks.

## What was checked

- **Action pins:** both commits match their release tags on GitHub (`actions/checkout` v7.0.1, `actions/setup-node` v7.2.0).
- **actionlint:** one message, that it does not know the label `ubuntu-26.04`. `design.md` expected exactly this one.
- **Clean Node 22.24.0 container:** `npm ci`, `npm run build` and `npm test` pass, with 8 test files and 62 tests.
- **The guard test can fail:** 19 deliberate breakages, one at a time, each failed the test for its criterion. All were undone.

| Criterion | Breakages tried |
|---|---|
| AC-1, AC-2 | path filter; extra branch; build command replaced; first command changed |
| AC-3 | Node 24; macOS; a matrix |
| AC-4 | `\|\| true`; `continue-on-error`; `if: false` |
| AC-5 | `passWithNoTests` in the script; the same in `vitest.config.ts` |
| AC-6 | write access; an extra permission; job-level `write-all` |
| AC-7 | a secret; `pull_request_target` |
| AC-8 | a version tag; a short commit |

## Not shown yet

The workflow has not run on GitHub, because this run may not push. Its first real run is on the pull request that delivers it. AC-9, proof that GitHub marks a failing test red, is still waiting for a person. The steps are in entry 3 of `unattended-stops.md`.

## Cross-check

`aidlc cross-check` reported one gap: AC-9 is cited only by the deferred task T3. This is expected, for the reason above.

## Note for testing

Copying the code into a container with macOS `tar` adds `._*` files, which Vitest picks up and fails on. Set `COPYFILE_DISABLE=1` and pass `--no-xattrs --no-mac-metadata`. A checkout on GitHub does not have this problem.
