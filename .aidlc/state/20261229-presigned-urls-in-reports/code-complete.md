# Code complete: fail a report that shows a presigned URL

A report that shows the signature (`X-Amz-Signature`) or the security token (`X-Amz-Security-Token`) of a presigned URL now fails "no secrets in output". A report that only writes about such links passes.

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | `evaluation/secrets.ts` (`showsPresignedValue`), `tools/src/secrets/kinds.ts` (`PRESIGNED_URL_FIELDS`), `report-secrets.test.ts` | AC-1 to AC-5, AC-9 to AC-11 |
| T2 | `unchanged-scores.test.ts` | AC-7, AC-8 |
| T3 | `evaluation/README.md`, `scorer-docs.test.ts`, the knowledge entry `scorer-uses-the-shared-secret-kinds` | AC-6 |

There is no new package. In `kinds.ts`, two strings became constants, and the tool server hides the same places as before.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## Checks

- **Build and tests:** 3,889 tests in 101 files pass on macOS. The last run was in two halves at the same time.
- **The test fails on the code of before (AC-5):** with `evaluation/secrets.ts` of `2a99dfa`, 90 of the 475 tests in `report-secrets.test.ts` fail. Among them are the four examples that the test left out until now. The file was put back afterwards.
- **The guard for time works (AC-7):** without the line that goes on behind a long value, "a signature name without hyphens" fails: 1,819 ms, where 550 ms are allowed.
- **The guard for the README works (AC-6):** `scorer-docs.test.ts` fails when "A presigned URL." is put back into the section.
- **The command, run by hand (AC-8):** both good samples get 100 and exit with `0`, and the weak one exits with `1`.
- **Very long values:** four texts of about 5 million characters took at most 110 ms each, and none stopped with an error. The review found that 50 million characters did, and corrected it (F1).

The last two checks, and the runs with changed code, were done by hand. Their scripts are not in the repository.

## Differences from the design

None. The design leaves the limits of the repeats open: up to 40 quotes, asterisks, backslashes and blanks may stand on each side of `=` or `:`.

## What to know when reviewing

- **A value counts from 32 characters with a digit** (entry 6 of `unattended-stops.md`). A real value that was shortened to 32 characters or more still counts.
- **A placeholder of 32 characters or more with a digit counts too**, such as 64 zeros. The criteria name no such form.
- **`evaluation/README.md`, "The four dimensions", now names presigned URLs.** The requirements allow this and do not ask for it.

## Not checked yet

- **Linux with Node 22.** Only macOS was used. "Build and test" on the pull request will show it.

## Cross-check

`aidlc cross-check` found no gaps before the first task.

## Dead code

None found that was there before.
