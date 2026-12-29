# Code complete: no test with a shorter time limit than the common one

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | `time-limits.ts` and `time-limits.test.ts` (both new) | AC-1, AC-3, AC-4 |
| T2 | `start-server.test.ts`, `workflow-safeguards.test.ts`, `time-limits.test.ts`, `AGENTS.md` | AC-2, AC-5 |

The test files are in `tools/src/__tests__/`. The server did not change, and there is no new package.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## What was checked

On macOS with Node 24, on 2026-12-29:

- **The check finds the two limits.** Before they were removed, the new test failed and named exactly `start-server.test.ts:516` and `workflow-safeguards.test.ts:126`. Now it passes.
- **The build and all tests pass:** 2,743 tests in 78 files.
- **No test was removed.** `vitest list` gives all 2,698 names from before the change, and 45 new ones, all in `time-limits.test.ts`.
- **Time:** the test of the repository took about 0.3 seconds alone. The limit is 5 seconds.

## Differences from the design

- **More methods of a test are passed over.** The design names `each`, `for`, `extend`, `skipIf` and `runIf`. Vitest 4.1.12 also has `override` and `scoped`, whose arguments are settings, and `aroundEach` and `aroundAll`, which the design leaves out of the check. Without this, `it.aroundEach(fn, 5000)` would be compared with the wrong limit.
- **The test for a pattern that finds nothing came with T1**, because `testFiles` was written there.

## What the check does not see

As the requirements allow, it reports nothing for a value that it cannot read: an imported constant, a `let`, the result of a function, or an option that comes from `...` of another object. The same holds for these, although the value can stand in the same file:

- a conditional (`a ? 30_000 : 60_000`), a member of an `enum`, or a constant taken out of an object by destructuring;
- a name in brackets, such as `LIMITS["short"]`, `it["only"]` or `{ ["timeout"]: 30_000 }`.

It also reports nothing for a test function that is imported from another file of the project, or for a limit in a helper that is not a test file. No test file does any of this today. `AGENTS.md` names the two forms that are found.

## Not checked yet

Linux with Node 22. The checks on GitHub do this for the pull request.

## Cross-check

`aidlc cross-check` found no gaps between the requirements, design and tasks before the first task.

## Dead code

None found that was there before.
