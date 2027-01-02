# Code complete: say in the other pages that Okta logs work today

The README, the architecture page, the PRD and three short descriptions no longer limit Trotline to AWS logs. The guide for a new source names the manual. New tests fail when one of the three first places names no source outside AWS.

## What was built

| Task | File | Criteria |
|---|---|---|
| T1 | `README.md` | AC-1, AC-4, AC-6, AC-8 |
| T2 | `package.json`, `adapters/claude-code/README.md`, `AGENTS.md` | AC-2, AC-4, AC-8 |
| T3 | `docs/product/architecture.html` | AC-3, AC-4, AC-8 |
| T4 | `docs/product/prd.md`, `docs/product/manual.html` | AC-5, AC-10, AC-11 |
| T5 | `docs/adding-a-source.md`, `tools/src/__tests__/adding-a-source-guide.test.ts` | AC-7, AC-8 |
| T6 | `tools/src/__tests__/guides.test.ts` | AC-9, AC-11 |

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

**Cross-check** of the planning documents before the first task: no gaps.

No product code changed, and no existing check is weaker. `architectureToday()` in `guides.test.ts` moved and takes the page as a parameter; its checks are the same.

## What was checked

- **The texts** are those in `design.md`. A comparison by words of the two HTML pages and the PRD with the version before this change shows only the planned places. In the manual, only the cells of D-2 and D-4 differ.
- **The new tests fail with the texts of `main`** for `README.md`, `package.json`, `architecture.html` and `adding-a-source.md`. The message names the place, for example "the introduction of README.md names no source outside AWS".
- **`npm run build` and `npm test`** passed with all changes together: 5,831 tests in 134 files. They were not run for each commit alone.
- **Looks:** the top of the architecture page in headless Chromium at 1280 and at 375 pixels, and the decisions in the manual at 375 pixels, in the light theme. No text is cut off. The dark theme was not looked at. No color or style changed.

## Details that the design left open

- The tests take the name out also when it is split over two lines, and check that it was taken out and is still elsewhere in the file.
- The test of an empty place is one test for the check itself, not one for each page.

## Still open

A person has to confirm D-2 and D-4 before the merge: question 1 in `requirements-questions.md`.

## Found, and not changed

`.aidlc/knowledge/modules/source-guide.yaml` is not valid YAML (its description has a colon), so `aidlc knowledge` skips it with a warning. It was so before this change.
