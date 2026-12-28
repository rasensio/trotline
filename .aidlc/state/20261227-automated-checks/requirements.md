# Requirements: run build and tests on every pull request

Source: `roadmap-item.md` (PRD requirement FND-003, `docs/product/prd.md:161`).

## What happens today

Checked in this branch, which matches `main` at `682fdb8`:

- **No automated check exists.** The repository has no `.github/` folder, and `docs/product/prd.md:161` says the same.
- **The commands already work.** `npm ci`, `npm run build` (`tsc`, `package.json:16`) and `npm test` (`vitest run`, `package.json:18`) all pass locally on Node 24.15.0: 7 test files, 54 tests.
- **`npm test` already fails when it should.** It exits 1 when a test fails, and `vitest run` exits 1 when it finds no test files. Both were tried locally.
- **Node version.** `package.json:13` allows `>=22`. The demo image uses Node 24 (`Dockerfile:6`).

## User stories

- As a maintainer reviewing a pull request, I want the build and all tests run on it automatically, so that I see a broken change before I merge it.
- As autopilot, I want a pull request to carry a real check, so that waiting for checks proves something.

## Acceptance criteria

### The check runs

- AC-1: WHEN a pull request is opened, reopened or given new commits, whatever its target branch and whichever files it changes, THE SYSTEM SHALL run `npm ci`, `npm run build` and `npm test`, in that order, and show the result as a check on the pull request.
- AC-2: WHEN a commit is pushed to `main`, THE SYSTEM SHALL run the same three commands and show the result on that commit.
- AC-3: The check runs once per event, on Linux with Node 22.

### The check fails when it should

- AC-4: IF `npm ci`, `npm run build` or `npm test` exits with an error, THEN THE SYSTEM SHALL mark the check as failed.
- AC-5: IF the test command finds no test files, THEN THE SYSTEM SHALL mark the check as failed.

### The check is safe to run on untrusted changes

- AC-6: The workflow declares its permissions explicitly, and they grant read access to repository contents and nothing else.
- AC-7: The workflow refers to no repository, organization or environment secret, and runs pull requests through the `pull_request` event, never `pull_request_target`.
- AC-8: Every action the workflow uses from another repository, GitHub's own included, is pinned to a full 40-character commit SHA.

### Evidence

- AC-9: The description of the pull request that delivers this work links to a run on GitHub in which a deliberately failing test failed the check. The failing test is never part of the delivered branch.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1, AC-2, AC-3 |
| AC-2 | AC-6, AC-7, AC-8 |
| AC-3 | AC-9 |
| "What success looks like", and the risk of a check that runs nothing | AC-4, AC-5 |

## Decisions

- **CI provider:** GitHub Actions (`roadmap-item.md`, `## Decisions`).
- **Test matrix:** one Node version, on Linux (`roadmap-item.md`, `## Decisions`).
- **Node version:** 22, the oldest that `package.json` allows. Unattended default; see question 1 in `requirements-questions.md`.
- **Failing-test evidence:** a person opens a throwaway draft pull request once the real one is open. Unattended default; see question 2 in `requirements-questions.md`.

## Non-functional requirements

- **Security:** AC-6, AC-7 and AC-8. The repository is public, so a pull request can carry code from anyone.
- **Compatibility:** AC-3. Node 24 is not covered by the check, although the demo image uses it.
- **Performance:** no target. The three commands take seconds locally.
- **Accessibility:** not relevant; there is no user interface.
- **PRD safety requirements (SAF, NFR):** none is affected. No tool, source or log handling changes.

## Out of scope

- Publishing packages or images.
- Branch protection. It is a repository setting for the owner, and without it a failed check does not stop a merge.
- More than one Node version or operating system.
- Checking that generated prompts are up to date (FND-005, a separate roadmap item).
- Linting, coverage, dependency audits and building the Docker image.

## Known limits

GitHub, not this workflow, decides these:

- A pull request with merge conflicts gets no run until they are resolved.
- A commit message containing `[skip ci]` skips the run.
- A first-time contributor's run may wait for a maintainer's approval.

## Note for design and testing

The testing gate needs a test that refers to each criterion. AC-9 can only be met on GitHub after the pull request is open, so its test evidence must say that it is still waiting for a person. It must not claim a result.

## Spec delta

### ADDED continuous-checks: Build and test every change

The system runs `npm ci`, `npm run build` and `npm test`, in that order, on Linux with Node 22, for every pull request and every push to `main`. The result shows as a check. The check fails when any of the commands fails or when no test files are found.

### ADDED continuous-checks: Run checks with least privilege

The check can only read repository contents and uses no secrets. Pull requests run through the `pull_request` event, and every action from another repository is pinned to a full commit SHA.
