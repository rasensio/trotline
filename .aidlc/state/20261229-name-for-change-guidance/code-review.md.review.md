---
artifact: code-review.md
reviewer: aidlc-reviewer
---
# Code review findings: 20261229-name-for-change-guidance

First pass. Reviewed `git diff main...HEAD` at `1c21540` (7 commits, 26 files). `main` has no commit that the branch lacks.

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`. The change renames one guidance page and edits its index entry, eight knowledge entries, one test file and the instance records. It touches no trust boundary: no user input, subprocess, query, secret, authentication or deserialization. The new test reads only fixed paths under the repository root (`tools/src/__tests__/guidance.test.ts:107-117`). No secret is in the diff. No package file changed, and the brief reports `npm audit` with 0 vulnerabilities on `1c21540`.
- **Suggestion:** None.
- **Status:** open

## F2: The check that allows the rename (AC-1) cannot be confirmed from the repository [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261229-name-for-change-guidance/requirements.md, "Is the rename needed?"
- **Issue:** Unconfirmed: AC-1 says nothing is renamed if every checked session read the page. The table gives six session IDs and a yes or no for each, but no transcript path and no command, so a reader cannot repeat the check. `test-results.md` says the transcripts were not read again. Three things rest on it:
  - The single "No", `20261227-okta-source` session `241a9ac1`, is what lets the rename go ahead.
  - That item counts as "changes a feature" only by an interpretation (`unattended-stops.md`, stop 3). Without it, two items are left, fewer than the three AC-1 asks for.
  - The statement that all sessions started after 2026-12-29 is not shown either; the item ID is dated 20261227.
- **Suggestion:** Add to `requirements.md` where the transcripts are and the command that searched them, so the result can be repeated. The owner should confirm stop 3 before the merge. The change itself is small and a revert undoes it.
- **Status:** resolved (417bf21). `requirements.md` now says where the transcripts are and how to search them. The search was repeated in review: the same six results, and all six sessions started on 2027-01-01. No test can show it, because the transcripts are not in the repository. Stop 3 stays an interpretation in `unattended-stops.md`, where the owner can see it and how to switch.

## F3: A test title says "keeps its file and name" for an entry whose file and name this change alters [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/guidance.test.ts:92-96
- **Issue:** The test "keeps its file and name in the index, and leaves the diagrams page on-demand" now expects the new file and name. Its title and the comment above it ("only `on_demand` may differ") still describe the earlier criterion `20261229-read-change-guidance-early/AC-5`, which asked for the old file and name. `requirements.md` says this change replaces that part, but the test does not. The assertion itself is correct.
- **Suggestion:** Reword the title to say what is now checked, for example "has its file and name in the index", and note in the comment that the name changed in `20261229-name-for-change-guidance`.
- **Status:** resolved (417bf21). The title and the comment are corrected. No test can show it: only a title and a comment changed.

## F4: No other findings — adversarial [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change
- **Issue:** What was checked, and held:
  - **AC-2:** the page is at `.aidlc/guidance/changing-or-removing-a-feature.md`; its `name` and the index entry match; no file `removing-a-feature.md` exists.
  - **AC-3:** a search of the tree at HEAD finds the old name, outside the new one, only in `lessons.md`, roadmap items and instance records, which the requirements leave on purpose. No skill, rule, `CLAUDE.md`, `AGENTS.md`, `README.md` or `docs/` file has it. The front matter test and the two index tests fail on the old name.
  - **AC-4:** the page diff is one line, `name`.
  - **AC-5:** the index diff is two lines, both in the page's entry, which has no `on_demand`.
  - **Tests with the code removed:** the tests that cite AC-2, AC-3 and AC-5 cannot pass without the rename, because they read the new path and expect the new name. "keeps its description and heading" passes before and after by design; it guards unchanged text.
  - **Tracing:** every hunk traces to T1 or a cited criterion. The second new test (`2dfa38c`) traces to AC-4. The new knowledge entry `guidance-old-name-test` records design decision 1. The wider search of `.aidlc/knowledge/` goes beyond AC-3 and is logged as an interpretation (`unattended-stops.md`, stop 7).
  - **Records:** the counts in `code-complete.md` (4,443 tests, 17 in the file) and `test-results.md` (4,444, 18) agree with the one test added between them. The claims in `deployment-record.md` about what is released, the unchanged dependencies and the docs that do not name the page match the diff. The brief's results (`npm run build`, `npx tsc --noEmit` and `npm test`, all exit 0 on `1c21540`) match the checklist.
  - **Not confirmed here:** Linux with Node 22 was not run; the pull request's CI runs it. The trial merges with `20270101-specs-in-change-guidance` described in `design.md` and `test-results.md` are on another branch and were not repeated.
- **Suggestion:** None.
- **Status:** open

## F5: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change
- **Issue:** Checked against the always-read layers in `.aidlc/guidance/index.yaml`, the decision register and `.aidlc/context/style-guide.md`. There is no `.aidlc/context/constitution.md`.
  - **The page itself:** the requirements list the files that have the name, knowledge entries included, as step 1 asks. The check is an exact comparison for the index entry and a word search as a safety net for the rest, as step 3 asks.
  - **Decision register:** no decision here is project-wide. ADR-0001 is not touched: the test reads the index as text and adds no package.
  - **Style guide:** the test code uses 2-space indentation and camelCase.
  - **Not applicable:** `accessibility.md` and `api-conventions.md`, because the change has no interface or API. `lessons-digest.md` has no entries.
- **Suggestion:** None.
- **Status:** open

## F6: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** The brief reports that `aidlc compliance list` shows no pack installed, so no control applies and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open
