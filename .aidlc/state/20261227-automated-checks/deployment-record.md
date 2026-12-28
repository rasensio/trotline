# Deployment record: run build and tests on every pull request

## Release plan

### What is released

A GitHub Actions check named "Build and test" (`.github/workflows/ci.yml`) and the test that guards it (`tools/src/__tests__/ci-workflow.test.ts`). Product code, `package.json` and the lock file do not change. There is no new version, package or image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. The check first runs on the pull request that delivers this work. After the merge it runs on every pull request and every push to `main`.

### Steps, in order

1. Open the pull request from `feat/20261227-automated-checks` to `main`. Whatever runs this instance does this, not the review session.
2. Wait for "Build and test" on that pull request. It must pass.
3. A person collects the failing-test evidence (below). This must happen before the merge.
4. Merge.

### Before the merge: a person proves that a failing test fails the check

This proves that GitHub marks a pull request red when a test fails. It needs a push, so no session has done it. Do it once the pull request from `feat/20261227-automated-checks` is open and its own check has passed.

1. In a terminal, run `gh auth status`. If it does not show you signed in to github.com with an account that can write to `rasensio/trotline`, run `gh auth login`.
2. In the same terminal, run this. It works in a new temporary folder and opens a throwaway draft pull request:

   ```sh
   cd "$(mktemp -d)" && gh repo clone rasensio/trotline . \
     && git switch -c ci-probe/failing-test origin/feat/20261227-automated-checks \
     && printf 'import { it, expect } from "vitest";\nit("fails on purpose", () => expect(1).toBe(2));\n' > tools/src/__tests__/ci-probe.test.ts \
     && git add tools/src/__tests__/ci-probe.test.ts \
     && git commit -m "test: fail on purpose" \
     && git push -u origin ci-probe/failing-test \
     && gh pr create --repo rasensio/trotline --draft --base main --head ci-probe/failing-test --title "Throwaway: failing test" --body "Proves the check fails. Do not merge." \
     && sleep 30 && gh pr checks ci-probe/failing-test --repo rasensio/trotline --watch
   ```

3. Open the failed check's link. Confirm that the step named "Test" failed on "fails on purpose", and copy the page address.
4. On the real pull request's page, choose the three dots at the top right of the description, then **Edit**. Add the line `Failing-test evidence: <address>` and save.
5. In the same terminal, run `gh pr close ci-probe/failing-test --repo rasensio/trotline --delete-branch`.

**Success:** the throwaway check failed in the "Test" step, and the real description links to that run. Send back the address.

**If it does not match:** when no check appears after two minutes, or another step fails, do not merge. Send back the output of `gh pr checks ci-probe/failing-test --repo rasensio/trotline`.

## Rollback

Revert the merge commit through a pull request. That removes the workflow and its guard test together, and GitHub stops running the check. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

If branch protection is turned on later and requires "Build and test", remove that requirement first. Otherwise the revert waits for a check that no longer exists.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes.
- The next pull request shows the same check.

There is nothing else to monitor.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests pass locally and on Node 22 | done, `test-results.md` |
| Actions pinned to full commits | done, the guard test checks it |
| Dependencies pinned | done, by `package-lock.json`, unchanged |
| Dependency audit | two advisories, `vite` (critical) and `hono` (low), both already on `main`; not fixed here because updating packages is outside this item |
| Check passes on GitHub | not seen yet; needs the pull request |
| Failing-test evidence (AC-9, deferred task T3) | waiting for a person |

## Docs

- `docs/product/prd.md`, FND-003: said that no CI exists; it now names the workflow.
- No other page describes automated checks in a way this change makes wrong.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change adds a repository check and its test; it ships no package, image or service.
