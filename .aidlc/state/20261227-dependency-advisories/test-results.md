# Test results: update the two packages with known security advisories

Tested on 2026-12-28, on the files of commit `96b4435`. Its only change from `main` outside `.aidlc/` is `package-lock.json`.

**Result:** AC-1 and AC-3 pass. AC-2 passes on this machine; its pull request check is still waiting.

## Test plan

The change updates installed packages and adds no code, so no test file was added. The existing tests show whether the new versions break anything. The lock file and the audit are checked by command.

| Criterion | How it was checked |
|---|---|
| AC-1 | Every `vite` and `hono` entry in the lock file, the changed entries' registry address and integrity hash, and `npm audit` |
| AC-2 | `npm ci`, `npm run build` and `npm test` in a new `node:22-bookworm-slim` container (Node 22.24.0, npm 10.9.9), on the committed files |
| AC-3 | `git diff main -- package.json` |

## Results

| Check | Result |
|---|---|
| `vite` and `hono` copies | one each: `vite` 8.3.8 (fixed since 8.3.7), `hono` 4.13.28 (fixed since 4.13.26) |
| Changed lock file entries | 19 updated, 6 new, none removed. Besides version, address and hash: six Linux `rolldown` entries gained a `libc` field, and the dependency lists of `vite` and `rolldown` changed with their versions |
| Source of changed entries | all from `https://registry.npmjs.org/` with a SHA-512 integrity hash |
| `npm ci` | exit 0, 173 packages |
| `npm run build` | exit 0 |
| `npm test` | exit 0: 9 files, 158 tests passed, 0 failed |
| `npm audit` | exit 0: 0 vulnerabilities |
| `git diff main -- package.json` | prints nothing |

**The audit check can fail:** the same `npm audit` on the lock file from `main` exits 1 and reports both GHSA-p4f5-76q4-ffq7 (`vite`, critical) and GHSA-fchq-xxfc-3c5m (`hono`, low).

## Repeated after the review fix

Review put `@rolldown/pluginutils` back to 1.0.1 in commit `6f93f7a`. On the files of that commit, in a new Node 22.24.0 container, `npm ci`, `npm run build`, `npm test` (9 files, 158 tests) and `npm audit` (0 vulnerabilities) each exit with 0. The lock file rows above describe that commit.

## Demo image

Added during review, on the files of commit `6f93f7a`. The `demo` stage of the `Dockerfile` was built under a temporary name on Node 24.24.0 (arm64) and removed afterwards.

| Check | Result |
|---|---|
| `docker build --target demo` | exit 0 |
| Tool server in the image, without a network | starts, answers `initialize` and lists 8 tools |
| Packages in the image | `hono` 4.13.28; no `vite` |

The guided tour and the `agent` image were not run.

## Dependency audit

No advisory is reported for the new lock file, so the update introduced none that `npm audit` knows of.

## Security tests

The change touches no user input, sign-in, file path, subprocess or query code, so no negative security test applies.

## Coverage

```ac-coverage
AC-1: lock file entries and npm audit, see Results
AC-2: npm ci, build and test exit 0 on Node 22, see Results; pull request check waiting
AC-3: git diff main -- package.json prints nothing, see Results
```

## Not shown

- **The pull request check**, part of AC-2, runs only once the pull request is open. No result is claimed.
- **x64 Linux**, which that check uses, was not run here. The container ran this machine's own architecture. The lock file has the x64 Linux build of `rolldown` at 1.2.19.

No system diagram changed: this instance drew none.
