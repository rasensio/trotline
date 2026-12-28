# Test results: run build and tests on every pull request

## Test plan

- **Guard test** (`tools/src/__tests__/ci-workflow.test.ts`): reads the workflow and fails if it is weakened (AC-1 to AC-8).
- **Failure cases:** run each command against a deliberately broken copy of the code, to see that it exits with an error (AC-4, AC-5).
- **Security:** the workflow runs untrusted code, so AC-6 to AC-8 are the negative security tests.

## Change made in this phase

The guard test had a gap. Adding `shell: "true {0}"` to the Test step makes the step pass without running any test, and all 8 guard tests still passed. The AC-4 test now rejects any `shell:` setting. With the same edit it now fails. The workflow itself did not change.

## Results

| Check | Where | Result |
|---|---|---|
| `npm run build`, `npm test` | macOS, Node 24.15.0 | pass: 8 files, 62 tests |
| `npm ci`, `npm run build`, `npm test` | `node:22-bookworm-slim`, Node 22.24.0 | pass: exit 0, 8 files, 62 tests |
| `npm test` with a filter that matches no file | Node 22 | exit 1 |
| `npm run build` with a type error | Node 22 | exit 2 |
| `npm test` with a failing test | Node 22 | exit 1 |
| `npm ci` with `package.json` out of step with the lock file | Node 22 | exit 1 |

The container ran the tracked files with the guard test change in them.

### Added in review

Review finding F2 showed edits the guard test missed. A ninth guard test now compares the whole job with the expected lines. Six edits, tried one at a time, each fail it and passed the other eight: `ref: main` on the checkout, an unpinned action written on one line, no `persist-credentials`, no `package-manager-cache`, a `working-directory`, and a top-level `env`. A new action commit or Ubuntu version still passes. The full run on macOS, Node 24.15.0, now has 8 files and 63 tests. The Node 22 container was not run again.

Review finding F7 showed that settings placed after an unindented comment were still missed. The guard test now ignores comment lines. Three such edits (an extra permission, a path filter on pushes, an unpinned action) passed all nine guard tests before the fix, and each now fails one.

## Coverage

| Criterion | Evidence | Limit |
|---|---|---|
| AC-1, AC-2 | guard test: triggers and commands | the run on GitHub is not seen |
| AC-3 | guard test; commands pass on Node 22 | the run on GitHub is not seen |
| AC-4 | guard test; failure cases above | how GitHub marks a failure is not seen |
| AC-5 | guard test runs `vitest` with no matching file | |
| AC-6, AC-7, AC-8 | guard test | |
| AC-9 | none yet | waiting for a person |

```ac-coverage
AC-9: NOT VERIFIED. Waiting for a person once the pull request is open; steps and pass condition in entry 3 of unattended-stops.md
```

The guard test reads text and does not catch every possible way to weaken a workflow. Review of any change to `ci.yml` is still needed.

## Dependency audit

`npm audit` reports two advisories. Neither is new in this change: `package.json` and `package-lock.json` are the same as on `main`.

| Package | Severity | Comes from | Advisory |
|---|---|---|---|
| `vite` 8.3.5 | critical | `vitest` | a network-exposed development server permits remote code execution (GHSA-p4f5-76q4-ffq7) |
| `hono` 4.13.21 | low | `@modelcontextprotocol/sdk` | `Host` header path confusion in the AWS Lambda adapters (GHSA-fchq-xxfc-3c5m) |

Updating them is outside this item (`requirements.md`, `## Out of scope`). `npm audit` says `npm audit fix` can fix them; it was not run.

## System diagram

Not applicable here: the template has a deployment phase.
