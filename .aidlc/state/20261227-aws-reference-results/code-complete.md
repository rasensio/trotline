# Code complete: record reference results for the AWS evidence

## What was built

| Task | Files | Criteria |
|---|---|---|
| T1 | `evaluation/reference-queries.ts`, `reference-results.ts`, `update-reference-results.ts` (new); `package.json` (one script) | AC-6, AC-7, AC-8, AC-10, AC-11 |
| T2 | `evaluation/reference-results/` (new, 179 files, 5.7 MB on disk); coverage tests in `evaluation/__tests__/reference-results.test.ts` (new) | AC-1 to AC-5 |
| T3 | Comparison tests in the same test file | AC-6 to AC-11 |
| T4 | `evaluation/README.md` | AC-12 |
| T5 | `docs/ARCHITECTURE.md` | AC-13, AC-14 |
| T6 | No files; the checks below | AC-15 |

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `.aidlc/config.yaml` does not set `task_agents`. No separate agent reviewed the tasks.

**One difference from the design:** on the demo incident, the S3 `errorsOnly` query uses the bucket `riverbend-reports`, because `example-config-backup` exists only in the sample. See entry 5 in `unattended-stops.md`.

## What was checked

- **macOS, Node 24:** build and all 133 tests pass (63 before this change).
- **Linux, Node 22.24.0, clean container from the committed code:** `npm ci`, build and all 133 tests pass.
- **Regenerating:** `npm run reference:update` left every committed file unchanged.
- **Unchanged code (AC-15):** `git diff main` shows nothing under `tools/`, `catalog/` or `evidence/`, and `package-lock.json` is the same.
- **The tests can fail:** 25 deliberate breakages, one at a time, each failed the tests. All were undone.

| Broken on purpose | Count |
|---|---|
| A filter, or part of what it matches, removed from a tool | 16 |
| Record order, default limit or finding order changed | 3 |
| A tool renamed; an extra field in every answer | 2 |
| A query removed or mistyped | 4 |

## Cross-check

`aidlc cross-check` found no gaps between `requirements.md`, `design.md` and `tasks.md`.

## Notes for testing and review

- The comparison must run from the repository root, because the bundle path is part of every answer. `npm test` does this.
- Known and out of scope: `workflow/README.md:71` says flow logs are not read, and `adapters/kiro-crew/IMPORT.md:230` and `:241` say five tools.

## Changed by the review

The numbers above are from the end of implementation. The review added 20 queries with their stored answers, so there are now 199, and made the update command remove every leftover file in the results folder. See `code-review.md`.
