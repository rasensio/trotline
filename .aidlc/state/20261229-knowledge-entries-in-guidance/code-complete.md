# Code complete: name the knowledge entries in the guidance on changing a feature

## What was built

| Task | Files | Criteria |
|---|---|---|
| T1 | `.aidlc/guidance/removing-a-feature.md`, `tools/src/__tests__/guidance.test.ts` | AC-1 to AC-7 |
| None: added in the design phase | `.aidlc/knowledge/decisions/guidance-corrected-statement-in-step-one.yaml` | None: it records decision 1 of `design.md` |

The page is the text in `design.md`, word for word. It has 50 lines and 448 words; the test allows 50 and 450.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the task.

## What was checked

On macOS with Node 24.15.0, on 2026-12-29:

- **Before the page changed,** five checks failed and ten passed, as `design.md` expected: the two new tests, the description, the opening and the list of paths.
- **Build and tests:** `npm run build` and `npm test` pass: 78 test files, 2,749 tests.
- **The index (AC-6)** did not change.
- **The five knowledge entries** about the page, which `requirements.md` names, were read again against the new text. They are still true, so none changed.
- **The new entry** was read against the page as built during the review (F2 in `code-review.md.review.md`). It is true.

**The checks were also made to fail afterwards,** one breakage at a time, and each was undone:

| Breakage | What fails |
|---|---|
| The list line on knowledge entries removed | AC-1, and the list of paths |
| The list line moved to step 2 | AC-1, the list of paths, and the size, because the move added a line |
| The entries named in a paragraph of step 1, not in the list | AC-1 |
| The sentence on a corrected statement removed | AC-2 |
| That sentence moved to step 2 | AC-2 |
| The corrected statement removed from the description | AC-4, front matter |
| The corrected statement removed from the opening | AC-4, opening |
| The page made 51 lines long | AC-5 |
| The page made 451 words long | AC-5 |

The checks for AC-6 and AC-7 were not made to fail again. What they compare has not changed, apart from the new end of the description.

## Not checked yet

Linux with Node 22. The checks on GitHub do this for the pull request.

## For the reviewer

- **Existing tests were changed on purpose.** T1 asks for it. The description, the opening and the list of paths expect the new text. The test for step 2 now uses the shared function `step`, with the same expected text. The others only gained a tag.
- **The page is full.** It has no free line and 2 free words, so the next addition has to shorten something first.

## Cross-check

`aidlc cross-check` found no gaps between the requirements, design and tasks before the task.

## Dead code

None found that was there before.
