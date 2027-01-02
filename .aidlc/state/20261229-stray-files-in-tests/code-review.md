# Code review: keep three tests from failing on a stray .DS_Store

**Result:** the change is ready for a pull request. The review found nothing critical or major, and two minor points. Both are resolved. No question to a person is open.

- **Reviewed:** `git diff main...31a0f1d`, the whole change, tests and records included. After it, only records of this instance changed.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, two passes. It reads and does not run the tests. The checks below were run for it, except the Linux run, which followed its last pass.

## What the review changed

- **The test of the reference results now checks that it skips `.DS_Store`** (F2). It puts the file into its temporary folder, and fails when the filter is taken out.
- **The whole suite was run on Linux again** after that change (F8).

## Accepted

For the other two tests, `workflow-safeguards.test.ts` and `generated-prompts.test.ts`, no automatic test shows that they use the filter (part of F2). They list fixed folders of the repository, where no test may put a file. A trial with real files shows it. A lost filter would make them fail again on a Mac, and would hide nothing.

## Checks on the final code

Run on `bbc6324`, the last commit that changes code.

| Check | Result |
|---|---|
| `npm run build` and `npx tsc --noEmit`, macOS, Node 24 | exit 0 |
| `npm test`, macOS, Node 24 | exit 0; 4029 tests pass |
| `npm test`, Linux container, Node 22.24.0, no network, with five `.DS_Store` files | exit 0; 4028 pass, 1 skipped |
| The three changed test files and `stray-files.test.ts`, macOS, with the same five files | exit 0; 135 tests pass |
| The test for F2 without the filter | fails, as it should |
| `npm audit` | 0 vulnerabilities |

- **A first Linux run had two failures**, in `catalog-data.test.ts` and `catalog-update.test.ts`. They ask git about files, and that copy had no git repository. With one, all pass.
- **The trials with other unexpected files were not repeated in review.** `test-results.md` has them.
- **No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 2 open |
| Adversarial | 0 | 0 | 2 resolved | 2 open |
| Project rules | 0 | 0 | 0 | 2 open |
| Compliance (No pack installed) | 0 | 0 | 0 | 2 open |

An info entry says what was checked where nothing was found, so it stays open.

## Findings

| Id | Title | Lens | Status |
|---|---|---|---|
| F1 | No findings — security | security | info |
| F2 | No automatic test fails when one of the three tests loses the filter, and the design's reason does not hold for AC-3 | adversarial | resolved (bbc6324) |
| F3 | Hunks traced and record claims checked | adversarial | info |
| F4 | No findings — project rules | project rules | info |
| F5 | No findings — compliance | compliance | info |
| F6 | No findings — security, re-review | security | info |
| F7 | F2 confirmed against bbc6324; hunks traced and record claims checked again | adversarial | info |
| F8 | The test changed in review has not been run on Linux | adversarial | resolved (a7068c7), records only |
| F9 | No findings — project rules, re-review | project rules | info |
| F10 | No findings — compliance, re-review | compliance | info |
