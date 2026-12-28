# Design: run build and tests on every pull request

Source: `requirements.md`. Decisions already made by the item's author are cited from `roadmap-item.md`, `## Decisions`.

## Summary

Add one GitHub Actions workflow, `.github/workflows/ci.yml`, with one job that runs `npm ci`, `npm run build` and `npm test`. Add one test file that reads the workflow and fails if someone later weakens it. Product code, `package.json` and the lock file do not change.

## Existing code this builds on

| What exists | How it is used |
|---|---|
| `package.json:16`, `build` = `tsc` | Called unchanged. |
| `package.json:18`, `test` = `vitest run` | Called unchanged. It already exits 1 on a failing test and on no test files. |
| `package-lock.json` | `npm ci` installs exactly these versions. |
| `vitest.config.ts:7`, `tools/src/**/*.test.ts` | Already picks up the new test file. |
| `tools/src/__tests__/local-bundle.test.ts:3-7` | The pattern for finding a file relative to the test. |

No existing seam for the workflow itself: the repository has no `.github/` folder.

## Components

### 1. The workflow: `.github/workflows/ci.yml` (new)

AC-1 to AC-8.

```yaml
name: CI

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  build-and-test:
    name: Build and test
    runs-on: ubuntu-26.04
    timeout-minutes: 10
    steps:
      - name: Check out the code
        uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - name: Set up Node.js
        uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with:
          node-version: "22" # the oldest version package.json allows
          package-manager-cache: false
      - name: Install dependencies
        run: npm ci
      - name: Build
        run: npm run build
      - name: Test
        run: npm test
```

How it meets each criterion:

- **AC-1:** `pull_request` with no filters covers every target branch and every file. Its default events are opened, reopened and new commits. The check is named "Build and test".
- **AC-2:** `push` is limited to `main`.
- **AC-3:** one job, no matrix, Linux, Node 22. A push to a pull request's branch does not also start the `push` run, because that branch is not `main`.
- **AC-4:** each command is its own step. GitHub stops the job and marks it failed at the first step that exits non-zero. No step uses `continue-on-error`, `if:` or `|| true`.
- **AC-5:** `vitest run` exits 1 when it finds no test files. Nothing passes `--passWithNoTests`.
- **AC-6:** the top-level `permissions` block grants `contents: read`. GitHub sets every permission not listed to none.
- **AC-7:** the file names no secret and does not use `pull_request_target`.
- **AC-8:** both actions are pinned to the full commit of their latest release, looked up on GitHub on 2026-12-27. The comment gives the readable version.

### 2. The guard test: `tools/src/__tests__/ci-workflow.test.ts` (new)

It reads `ci.yml` as text and checks the points below. Each test name carries the criterion it covers, written `20261227-automated-checks/AC-n`.

| Criterion | What the test checks |
|---|---|
| AC-1, AC-2 | The `on:` block is exactly the one above: no path, type or extra branch filter. |
| AC-1, AC-4 | The `run:` lines are exactly the three commands, in order. |
| AC-3 | One `runs-on`, starting with `ubuntu-`; Node version `"22"`; no `matrix`. |
| AC-4 | No `continue-on-error`, no `if:`. |
| AC-5 | `vitest run` with a filter that matches no file exits non-zero. Neither `package.json`'s `test` script nor `vitest.config.ts` contains `passWithNoTests`. |
| AC-6 | `permissions:` appears once, and `contents: read` is its only entry. |
| AC-7 | The text contains neither `secrets` nor `pull_request_target`. |
| AC-8 | Every `uses:` value ends in `@` and 40 hexadecimal characters, and there is at least one. |

AC-9 has no automated test; see "What a person still does".

## Interfaces

- **To GitHub:** the check name "Build and test". If the owner turns on branch protection later, this is the name to select. Renaming the job would break that setting.
- **To the project:** the scripts `build` and `test` in `package.json`. What they run can change without touching the workflow.

## Data flow

1. A pull request event or a push to `main` starts a fresh GitHub machine.
2. The machine downloads the code. For a pull request this is the change merged with its target branch.
3. It installs Node 22, then the packages in `package-lock.json` from the public npm registry.
4. It builds and tests. The logs and the pass or fail result go to GitHub, and the machine is discarded.

Nothing is stored, published or sent elsewhere.

## Decisions

### D-1: One job with separate steps

**Chosen:** one job, one step per command.
**Why:** the failed step's name says what broke, and the person checking AC-9 needs to see that it was the test step.
**Rejected:** one step running all three commands, which hides which one failed. Separate jobs, which install the packages twice and show several checks.

### D-2: A text-based guard test, with no new dependency

**Chosen:** read the workflow as text in a Vitest test.
**Why:** the item's main risk is a check that passes without running anything, and a later edit could cause that. The file is short and has a fixed shape.
**Rejected:** a YAML parser, which adds a dependency for one test. No test, which leaves AC-6 to AC-8 to reviewers' attention.
**Cost:** a harmless reformat of the workflow can fail the test. The fix is to update the test in the same change.

### D-3: Fixed Linux version

**Chosen:** `ubuntu-26.04`, which `ubuntu-latest` points to today.
**Why:** a check should not start failing with no change in this repository. Question 1 in `requirements-questions.md` rejected a floating Node version for the same reason.
**Rejected:** `ubuntu-latest`, which moves when GitHub decides.
**Cost:** someone edits one line when GitHub retires that version.

### D-4: No package cache

**Chosen:** no cache, with `package-manager-cache: false` so that a later `packageManager` field in `package.json` does not turn it on.
**Why:** the install is short, and a cache is state shared between runs of untrusted code.
**Rejected:** `cache: npm`, which saves seconds.

### D-5: Do not leave the GitHub token on disk

**Chosen:** `persist-credentials: false`.
**Why:** by default the checkout step saves the token for later git commands. The next steps run code from the pull request and need no git access.

### D-6: Leave older runs to finish

**Chosen:** no `concurrency` setting.
**Why:** AC-1 and AC-2 ask for a result on every event, and cancelling an older run would leave a commit without one.

None of these is project-wide under the decision-register rule: no new dependency, nothing hard to undo, no changed constraint. GitHub Actions itself was chosen in `roadmap-item.md`, `## Decisions`.

## Security

This design adds a workflow that runs code from anyone who opens a pull request, because the repository is public. **It needs the security confirmation the design skill asks for**, since it states what the workflow's token may do. The controls are AC-6, AC-7 and AC-8, plus D-4 and D-5.

- **What untrusted code can reach:** a discarded machine and a token that can only read a repository that is already public.
- **No permission is widened.** The repository's default workflow token is already read-only (checked on 2026-12-27). This file narrows it to repository contents. No repository setting, secret or credential changes. Entry 5 in `unattended-stops.md` records why this is not a hard stop.
- **Package install scripts run during `npm ci`.** They run with the same limits. The lock file fixes which versions are installed.

Accessibility and API conventions do not apply: there is no user interface or API. Performance has no target; the 10-minute limit only stops a hung run.

## Risks

| Risk | Mitigation |
|---|---|
| The check passes without running anything | The guard test, and AC-9's proof on GitHub |
| A pull request edits the workflow or the guard test to weaken them | The diff shows it. Tests cannot prevent it, and branch protection is out of scope. |
| Pinned actions get old | Accepted. Updating them is a deliberate edit of the commit and its comment. |
| Behaviour on GitHub differs from local | The first real run is on the pull request that delivers this work |

## Checked while designing

In a clean `node:22-bookworm-slim` container (Node 22.24.0), from the committed code:

- `npm ci`, `npm run build` and `npm test` pass: 7 files, 54 tests.
- An added type error makes the build exit 2, and an added failing test makes `npm test` exit 1.
- `vitest run` with a filter that matches no file exits 1.

The workflow text above was also checked with actionlint. Its only message was that it does not know the label `ubuntu-26.04`. GitHub's own list (`actions/runner-images`, README) has that label, so expect this one message in T1 and treat any other as an error.

This does not show how GitHub reports a failure. Only AC-9 does.

## What a person still does

AC-9 needs a push to GitHub, which this run may not do. The steps are in entry 3 of `unattended-stops.md`, already open from the requirements phase. They fit this design: the failing step will be named "Test". Task T3 in `tasks.md` is deferred for this reason.

## Open decisions from this phase

Nothing open
