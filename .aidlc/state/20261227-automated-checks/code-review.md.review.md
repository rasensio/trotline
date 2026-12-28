---
artifact: code-review.md
reviewer: aidlc-reviewer
---

# Whole-change review: run build and tests on every pull request

Third and last pass, a re-review of the whole change. Range: `git diff main...HEAD`, HEAD `e876992f09c0372602348bdac15f5fe4a9089e66`. The first pass read `a9904e964c9b0b8b2f560292370b4b4c4075e978`, the second `9fa89568ac587673a3a68715dab17805717e7c3b`.

Check results from the brief, all on HEAD with a clean tree, macOS, Node 24.15.0:

- `npm run build` (also the typecheck): exit 0.
- `npm test`: exit 0, 8 files, 63 tests.
- `npm ci`: not rerun on this commit. `test-results.md` records a pass on Node 22.24.0, before the ninth guard test was added.
- F7 edits, guard test alone: each of the three passed all 9 tests with the test file of `9fa8956` (exit 0) and failed 1 of 9 with the fixed file (exit 1). An indented comment line added to the job passes with the fixed file.
- Docs check and lint: not run, the project has no such command.
- The workflow has not run on GitHub.
- `gh repo view rasensio/trotline --json isFork,parent,visibility`: not a fork, no parent, public.

Result of this pass:

- **Earlier findings:** F2, F3 and F7 hold as `resolved`. F1, F4, F5 and F6 still describe the change correctly; their text is from the first pass.
- **F2:** `db177ca` adds a ninth guard test that cites `code-review F2`. It compares the top-level keys and every line of the job with the expected text, so each kind of edit in F2 changes a compared line. The F7 fix does not weaken it: only blank and comment-only lines are dropped.
- **F3:** `db177ca` adds `--repo rasensio/trotline` to every `gh pr` command in both files, and the two copies agree. The reason no test can show it is valid.
- **F7:** `938dff5` drops comment-only lines before `topLevelBlock` looks for the end of a block, and cites `code-review F7`. The check results above confirm the finding, which was marked `Unconfirmed`, and the fix. The defect was in the guard test itself, so the fix is a change to that test and not a separate new one. The evidence that it works is the three edits, tried by hand and recorded in `test-results.md`.
- **Security, project rules and compliance:** nothing new. The workflow, `docs/`, `package.json` and the lock file are unchanged since the first pass, and no compliance pack is installed.
- **New hunks since the second pass:** the `topLevelBlock` change and the `test-results.md` paragraph trace to F7. The findings file is a lifecycle record. No untraced hunk was found in the whole change.
- **New findings:** none.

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

## F7: The guard test ignores settings placed after an unindented comment [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/ci-workflow.test.ts:17-23, 91-93
- **Issue:** Unconfirmed: `npm test` with one of the edits below in `ci.yml` settles it. The current workflow is correct and has no such comment. `topLevelBlock` ends a block at the first line that starts in column 1, and a comment there counts as one. YAML does not end the block there, so GitHub still reads the lines after it. The new top-level key check skips both comments and indented lines, so it does not see them either. From reading the code, all 9 guard tests pass with each of these edits: (1) `# note` and then `  issues: write` after `  contents: read`, which breaks AC-6; (2) `# note` and then `    paths: [docs/**]` after `    branches: [main]`, which skips most pushes to `main` and breaks AC-2; (3) `# note` and then `      - { uses: some/action@main }` after the last line, which breaks AC-8. The comment "This one rejects any other key too" is therefore not fully true. The effect is small: the edit is unusual, a reviewer would see it in the diff, and `test-results.md` already says that the test does not catch every case and that changes to `ci.yml` still need review.
- **Suggestion:** In `topLevelBlock`, drop comment-only lines together with blank ones: `.filter((line) => !/^\s*(#|$)/.test(line))`. This also lets an indented comment line be added freely, as the test's own comment promises; today it fails the job comparison. Show that edits (1) to (3) then fail. Accepting the risk with a reason is also reasonable. A fix changes a file outside the instance directory, so steps 6 to 9 of the review skill would run again.
- **Status:** resolved (938dff5)
