# Code complete: name the specs in the guidance on changing a feature

Step 1 of the page now lists `.aidlc/specs/` and says that each requirement the change makes untrue belongs in the spec delta. A test fails when that line is missing.

## What was built

| Task | Files | Criteria |
|---|---|---|
| T1 | `.aidlc/guidance/removing-a-feature.md`, `tools/src/__tests__/guidance.test.ts` | AC-1 to AC-5 |

The page has the text from `design.md`, unchanged: 50 lines and 448 words. The product did not change.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the task.

## Checks

- **Before the page changed:** with the new test, the old page failed two tests: the new one and the list of paths.
- **Build and all tests:** `npm run build` passes, and `npm test` passes with 4,443 tests in 115 files. One test is new.
- **The new test notices a wrong page (AC-2).** In copies outside the repository, it failed for each of these pages:
  - the line removed
  - the line without `.aidlc/specs/`
  - the line without the part on the spec delta; no other test failed here
  - the line moved to step 2
  - the same words in a paragraph of step 1 instead of the list
- **Today's phrases (AC-4):** all are still checked. Existing tests only got the new criteria in their names, and the list of paths got `.aidlc/specs/`.
- **Knowledge entries:** the module and the six decisions that `requirements.md` names were read again with the new text. All remain true. The decision of this item was recorded in design, so nothing was added.

## Differences from the design

None.

## Cross-check

`aidlc cross-check` found no gaps before the task.

## Dead code

None found that was there before.
