# Code complete: say in the manual that Okta logs work today

The manual now says that the Okta System Log and files of OCSF events work today, and when a manifest is needed. A new test fails when the row about today's evidence stops naming one of them.

## What was built

| Task | File | Criteria |
|---|---|---|
| T1 | `docs/product/manual.html` | AC-1 to AC-6, AC-8 |
| T2 | `tools/src/__tests__/manual-docs.test.ts` | AC-7, AC-8 |

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

**Cross-check** of the planning documents before the first task: no gaps.

No product code and no existing test changed.

## What was checked

- **The text** is the one in `design.md`. A comparison by words with the manual before this change shows only the planned places.
- **Sections and links:** the section IDs and their order are the same. One link is new, to `../bundle-manifest.md`. The review added a second, to `../ocsf-okta-mapping.md`.
- **Looks:** the changed sections were looked at in headless Chromium at 375 and at 1280 pixels, in the light theme. No text is cut off, and the page does not scroll sideways. The dark theme was not looked at. No color or style changed.
- **The new test fails with the manual of `main`**, and its message names both sources: "The manual does not name Okta System Log as evidence that works today", and the same for OCSF.
- **`npm run build` and `npm test`** passed: 5,017 tests in 127 files. After that run, one assertion in the new test was reworded so that a failure does not print the whole page. The new test and the type check passed again after it. The full run was not repeated.

## Details that the design left open

- "Okta System Log" and "OCSF" have the same mark as "AWS logs" (class `now`), as the design says. The explanations beside them have none.
- A missing row and a missing cell give the same message.

## Changed in review

The findings F2 to F7 of `code-review.md` changed the test, "Use your own evidence", the rows D-2 and D-4, and the list of words. The knowledge entry about the test was brought up to date with it (F13).

## Found, and not changed

`README.md`, `package.json`, `adapters/claude-code/README.md` and `docs/product/architecture.html` still speak only of AWS logs in some places. `deployment-record.md`, "Known after the release", lists them.
