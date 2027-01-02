# Code complete: fail the tests when a spec delta is out of date

`npm test` now fails when an unfinished change plans to modify or remove a requirement whose text has changed since. It names the change, the spec, the requirement and both revisions.

## What was built

| Task | Files | Criteria |
|---|---|---|
| T1 | `spec-deltas.ts` (revisions, requirements, entries), `spec-deltas.test.ts` | AC-6 |
| T2 | `spec-deltas.ts` (`outdatedEntries`), `spec-deltas.test.ts` | AC-1, AC-2, AC-3, AC-5, AC-7, AC-8 |
| T3 | `fixtures/outdated-spec-delta/` (five files), `spec-deltas.test.ts` | AC-2, AC-4 |
| T4 | None: checks by hand, below | AC-2, AC-5, AC-6, AC-7 |

All files are under `tools/src/__tests__/`. The product did not change.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## Checks

- **Build and all tests:** after each of T1, T2 and T3, `npm run build` and `npm test` passed. The last run had 4,876 tests in 123 files. T4 changed no code, so they were not run again after it. The new file has 44 tests and takes about 0.3 seconds.
- **Revisions (AC-6):** all 64 requirements have the revision that `aidlc spec show` (2.118.0) prints. They were also compared by name with what the module of `aidlc` returns: no difference.
- **The stored files (AC-4)** are the same as in `fbb720f`, by their Git hashes.
- **In a copy of `fbb720f`, with the new files added,** only the test of the repository fails. It names "Link events to techniques in mapping packs", `86db6de5` and `22d888eb`, and no other entry.
- **Without `aidlc` in the path and without `.git` (AC-7):** the new test file passes in a copy of this branch.
- **Two faulty entries put into a copy of this branch (AC-2):** both are named in one run. `npm test` printed:

```
AssertionError: These entries of spec deltas are out of date:
20270101-example: MODIFIED technique-catalog: Ship the MITRE licence: written against 12345678, but the text is now cb056978. Write the entry again against the current text. If `aidlc spec show technique-catalog` prints 12345678, `aidlc` calculates revisions in a new way: change spec-deltas.ts.
20270101-example: REMOVED evaluation: No such: the requirement is no longer in the spec.
```

Everything ran on macOS. CI will be the first run on Linux.

## Differences from the design

None that changes what is reported. Two details of the tests:

- The archive test compares names without regard to letter case and repeated spaces. `aidlc` records a name as the spec writes it, and an entry may write it differently.
- The test of the imports compares with the full list of three modules of Node.js, so any other module fails it, not only `node:child_process`.

## Cross-check

`aidlc cross-check` found no gaps before the first task.

## Knowledge entries

The decision `spec-delta-rules-written-again` was recorded in design and is still true. Nothing was added.

## Dead code

None found that was there before.
