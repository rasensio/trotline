# Code complete: give the guidance on changing a feature a name that fits

The page is now `.aidlc/guidance/changing-or-removing-a-feature.md`. Its `name`, its index entry, the test and seven knowledge entries use the new name. A new test fails when the old name comes back.

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | The page, `.aidlc/guidance/index.yaml`, `tools/src/__tests__/guidance.test.ts`, one module and six decisions in `.aidlc/knowledge/` | AC-2, AC-3, AC-4, AC-5 |

AC-1 was met in `requirements.md`, "Is the rename needed?".

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the code.

## Checks

On 2027-01-01, on macOS.

- **Before the rename:** with only the test updated, all 17 tests in `guidance.test.ts` failed. The new test listed seven knowledge entries.
- **After the rename:** `npm run build` succeeded, and `npm test` passed: 4,443 tests in 115 files.
- **The page (AC-4):** the diff shows one changed line, `name`.
- **The index (AC-5):** the diff shows two changed lines, both in the entry of the page.
- **Knowledge entries:** only the file name changed. IDs and names stay. `aidlc knowledge rebuild` ran.

The failing cases that the design tried in a copy, such as an old copy of the page beside the new one, were not repeated here.

## What to know when reviewing

- **`20270101-specs-in-change-guidance` is still open** and has a knowledge entry with the old name. Whichever item is merged second has to correct it; the new test names the entry.
- **Still with the old name, on purpose:** `lessons.md`, finished instances, finished roadmap items, and the roadmap items of this instance and of `20270101-specs-in-change-guidance`.

## Differences from the design

None.

## Cross-check

`aidlc cross-check` found no gaps.
