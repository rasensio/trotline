# Requirements: update the two packages with known security advisories

Source: `roadmap-item.md`.

An **advisory** is a public notice that some versions of a package have a security problem. `npm audit` compares the versions in `package-lock.json` with the published advisories.

## What happens today

Checked on 2026-12-28 in this branch, which matches `main` at `a2c239e`:

- **`npm audit` reports exactly two advisories**, one critical and one low:

| Package | Installed | Severity | Advisory | First fixed version |
|---|---|---|---|---|
| `vite` | 8.3.5 (`package-lock.json:2694`) | critical | GHSA-p4f5-76q4-ffq7 | 8.3.7 (for 8.3.x) |
| `hono` | 4.13.21 (`package-lock.json:1640`) | low | GHSA-fchq-xxfc-3c5m | 4.13.26 (for 4.x) |

- **`vite` arrives through `vitest`**, the test runner, which accepts any 8.x version (`package-lock.json:2796`).
- **`hono` arrives through `@modelcontextprotocol/sdk`** (`package-lock.json:486`). An override in `package.json:42` already sets it to `^4.13.16`, which allows the fixed version.
- **The existing ranges allow both fixes.** `npm audit fix --package-lock-only`, tried on a copy outside the repository, left `package.json` unchanged and `npm audit` then reported nothing. The build and tests were not run on that copy.
- **The pull request check runs `npm ci`, `npm run build` and `npm test` on Node 22** (`.github/workflows/ci.yml`). Its latest run on `main` passed.

### Does this project use the affected parts?

The roadmap item says this was not checked. From reading this repository's code and the advisories, no use was found:

- **`vite`:** the advisory affects only projects that expose the development server to the network, with `--host` or `server.host`. The test script is `vitest run` (`package.json:18`) and `vitest.config.ts` sets no server option.
- **`hono`:** the advisory affects the AWS Lambda adapters. No file here imports `hono`, and the tool server communicates over standard input and output (`tools/src/index.ts:18`), not HTTP.

This lowers the urgency, not the need: the audit still shows a critical advisory to anyone who installs the project.

## User stories

- As a maintainer, I want the two packages at fixed versions, so that a security audit shows no known problem I have to explain.
- As someone who installs the project, I want `npm ci` to install versions without these advisories, so that I do not bring a known problem onto my machine.

## Acceptance criteria

- AC-1: `package-lock.json` resolves every copy of `vite` and `hono` to a version that neither advisory affects, and `npm audit` reports neither GHSA-p4f5-76q4-ffq7 nor GHSA-fchq-xxfc-3c5m.
- AC-2: `npm ci`, `npm run build` and `npm test` pass on Node 22, and the pull request check is green.
- AC-3: `package.json` changes only where an existing version range or override would block a fixed version.

These are the roadmap item's three criteria under the same numbers. AC-1 adds "every copy", because a lock file can hold a package more than once.

## Non-functional requirements

- **Security:** AC-1. The lock file keeps a registry address and an integrity hash for each updated package, so `npm ci` still verifies what it downloads.
- **Compatibility:** AC-2. The new versions must support Node 22, the oldest line `package.json:13` allows.
- **Performance and accessibility:** not relevant; no product code changes.

## Out of scope

- Automatic dependency updates.
- Adding an audit to the pull request check.
- Updating packages other than `vite`, `hono` and those that their new versions require.
- Advisories published after this work. If `npm audit` shows a new one, it is reported, not fixed here.

## Notes for design and testing

- **Which fixed version of `vite`:** `npm audit fix` picks the newest, 8.4.6, which also moves its bundler `rolldown` from 1.2.15 to 1.6.0. Version 8.3.7 is the smallest step. Either meets the criteria, so design chooses.
- **`hono`:** 4.13.26 is the smallest step, and `npm audit fix` picked 4.13.28.
- **Node 22:** this machine's `nvm` folder has Node 24 and 26, but not 22. Testing needs another way to run Node 22, or the pull request check.
- **The pull request check** exists only once the pull request is open. Until then, the evidence for that part of AC-2 must say it is waiting, not claim a result.

No `## Spec delta` section: the change alters no lasting behaviour of the system.

Nothing open
