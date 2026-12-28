# Code complete: find failed sign-ins with the errors-only filter

`errorsOnly` in `evidence_search` and `evidence_aggregate` now keeps every event whose `status_id` is Failure (2). In `demo-incident` it finds 21 events instead of 5: the 16 failed console sign-ins are new.

## What was built

| Task | Files | Criteria |
|---|---|---|
| T1 | `tools/src/backends/local-bundle.ts` (one condition); tests in `demo-incident.test.ts`, `aws-answers.test.ts` and `incomplete-records.test.ts`; one stored result | AC-1, AC-2, AC-3, AC-6 to AC-9 |
| T2 | `tools/src/tools.ts` (description), `tools/src/types.ts` (comment); a test in `aws-answers.test.ts` | AC-4 |
| T3 | `docs/ocsf-aws-mapping.md`, `ocsf-mapping.test.ts` | AC-5 |
| T4 | No files; the checks below | AC-3, AC-8, AC-10 |

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## Stored results that changed

For the deployment record (AC-3):

- `evaluation/reference-results/demo-incident/evidence_aggregate/errors-only.json`: gains `ConsoleLogin` with a count of 16. Nothing else in it changed.

## What was checked

- **Build and tests:** the build passes, and all 999 tests pass on macOS with Node 24. There were 996 before.
- **The new and changed tests can fail:** each one failed before its change was made, and passed after it.
- **Stored results:** a second `npm run reference:update` after the last code change gave no further difference.
- **Unchanged:** nothing under `evidence/` differs from `80a21ba`, where this branch started.
- **Real server:** started over stdio with `evidence/demo-incident`, `evidence_search` with `errorsOnly: true` returned 21 events, 16 of them `ConsoleLogin` with `errorCode: null`.

## Not checked

- **Linux and Node 22**, which `package.json` gives as the lowest version.
- **Together with the newest `main`.** `origin/main` has one commit that this branch lacks, a retrospective (2d37cd9). Local `main` was not updated, because the main checkout has uncommitted changes that are not from this session.

## For the reviewer: existing tests that were edited

| File | Edit |
|---|---|
| `aws-answers.test.ts` | The test that expected failed sign-ins to be left out now expects them, with three more kinds of sign-in. `ask` was split so that the new test can list the tools |
| `incomplete-records.test.ts` | The `errorsOnly` case also expects `failed-signin-no-error-code` |
| `ocsf-mapping.test.ts` | 11 rows instead of 12 under "Points that the conversion handles"; the count of 16 is looked up under the new heading |

## Known and left as it is

`workflow/system-prompt.md`, `workflow/schemas/timeline.md` and `adapters/claude-code/prompt.md` still tell the agent to read success or failure from `errorCode`. See entry 2 in `unattended-stops.md`.

## Cross-check

`aidlc cross-check` found no gaps between `requirements.md`, `design.md` and `tasks.md`.
