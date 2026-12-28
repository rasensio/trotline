---
artifact: code-review.md
reviewer: aidlc-reviewer
---

# Whole-change review: run build and tests on every pull request

First pass. Range: `git diff main...HEAD`, HEAD `a9904e964c9b0b8b2f560292370b4b4c4075e978`.

Check results from the brief, all on that commit, macOS, Node 24.15.0:

- `npm run build` (also the typecheck): exit 0.
- `npm test`: exit 0, 8 files, 62 tests.
- `npm ci`: not rerun on this commit. `test-results.md` records a pass on Node 22.24.0.
- Docs check: not run, the project has no such command.
- The workflow has not run on GitHub.

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** .github/workflows/ci.yml:3-31; tools/src/__tests__/ci-workflow.test.ts:60-69
- **Issue:** Nothing to report. Trust boundary: the workflow runs code from any pull request on a public repository. Checked: it uses `pull_request`, never `pull_request_target`; the token has `contents: read` only, with no job-level override; no secret is named; no `run:` line contains a `${{ }}` expression, so pull request text cannot reach a shell; the token is not left on disk (`persist-credentials: false`); the package cache is off; both actions are pinned to 40-character commits. The one subprocess the change adds, in the guard test, uses fixed arguments and no shell. No secret was found in the diff. `package.json` and `package-lock.json` do not change, so the two advisories in `test-results.md` (`vite` critical, `hono` low) are not introduced here. Not checked by this reviewer: that the two pinned commits match their release tags. `code-complete.md` records that check.
- **Suggestion:** None.
- **Status:** open

## F2: The guard test passes when the check is pointed at other code or given an unpinned action [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/ci-workflow.test.ts:25-29, 43-58, 81-87
- **Issue:** The current workflow is correct; this is about the test meant to keep it so. The test checks a list of known keys and ignores every other key. From reading its patterns, each of these edits to `ci.yml` leaves all 8 guard tests passing: (1) `ref: main` under the checkout step's `with:`, so every pull request is checked against `main`'s code instead of its own, which breaks AC-1 and is the "check that passes without running anything" risk in `design.md`; (2) an added step written `- { uses: some/action@main }`, which `valuesOf("uses")` does not match, so AC-8 is broken unseen; (3) removing `persist-credentials: false` or `package-manager-cache: false`, the controls chosen in design decisions D-4 and D-5; (4) an `env:` or `working-directory:` on a step, which can change what `npm test` runs. `test-results.md` admits that the test does not catch everything, but does not name these cases. The missing `shell:` check found in the testing phase was the same kind of gap.
- **Suggestion:** Compare the whole `jobs:` block with the expected lines, as the `on:` and `permissions:` tests already do with `topLevelBlock`. Let only the action commit, its version comment and the Ubuntu version vary. That covers all four cases, and the cost of updating the test after a reformat is already accepted in D-2. Show that edits (1) and (2) fail the new test.
- **Status:** resolved (db177ca)

## F3: The failing-test steps do not name the target repository for `gh` [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261227-automated-checks/deployment-record.md:27-40; .aidlc/state/20261227-automated-checks/unattended-stops.md:26
- **Issue:** Unconfirmed: `gh repo view rasensio/trotline --json isFork,parent` settles it. The steps run `gh repo clone rasensio/trotline .` and then `gh pr create`, `gh pr checks` and `gh pr close` without `--repo`. When the cloned repository is a GitHub fork, `gh` adds the parent as `upstream` and makes it the default repository, so the throwaway pull request would be opened on the parent. `NOTICE` and the history show that this project comes from `aws-samples/sample-incident-response-agent`; no file says whether the GitHub repository is a fork. If it is, a person following the plan opens a public "Throwaway: failing test" pull request on someone else's project and gets no evidence for AC-9. If it is not, the commands work as written.
- **Suggestion:** Add `--repo rasensio/trotline` to the `gh pr create`, `gh pr checks` and `gh pr close` commands, in both files. `gh pr checks` then also needs the branch name `ci-probe/failing-test`. This is safe in either case. No test can show it: it changes only documented commands.
- **Status:** resolved (db177ca) — no test: it changes only commands in documents. The repository is not a fork, so the old commands also worked.

## F4: AC-9 is not met yet, and the records say so [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** .aidlc/state/20261227-automated-checks/tasks.md:5
- **Issue:** Not a defect. AC-9 needs a push, so a person must do it before the merge. Task T3 is marked deferred, `test-results.md` says NOT VERIFIED, and the release plan puts the step before the merge. No record claims a result. AC-1 to AC-8 are met by the workflow text and existing `npm` behaviour, but how GitHub runs and reports the check, including whether it accepts the `ubuntu-26.04` label, is not seen until the first run. Every hunk was traced: `ci.yml` to T1, `ci-workflow.test.ts` to T2, `docs/product/prd.md` and `deployment-record.md` to step 1 of the review skill, and the files under `.aidlc/state/` and `.aidlc/knowledge/` to the lifecycle's own records. No untraced hunk was found.
- **Suggestion:** None beyond the planned step.
- **Status:** open

## F5: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change
- **Issue:** Nothing to report. Checked: secure-defaults (least privilege, pinned versions, lock file); accessibility and api-conventions, which do not apply because there is no interface or API; lessons-digest, which has no entries; the style guide (2-space indentation, camelCase, and the same path pattern as `local-bundle.test.ts`). No constitution and no decision register exist. The new `docs/product/prd.md` text matches the workflow, and `README.md`, `CONTRIBUTING.md`, `docs/product/manual.html` and `docs/product/architecture.html` say nothing about automated checks that this change makes wrong. The rollback section matches what the change adds.
- **Suggestion:** None.
- **Status:** open

## F6: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. `aidlc compliance list` shows all six packs as "not installed", so there is no control to apply and no compliance file.
- **Suggestion:** None.
- **Status:** open
