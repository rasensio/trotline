---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at d24a4b3
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`. The change replaces one list item in `workflow/README.md`, adds one `describe` block to `tools/src/__tests__/guides.test.ts`, and adds records under `.aidlc/`. No code that runs in the product changes: no tool, prompt, permission, dependency or CI file is in the diff. Trust boundaries touched: file paths only, and only in the test, which reads files under the fixed folders `workflow` and `docs` through the existing `allFiles` and `read` helpers; no path comes from input. No user input, subprocess, query, secret, authentication or deserialization is touched. The three new regular expressions have bounded repetition (`(\w+ ){0,3}`, `<[^>]+>`), so none can backtrack badly. No secret appears in the diff. `npm audit` reports 0 vulnerabilities, and `package-lock.json` is unchanged.
- **Suggestion:** None.
- **Status:** open — re-review at ab7eafc: still holds. The fix commit 92864dc adds one more regular expression, `<\/?(a|b|code|em|i|span|strong)\b[^>]*>`, which has one negated class and cannot backtrack badly. The three new test cases pass fixed strings, not input. No file outside `.aidlc/`, the test and `workflow/README.md` is in the diff, and `npm audit` still reports 0 vulnerabilities.

## F2: The criteria are met and the records' claims hold [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** `workflow/README.md:69-71`, `tools/src/__tests__/guides.test.ts:106-137`, the instance records
- **Issue:** What was checked and held.
  - **AC-1:** the new item names `network_search` and `flow-logs.jsonl`, says "when the bundle includes it", and says an empty result is a visibility gap. It agrees with `docs/ARCHITECTURE.md:88-90` and with the code: `tools/src/tools.ts:284-297`, `tools/src/backends/local-bundle.ts:260-262` and `:295`.
  - **AC-2:** I read every Markdown and HTML file under `workflow/` and `docs/` (ten files). None says that flow logs are not read or cannot be searched.
  - **The tests fail on the old text.** Traced by hand against the removed lines: the AC-1 case for `workflow/README.md` fails at `toContain("`network_search`")`, and the AC-2 case fails because "isn't read" matches the denial pattern in a sentence that names VPC Flow Logs. The AC-1 case for `docs/ARCHITECTURE.md` passes on both, as `code-complete.md` and `test-results.md` say. Neither test passes with the item deleted, because of `toHaveLength(1)`.
  - **The four breakages in `code-complete.md`** each fail the test they name, read against the patterns.
  - **Line references** in `requirements.md`, `design.md` and `test-results.md` match the files. `compose-prompt.sh` does not read `workflow/README.md`, so `prompt.md` needs no regeneration. `logResult` (`tools/src/tools.ts:248-265`) does return `available: true` with `count: 0` for a bundle without the file, as the "Finding, not fixed" in `test-results.md` says.
  - **Deployment record:** the job name "Build and test", its triggers on pull requests and on pushes to `main`, and Node 22 on Linux all match `.github/workflows/ci.yml`. The repository name matches the clone address in `README.md`. The checklist's test and audit lines match `test-results.md` and the check results in the brief (`npm run build` exit 0, `npm test` exit 0 with 12 files and 202 tests, on 4d205d7).
  - **Tracing:** both hunks outside `.aidlc/` trace to T1. The two decision files trace to `design.md`, "Decisions". No untraced hunk.
- **Suggestion:** None.
- **Status:** open — re-review at ab7eafc: still holds, with one exception in F8. Checked again in this pass:
  - **AC-1:** `workflow/README.md:69-71` and `docs/ARCHITECTURE.md:88-90` still carry the three phrases the test asks for.
  - **Old text still fails:** it matches the changed denial pattern ("isn't read by"), which agrees with the brief's result of 2 failed and 22 passed in `guides.test.ts` with the README from c82c064.
  - **The four breakages in `code-complete.md`** still match the changed pattern, read by hand.
  - **Checks on 92864dc:** `npm run build` exit 0; `npm test` exit 0, 12 files, 205 tests. The later commit ab7eafc touches only `code-review.md.review.md` and `test-results.md` in the instance directory.
  - **Tracing:** the hunks of 92864dc in the test trace to F3 and F4, and its hunks in the records and decision files to F5 and F6. Its one other hunk, the `**Review:** kept` line in `unattended-stops.md`, is a record of the unattended run and changes no behaviour.

## F3: The AC-2 test misses the error in HTML when a tag sits inside the sentence [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** `tools/src/__tests__/guides.test.ts:130`
- **Issue:** Unconfirmed: no check result shows this; adding the sentence below to `docs/product/manual.html` and running `npm test` settles it. The test splits text at every HTML tag (`<[^>]+>`), inline tags included, and then needs the subject and the denial in the same piece. So `<p>VPC Flow Logs (<code>flow-logs.jsonl</code>) are not read.</p>` becomes three pieces, none with both, and passes. So does `The tools cannot search <b>VPC Flow Logs</b>.` Both HTML pages put tool and file names in `<code>`, so this is the likely way the error would be written there. The records disclose only that the test "knows only some wordings"; this gap is about markup, not wording, and the one HTML breakage tried in `code-complete.md` had no tag in it.
- **Suggestion:** Before splitting, remove inline tags (`code`, `b`, `i`, `em`, `strong`, `span`, `a`) and split only at the remaining tags. Add the first sentence above as a case that must be reported. Or mark this `accepted-risk` and add the markup gap to the "Gaps" in `test-results.md`.
- **Status:** resolved (92864dc) — the test cases marked `code-review F3` fail on the code before the fix. Re-review: confirmed. 92864dc removes the seven inline tags before the split (`guides.test.ts:118`), and `\b` after the tag name keeps `<br>` and `<abbr>` as sentence ends. The two cases at `guides.test.ts:145-150` cite `code-review F3`. Traced by hand, both give no match under the old split and one match now, which agrees with the brief's result that they fail with the removal taken out. `docs/product/manual.html` uses only `a`, `b`, `code`, `span` and `i` as inline tags, all in the list. `npm test` on 92864dc: exit 0, 205 tests.

## F4: The AC-2 test also rejects true statements about a bundle without flow logs [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** `tools/src/__tests__/guides.test.ts:125-126`
- **Issue:** Unconfirmed: no check result shows this; adding the sentence below to `workflow/README.md` and running `npm test` settles it. The denial pattern has no notion of a condition, so a correct sentence fails the test: "Without `flow-logs.jsonl`, flow logs cannot be searched." or "`network_search` does not read anything when the bundle leaves the file out." These say what `local-bundle.ts:295` does, and `README.md:83-86` already says the same in other words. The pattern also has no word boundary after `read|search`, so "`network_search` is not ready" matches. `design.md` lists a later rewording failing AC-1 as intended, but says nothing about AC-2 failing on a true sentence, and the failure message gives the writer no hint.
- **Suggestion:** Add `\b` after `(read|search\w*)` as fits, and skip a sentence that carries a condition ("when", "without", "if", "unless"). Or keep the pattern and add one comment line above it saying that a true conditional sentence must be reworded, and mark this `accepted-risk`.
- **Status:** resolved (92864dc) — "ready" no longer matches, with a test. A true sentence with a condition is still reported, on purpose: the comment on the check says to reword it, and `design.md` lists the risk. Re-review: confirmed, and the reason is accepted. The case at `guides.test.ts:152-154` cites `code-review F4`; "not ready" matched the old pattern and does not match the new one. The comment at `guides.test.ts:109-112` and the new row in `design.md`, "Risks", are the second option the suggestion offered. The word boundary itself lets two wordings through that the old pattern caught: see F8.

## F5: The records give three different counts for the new tests [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** `deployment-record.md` "What is released"; `design.md` "Summary" and "Components"; `.aidlc/knowledge/decisions/test-flow-log-wording.yaml`
- **Issue:** `design.md` says "One test" in its summary and "Two cases" below. `deployment-record.md` says "Two new tests", and the decision file says "Two cases". The code has two `it` declarations, one of them `it.each` over two guides, so `npm test` reports three new tests among its 202. A reader who compares the count on `main` with the count on the pull request finds three, not two. The deployment record is the one posted with the release.
- **Suggestion:** In `deployment-record.md`, write "Three new tests (two checks, one of them run for each guide)". Correct the same claim in `design.md` and the decision file in the same commit. No test can show this; it is a wording fix in records.
- **Status:** resolved (92864dc) — no test can show it; the fix is wording in records. Re-review: confirmed. `deployment-record.md` now says six new tests, three for the guides and three for the check. That matches the code (two `it.each` over two values each, and two `it`) and the counts: 202 before the fix, 205 on 92864dc. `design.md`, `test-results.md` and the decision file no longer give a different count. The task line in `tasks.md` still says "the two flow-log cases"; it names the two checks the task planned and is left as written.

## F6: Both new decisions are registered as `agent-inferred`, and the design says neither is project-wide [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** `.aidlc/knowledge/decisions/flow-log-wording-in-both-guides.yaml`, `.aidlc/knowledge/decisions/test-flow-log-wording.yaml`
- **Issue:** Rule: the decision register's own convention. The three earlier entries I read (`ci-workflow-guard-test`, `stale-prompt-test-in-copy`, `live-aws-refused-by-name`) name the design they come from in `source:`, for example `source: .aidlc/state/20261227-remove-live-aws/design.md`. The two new entries have `source: agent-inferred`, although both are copied from `design.md`, "Decisions", of this instance. That section also ends "Neither is project-wide", yet both are now in the project-wide register, which later designs read as standing decisions. Nothing else in the project rules is broken: there is no constitution, the lessons digest has no entries, the accessibility and API layers do not apply to a Markdown list item and a test, and the test follows the style guide (2-space indentation, camelCase, the file's existing uppercase constants and criterion-named test titles).
- **Suggestion:** Set `source: .aidlc/state/20261227-correct-tool-docs/design.md` in both files. Then either remove "Neither is project-wide" from `design.md`, or remove the two entries from the register; the first fits better, since the test now binds any later edit of either guide.
- **Status:** resolved (92864dc) — both entries name the design. "Neither is project-wide" stays: `.aidlc/skills/aidlc-design.md` step 7 sends project-wide decisions to `.aidlc/decisions/decision-register.md` and every other one to the knowledge graph, where these are. No test can show it; the fix is in records. Re-review: confirmed, and the reason is accepted. Both files now have `source: .aidlc/state/20261227-correct-tool-docs/design.md`. Step 7 of `.aidlc/skills/aidlc-design.md` reads as the status says, and `.aidlc/decisions/decision-register.md` does not exist in this project, so the first pass was wrong to call `.aidlc/knowledge/decisions/` the project-wide register. Project rules in this pass: there is still no constitution, the lessons digest still has no entries, and the changed test keeps the style guide (2-space indentation, camelCase `denials`).

## F7: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No compliance pack is installed, per the brief, so there is no control to apply and no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open — re-review at ab7eafc: unchanged. The brief again reports no pack installed.

## F8: The word boundary added for F4 lets "never reads" and "never searches" through [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** `tools/src/__tests__/guides.test.ts:115`
- **Issue:** Unconfirmed: no check result shows this; adding `expect(denials("The tool server never reads VPC Flow Logs.")).toHaveLength(1)` to the test and running `npm test` settles it. The fix for F4 changed the end of the denial pattern from `(read|search)` to `(read|search)(able|ed|ing)?\b`. The boundary cannot fall between "read" and "s", or between "search" and "es", so "The tool server never reads VPC Flow Logs." and "`network_search` never searches flow logs." no longer match. Both matched before 92864dc, so the fix made the AC-2 check weaker for these two forms. AC-2 itself still holds today: no file says this. The "Gaps" in `test-results.md` name only wordings with other verbs, such as "flow logs are ignored", not this one.
- **Suggestion:** Allow the two endings: `(read|search)(able|e?s|ed|ing)?\b`. "ready" still does not match. Add the first sentence above as a case that must be reported, citing `code-review F8`. Or mark this `accepted-risk` and add the two forms to the "Gaps" in `test-results.md`.
- **Status:** resolved (01c04be) — the two test cases marked `code-review F8` fail on the code before the fix
