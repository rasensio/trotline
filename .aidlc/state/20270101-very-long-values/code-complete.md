# Code complete: shorten very long values in search results

An event of the five search tools shows a value of up to 1,024 characters whole, and of a longer one the beginning. The list `shortened` in the event names the field and the full length.

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | `tools/src/secrets/hide.ts` (`secretsInJson`), `hide-json.test.ts` | AC-8, AC-9 |
| T2 | `tools/src/shorten.ts`, `tools/src/tools.ts` (`json`), `shorten.test.ts`, tables in `docs/ocsf-aws-mapping.md` | AC-4, AC-5, AC-6, AC-11 |
| T3 | `long-values.test.ts` | AC-1, AC-2, AC-3 |
| T4 | `shorten-secrets.test.ts` | AC-8, AC-9 |
| T5 | `shorten-filters.test.ts` | AC-12, AC-13, AC-14 |
| T6 | `tools/src/tools.ts` (`SHORTENED`, `NOT_SHOWN`), `compact-results-docs.test.ts` | AC-7 |
| T7 | `docs/ARCHITECTURE.md`, `docs/ocsf-aws-mapping.md`, `README.md`, `compact-results-docs.test.ts` | AC-10 |

There is no new package.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## Checks

- **Build and tests:** 5,695 tests in 133 files pass on macOS, in three parts at the same time.
- **Stored answers (AC-12):** `evaluation/reference-results/` has no change, and the test that compares them passes.
- **The tests for secrets notice a mistake:** in a copy outside the repository, they fail without the search before the cut, and also without the second search of the shown part.
- **Time:** seven hostile values of 200,000 characters, and 7,000 values of 3,000 characters, were shortened in about one second together. This was one run on macOS, and it is not a test.

## Differences from the design

None.

## What to know when reviewing

- **Some returned fields can never hold a long text**, such as the source address of an Okta event, which has to be a real address. `long-values.test.ts` names them for each kind of record in `never` and `NUMBERS`, and fails when one of them does hold one. Any other returned text that the test did not reach makes it fail too.
- **A long account ID in CloudTrail is left out as `scope.id`, but `recipientAccountId` shows its beginning.** AC-5 is only about the `scope`.
- **`hiddenSecrets` is now a sum** of the secrets hidden while shortening and those hidden in the finished answer.

## Not checked yet

- **Linux with Node 22.** Only macOS was used.
- **`main` has moved on** since this branch began (instance `20270101-gap-words-in-older-keys`, mostly in `evaluation/`). The branch was not brought up to date.

## Cross-check

`aidlc cross-check` found two gaps before the first task:

- T1 cited no criterion. It now cites AC-8 and AC-9.
- `design.md` does not mention AC-12. T5 covers it, so the design was left as it is.

## Dead code

None found that was there before.

## Found beside the task

`.aidlc/knowledge/modules/source-guide.yaml` is not valid YAML, because its description has a colon and no quotes. `aidlc knowledge` skips it with a warning. It was so before this change and was left as it is.
