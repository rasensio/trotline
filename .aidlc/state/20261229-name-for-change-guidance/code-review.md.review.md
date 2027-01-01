---
artifact: code-review.md
reviewer: aidlc-reviewer
---
# Code review findings: 20261229-name-for-change-guidance

First pass. Reviewed `git diff main...HEAD` at `1c21540` (7 commits, 26 files). `main` has no commit that the branch lacks.

Re-review. Read `git diff main...HEAD` again in full at `d5f0550` (9 commits, 27 files). `main` still has no commit that the branch lacks. F2 and F3 are confirmed against `417bf21`. New blocks start at F7.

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

## F7: No findings — security, re-review [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `main...d5f0550`
- **Issue:** Read the whole diff again against `.aidlc/guidance/secure-defaults.md`. The fix commit `417bf21` changes one test title, one comment and two lines of records. No trust boundary is touched: no user input, subprocess, query, secret, authentication or deserialization. The test still reads only fixed paths under the repository root (`tools/src/__tests__/guidance.test.ts:108-118`). The new line in `requirements.md` names a folder pattern on the maintainer's computer and a sentence from the page; it has no secret. No package file is in the diff, and the brief reports `npm audit` with 0 vulnerabilities on `d5f0550`.
- **Suggestion:** None.
- **Status:** open

## F8: No findings — adversarial, re-review [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change, `main...d5f0550`
- **Issue:** What was checked:
  - **F2 stays resolved.** `417bf21` adds "To repeat the check" to `requirements.md` with the place of the transcripts and the sentence to search for, and corrects the copy of the claim in `test-results.md` in the same commit. The sentence is on one line of the page (`.aidlc/guidance/changing-or-removing-a-feature.md:11`), so the search can find it. The reason for no test holds: the transcripts are not in the repository. The start times fit the records: the instance was created at 19:48 UTC (`instance.yaml`), after the latest session start given, 19:46.
  - **Unconfirmed:** that the search was repeated with the same six results. This reviewer cannot read the transcripts. Following "To repeat the check" in `requirements.md` settles it. Stop 3 in `unattended-stops.md` is still an interpretation for the owner.
  - **F3 stays resolved.** `417bf21` changes the title to "has its file and name in the index…" and the comment to say what the test leaves out and since when the name holds. The assertions are unchanged. The reason for no test holds. No instance record quotes the old title.
  - **Criteria:** AC-2 to AC-5 hold as F4 says. A search of the tree at `d5f0550` finds the old name, outside the new one, only in `lessons.md`, roadmap items, instance records and the test's own pattern and path. `README.md`, `AGENTS.md`, `CLAUDE.md`, `docs/`, the skills, `.aidlc/resources/` and `.aidlc/specs/` do not have it.
  - **Tracing:** each hunk of `417bf21` traces to F2 or F3; the rest traces as F4 says.
  - **Records:** `test-results.md` (18 tests in the file, 4,444 in all) agrees with the test file and with the brief: `npm run build`, `npx tsc --noEmit` and `npm test` exit 0 on `d5f0550`, 4444 of 4444 pass. In `deployment-record.md`, "Build and test" is the job name in `.github/workflows/ci.yml`, which runs Node 22 on Linux, and the docs claim matches the search above.
  - **Not confirmed here:** Linux with Node 22, which the pull request's CI runs, and the trial merges with `20270101-specs-in-change-guidance`.
- **Suggestion:** None.
- **Status:** open

## F9: The list of files with the name leaves out this item's own roadmap file [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/state/20261229-name-for-change-guidance/requirements.md, "Files that have the name"
- **Issue:** Step 1 of `.aidlc/guidance/changing-or-removing-a-feature.md` says: "In the requirements, list every file that describes the feature". `.aidlc/roadmap/backlog/20261229-name-for-change-guidance.md` has the old name and is in no row of the table: it is not a finished roadmap item, and the only backlog row names `20270101-specs-in-change-guidance.md`. `code-complete.md` does name it as kept on purpose, so nothing was missed in the change itself. The rest of this lens held: the decision register (ADR-0001 is not touched, and no decision here is project-wide), the style guide (2-space indentation, camelCase), and the always-read layers; there is no constitution.
- **Suggestion:** Add the file to the row for the other backlog item, with "Stays: it describes the rename". Or mark this `accepted-risk`: the file stays either way.
- **Status:** resolved (633f533). The table in `requirements.md` has the file. No test can show it: only a record changed.

## F10: No findings — compliance, re-review [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change, `main...d5f0550`
- **Issue:** The brief reports that `aidlc compliance list` shows no pack installed, so no control applies and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open
