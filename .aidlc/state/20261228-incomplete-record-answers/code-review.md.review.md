---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** `git diff main...HEAD` (head 8438eaf), all 28 files
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`; nothing to report. Trust boundaries the diff touches:
  - **File paths:** the fixture path is built from the test file's own location (`incomplete-records.test.ts:24-25`). The last block writes one file into a folder from `mkdtempSync` under the system temporary folder and removes that folder afterwards (`:417-425`). No path comes from input.
  - **Deserialization:** `JSON.parse` reads only the committed fixture files and the tool's own answers.
  - **Subprocess, query construction, network:** none. Client and server are joined by `InMemoryTransport` in one process.
  - **Authentication and authorization:** none added or changed.
  - **Secrets:** none. The only string shaped like an access key ID is the 11-character placeholder in `fixtures/incomplete-bundle/cloudtrail-mgmt.jsonl` (lines 1, 2, 4 to 8), too short to be a real one. There is no secret key, token or password.
  - **Fixture identifiers:** addresses are in the documentation ranges, the account is `111122223333`, the domain is `example.com`. The records built in the test file (`:389-411`) use the same values.
  - **Fixture text:** contains no instructions.
  - **Dependencies:** none added; `package.json` and `package-lock.json` do not change. `npm audit` on a637f87 reports 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F2: The "other CloudTrail fallbacks" block traces to no task and no criterion [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/incomplete-records.test.ts:386-440 (`describe("today's answers: other CloudTrail fallbacks")`), and the imports it needs at :14-15 (`mkdtempSync`, `rmSync`, `writeFileSync`, `tmpdir`); added in 96b6231
- **Issue:** The eight tests in this block trace to nothing in `tasks.md` (T1 to T4) and to none of AC-1 to AC-14. They add tests only and change no tool, so this is not a behaviour change. `unattended-stops.md` entry 8 records them as a deviation, and `test-results.md` ("Found and fixed") gives the reason: the "Tests that can fail" requirement. Four things are still out of step with the records:
  - **`tasks.md` has no line for the block,** and the "Today's answers" table in `design.md` does not hold its eight answers.
  - **The test names cite no criterion and no tool** (for example "the principal of the only-user-name caller"). `design.md` says test names hold `20261228-incomplete-record-answers/AC-<n>`, the tool and the filter. Every other describe block has a comment line citing its criteria; this one has none, although the commit subject says "cite the criteria".
  - **The note at the top of the file cannot be followed for these answers.** It allows an answer to change only when `docs/ocsf-aws-mapping.md` lists the difference. That table lists none of the eight (principal from `userName`, the session issuer, `principalId` or `type`; an empty `eventTime` and `userAgent`; `eventCategory` defaulting to `Management`). The missing-port test says so in a comment at :320; this block does not.
  - **Nothing hands the eight answers to `20261227-aws-normalizers`.** `requirements.md`, "Out of scope", does that for the missing port only.
- **Suggestion:** Keep the tests. Add a comment above the block naming what it traces to (`requirements.md`, "Tests that can fail", and `unattended-stops.md` entry 8) and saying that the mapping document does not list these answers. Name `evidence_search` in the test names. Add a task line or a note under `tasks.md`, and add the eight answers beside the missing port in the hand-over to `20261227-aws-normalizers`. A wording-only change; no test can show it.
- **Status:** resolved (a9870f4). Wording and names only; no test can show it.

## F3: The test for text across a missing event name passes whatever stands in for the name [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/incomplete-records.test.ts:254 (`contains: " arn:aws:iam::111122223333:user/robin"`); `design.md`, "Text that spans two values (AC-9)"
- **Issue:** `matches` in `tools/src/backends/local-bundle.ts:128` searches `eventName principal userAgent sourceIPAddress`, joined with spaces. For `no-name-region-service-address` that text starts with a space, and the test looks for a space followed by the caller's ARN. The same text matches when anything at all stands in place of the missing name, because the space before the ARN is still there. The test fails only if the separator itself disappears. So it does not state that a missing name is empty in `contains`.
  - AC-9 is still met for CloudTrail: `listbuckets unknown example-agent` (:253) spans the missing caller.
  - The exact words `not provided by source` are caught by :255, and `unknown` by :233. Any other stand-in text for a missing name is not caught by a `contains` test.
  - The missing `sourceIPAddress` is the last joined value, so no `contains` test shows it either. A substring search cannot show an empty value at either end of the joined text.
- **Suggestion:** Show a missing value between two present ones, as the findings test does with two spaces (:356). For example, add an event without `userAgent` to the fixture and search for the caller's ARN, two spaces and the address. Or correct the claim in `design.md` and the comment at :251 to say what the test at :254 shows: that the separator stays.
- **Status:** resolved (a9870f4)

## F4: No test states what a DNS record without a query name answers [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/incomplete-records.test.ts:344-347; fixtures/incomplete-bundle/dns-queries.jsonl line 2 (`i-no-name`); requirements.md AC-1 ("so that a test shows the effect of that gap alone")
- **Issue:** `i-no-name` appears in four tests: the three for AC-13, where its gap plays no part, and `contains: "not provided by source"`, which expects nothing. No test states today's answer for the gap itself. `normalizeDns` turns the missing name into an empty text (`local-bundle.ts:330`), so `dns_search` with `contains: "example.com"` leaves the record out, and it is returned with `queryName: ""`. Neither is asserted, because `ids` reads only `raw`. If that fallback were changed to any text other than those three words, all 529 tests would still pass. `test-results.md` says as much: the DNS fallbacks were not broken on purpose. The differences table row for `contains` names `dns_search` and says a missing value is empty.
- **Suggestion:** Add one row to the table at :317: `dns_search` with `contains: "example.com"` returns `i-complete` and `i-unreadable-time`, without `i-no-name`. To pin the empty text as well, also assert that the returned `queryName` of `i-no-name` is `""`.
- **Status:** resolved (a9870f4, 449c098). The tests are in the first commit; the second adds the citation.

## F5: Linux with Node 22 has no check result in this pass [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** requirements.md, "Non-functional requirements", Compatibility; test-results.md, "Results"; deployment-record.md, "Checklist"
- **Issue:** Unconfirmed: the brief carries no Linux result for this pass. `test-results.md` records a pass in a `node:22-bookworm` container (Node 22.24.0, 529 tests in 19 files) during the testing phase. `git diff a637f87 8438eaf` shows that only `deployment-record.md` and `unattended-stops.md` changed since, both under `.aidlc/state/`, so that run covers the same code. `npm run build` and `npm test` in that container settle it; the "Build and test" check on the pull request will also show it. The macOS results this review rests on: `npm run build`, a637f87, exit 0; `npm test`, a637f87, exit 0, 19 files, 529 tests.
- **Suggestion:** None needed before the pull request. Step 2 of the release plan already waits for "Build and test".
- **Status:** open

## F6: No findings — adversarial, the rest of the lens [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** tools/src/__tests__/incomplete-records.test.ts; tools/src/__tests__/fixtures/incomplete-bundle/; the instance records
- **Issue:** Beyond F2 to F5, nothing to report. What was checked:
  - **Each criterion against the code.** AC-1 to AC-13 each have tests whose expected answers follow from `local-bundle.ts`, `tools.ts` and `time-window.ts` as read: the `unknown` principal, the empty grouping keys, `readOnly` absent kept for both values, `errorsOnly` reading only `errorCode`, `-` as address and key, the port searched as the text `null` and `443`, findings sorted by score before `limit`, `createdAt` `null`, and an unreadable time dropped only with `since` or `until`.
  - **AC-9's six tools** for `not provided by source` are all there, and `principal` too.
  - **AC-14.** Outside `.aidlc/`, `git diff main...HEAD --stat` lists the five fixture files and the test file, and nothing under `evidence/`, `evaluation/`, `docs/` or `tools/src/` outside `__tests__/`.
  - **Tests that would pass with the code removed.** The findings fixture puts the lower score first in each level, so sorting by level, cutting before sorting, or filtering by level each fail a test. The CloudTrail events each have their own name, so the `evidence_aggregate` rows show which events were counted. The rows that expect nothing are negative by design and guard a stand-in text; F3 and F4 name where that is not enough.
  - **Hunk tracing.** The fixture, the note and the fixture tests trace to T1; the CloudTrail block to T2; the log and findings blocks to T3. The six files under `.aidlc/knowledge/` and the files under `.aidlc/state/` are lifecycle records. The one untraced block is F2.
  - **Claims in the records.** `code-complete.md` gives 69 tests in the file and 521 in all, which was right at 6c53063; the block in F2 adds eight, giving the 77 and 529 that `test-results.md` and `deployment-record.md` state. The line references in `requirements.md` (`local-bundle.ts:60`, `docs/ocsf-aws-mapping.md:542`) are correct. The count "45 of 47" breakages in `test-results.md` cannot be checked from the files.
- **Suggestion:** None.
- **Status:** open

## F7: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** .aidlc/context/style-guide.md; .aidlc/guidance/secure-defaults.md, accessibility.md, api-conventions.md, lessons-digest.md
- **Issue:** Nothing to report.
  - **Style guide:** the test file uses 2-space indentation, camelCase names with upper-case constants as `local-bundle.ts` and `tools.ts` already do, and ungrouped imports. It uses Vitest, as the guide names.
  - **Accessibility and API conventions:** neither applies. The change has no user interface and no REST endpoint.
  - **Lessons digest:** it has no entries yet.
  - **Constitution:** `.aidlc/context/constitution.md` does not exist.
  - **Decision register:** none found; `.aidlc/context/decisions.md` does not exist and the brief names no other. `design.md` says no decision here is project-wide. The two files under `.aidlc/knowledge/decisions/` restate two design decisions for this test file only.
  - **Lint:** not run; the project has no lint command.
- **Suggestion:** None.
- **Status:** open

## F8: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance
- **Issue:** No pack installed. The brief reports that `aidlc compliance list` shows none, so no compliance check was run, no control applies, and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open

## F9: No findings — security, re-review [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** `git diff main...HEAD` (head 7c109d2), read again in full; the fix commit a9870f4
- **Issue:** Checked again against `.aidlc/guidance/secure-defaults.md`; nothing to report. What F1 says still holds at this head. What a9870f4 changes at the trust boundaries:
  - **File paths:** unchanged. The temporary folder still comes from `mkdtempSync` (`incomplete-records.test.ts:433`), and no path comes from input. F10 names a case where the folder is left behind; it holds made-up records only, so that is not a security matter.
  - **Deserialization:** the new `callOther` (`:427-430`) parses only the tool's own answer.
  - **Subprocess, query construction, network, authentication:** none added. The second client stays open until `afterAll`, in the same process.
  - **Secrets:** none added. The new search text at `:459` is built from the example role ARN and a documentation address.
  - **Dependencies:** unchanged since a637f87, where `npm audit` reported 0 vulnerabilities.
  - **Other files:** the `.aidlc/knowledge/` files carry the author's name, as the git history does; no credential.
- **Suggestion:** None.
- **Status:** open

## F10: A failed setup of the last block now leaves its temporary folder behind [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/incomplete-records.test.ts:439-442 (`afterAll` of "today's answers: other CloudTrail fallbacks"), changed in a9870f4
- **Issue:** `afterAll` now calls `await other.close()` before `rmSync(dir, ...)`. When `connect(dir)` rejects in `beforeAll` (`:435`), `other` is still undefined, `other.close()` throws, and `rmSync` never runs. The folder made at `:433` then stays in the system temporary folder. Before a9870f4, `afterAll` only removed the folder, so it was removed in this case too. The effect is small: it happens only when the run already fails, and the folder holds one file of made-up records. Unconfirmed: that Vitest runs `afterAll` after a failed `beforeAll`; no check result shows it, and a run with `connect` made to throw settles it.
- **Suggestion:** Remove the folder whatever happens to the client: `await other?.close()`, or put `rmSync` in a `finally`. No test can reasonably show it; `accepted-risk` is also fair for a leftover of this size.
- **Status:** resolved (449c098). No lasting test: it needs a setup that fails. In a temporary copy where `connect` was made to throw, the folder was removed.

## F11: The coverage table in test-results.md leaves out the block that now holds two AC-9 tests [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261228-incomplete-record-answers/test-results.md, "Coverage", row "AC-9, AC-13"
- **Issue:** The row says AC-9 is covered in "the CloudTrail and log blocks, and AC-9 also the findings block". Since a9870f4, two AC-9 tests are in a fourth block, "today's answers: other CloudTrail fallbacks" (`incomplete-records.test.ts:461-469`). They are the only tests that show a missing value is empty between two present ones. a9870f4 added "After the review" to the same file but did not correct this row. Step 4 of the review skill asks a fix to correct every copy of a claim it changes. The "Results" row with 529 tests is not part of this finding: it reports the testing phase, and "After the review" gives 533.
- **Suggestion:** Add the fourth block to that row. Docs only; no test can show it.
- **Status:** resolved (449c098). Docs only; no test can show it.

## F12: No findings — adversarial, the rest of the lens, re-review [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** `git diff main...HEAD` (head 7c109d2); a9870f4; the instance records
- **Issue:** Beyond F4, F10 and F11, nothing to report. What was checked:
  - **F2 against a9870f4: holds.** The comment at `:394-397` names "Tests that can fail" and entry 8 of `unattended-stops.md`, and says the mapping document does not list these answers. The eight test names now name `evidence_search` (`:446`, `:454`). `tasks.md` has the note after T4. `design.md` has the table of the eight answers. `requirements.md`, "Out of scope", hands them to `20261227-aws-normalizers`. The status line says why no test can show it.
  - **F3 against a9870f4: holds.** The comment at `:458` cites `code-review F3`. The `no-user-agent` event is searched as `listusers <ARN>  198.51.100.10` (`local-bundle.ts:128`), and the tests at `:461-469` look for the ARN, two spaces and the address. Any text in place of the missing user agent breaks the match, and every other built event has `example-agent` between the two. The brief's breakage result agrees: the `userAgent` fallback changed to "none" failed 3 tests. `design.md` and the comment at `:251-252` now say that the older test shows only the separator.
  - **F4 against a9870f4:** the tests are there and correct, with no citation; see the block. The `contains: "example.com"` row alone passes with almost any stand-in text, so the `queryName` test at `:354-358` is the one that pins the empty text. The breakage result (1 failure) matches that.
  - **F5:** this pass has the Linux result it lacked: `npm run build` and `npm test` in a `node:22-bookworm` container, 19 files, 533 tests passed. The block is left as written.
  - **The whole change, again.** The expected answers of all five describe blocks still follow from `local-bundle.ts`, `tools.ts` and `time-window.ts`. Flow times `1787918400` to `1787918520` are 12:00 to 12:02 UTC on 2026-08-28, inside both time filters.
  - **Counts.** The test file has 81 tests (8, 31, 24, 8 and 10 by block), four more than the 77 before a9870f4, so 529 becomes the 533 that `test-results.md` and `deployment-record.md` state.
  - **Hunk tracing of a9870f4.** The two DNS tests trace to F4 and AC-9. The two user-agent tests, `callOther` and the client kept open trace to F3 and AC-9. The comment and name changes trace to F2. Outside `.aidlc/`, the change is still the five fixture files and the test file (AC-14). `git diff a9870f4 7c109d2 --stat` lists only `code-review.md.review.md`.
  - **Check results this pass rests on.** `npm run build`, exit 0, and `npm test`, 19 files and 533 tests passed, on macOS with Node 24.15.0. The brief says they ran on the working tree just before it was committed as a9870f4, not on the commit; that the two were identical cannot be confirmed from the files. `callOther` does not check `isError` as `call` does; a tool error still fails the test, in `JSON.parse`, with a less clear message.
- **Suggestion:** None.
- **Status:** open

## F13: No findings — project rules, re-review [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** .aidlc/context/style-guide.md; .aidlc/guidance/secure-defaults.md, accessibility.md, api-conventions.md, lessons-digest.md
- **Issue:** Nothing to report. The lines a9870f4 adds use 2-space indentation and camelCase names (`callOther`, `acrossUserAgent`), and add no import. Accessibility and API conventions still do not apply. The lessons digest has no entries. `.aidlc/context/constitution.md` and `.aidlc/context/decisions.md` do not exist. Lint was not run; the project has no lint command.
- **Suggestion:** None.
- **Status:** open

## F14: No findings — compliance, re-review [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance
- **Issue:** No pack installed. `aidlc compliance list`, run in this pass, shows all six packs as "not installed". No check was run, no control applies, and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open

## F15: No findings — security, third pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** `git diff main...HEAD` (head e29f065), read again in full; the fix commit 449c098
- **Issue:** Checked again against `.aidlc/guidance/secure-defaults.md`; nothing to report. What F1 and F9 say still holds at this head. What 449c098 changes at the trust boundaries:
  - **File paths:** the temporary folder still comes from `mkdtempSync` (`incomplete-records.test.ts:435`) and is removed in `afterAll` (`:441-445`), now also when no client was made. No path comes from input.
  - **Deserialization, subprocess, query construction, network, authentication:** nothing added. The commit changes a type, an optional call, and three comments in the test file, and one table row in `test-results.md`.
  - **Secrets:** none added. The fixture and the built records hold the same placeholder values as before.
  - **Dependencies:** `package.json` and `package-lock.json` do not change in `git diff main...HEAD`. `npm audit` on e29f065 reports 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F16: No findings — adversarial, third pass [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** `git diff main...HEAD` (head e29f065); the fix commits a9870f4 and 449c098; the instance records
- **Issue:** Nothing new to report, and no resolved finding is reopened. What was checked:
  - **F2 (a9870f4): holds.** The comment at `incomplete-records.test.ts:396-399` names what the block traces to and says the mapping document does not list these answers. The test names at `:449` and `:457` name `evidence_search`. `tasks.md` has the note after T4, `design.md` the table of the eight answers, and `requirements.md`, "Out of scope", the hand-over. Wording only; the status line says why no test can show it.
  - **F3 (a9870f4): holds.** The tests at `:464-472` cite `code-review F3` (`:461`) and search for the role ARN, two spaces and the address. With `matches` (`local-bundle.ts:128`) only the `no-user-agent` event has nothing between the two; every other built event has `example-agent` there.
  - **F4 (a9870f4, 449c098): holds.** The row at `:347` and the test at `:356-360` are there, and both now cite `code-review F4` (`:346`, `:355`). The `queryName` test is the one that pins the empty text of `normalizeDns` (`local-bundle.ts:330`).
  - **F10 (449c098): holds.** `afterAll` at `:441-445` calls `other?.close()` and then `rmSync`, so a missing client no longer stops the removal. The status line gives the reason for no lasting test. The brief's result confirms both points left unconfirmed in the block: with `connect(dir)` replaced by a throw in a temporary copy, Vitest reported "setup fails", 71 passed and 10 skipped, no TypeError, and no `incomplete-records-*` folder was left. The 10 skipped tests are the 10 of that block.
  - **F11 (449c098): holds.** The row "AC-9, AC-13" of `test-results.md`, "Coverage", now names the fourth block. Docs only.
  - **F5:** this pass has a Linux result on the head commit; see the check results below.
  - **The whole change, again.** The expected answers of all five describe blocks follow from `local-bundle.ts`, `tools.ts` and `time-window.ts` as read at this head: sorting by `eventTime` puts `unreadable-time` last, `num("-")` gives the `null` port, findings are sorted by score before `limit`, and `inWindow` drops an unreadable time only with a bound. AC-1 to AC-13 each have their tests; the six tools and `principal` are covered for `not provided by source`. The differences table in `docs/ocsf-aws-mapping.md` (`:542-559`) has a test for each of its twelve rows, as the coverage table in `requirements.md` says.
  - **Counts.** The test file has 81 tests (8, 31, 24, 8 and 10 by block). 449c098 adds none, so the 533 in `test-results.md` and `deployment-record.md` stands.
  - **Hunk tracing.** 449c098: the two comments trace to F4, the `Client | undefined` type, the `other!` in `callOther` and the `afterAll` change to F10, the table row to F11. `git diff 449c098 e29f065 --stat` lists only `code-review.md.review.md`. Outside `.aidlc/`, the change is still the five fixture files and the test file (AC-14).
  - **Small remains in `afterAll`, not findings.** If `other.close()` itself rejects, `rmSync` is skipped, because it is not in a `finally`. If `mkdtempSync` throws, `dir` is undefined and `rmSync` throws a second error. Both need a run that already fails, and the first leaves one file of made-up records.
  - **Check results this pass rests on, all on e29f065 with a clean tree.** `npm run build`, macOS, Node 24.15.0, exit 0. `npm test`, same machine, 19 files and 533 tests passed. The same two commands in a `node:22-bookworm` container (Node v22.24.0), from `git archive HEAD`: build exit 0, 19 files and 533 tests passed. The count "45 of 47" breakages in `test-results.md` still cannot be checked from the files.
- **Suggestion:** None.
- **Status:** open

## F17: No findings — project rules, third pass [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** .aidlc/context/style-guide.md; .aidlc/guidance/secure-defaults.md, accessibility.md, api-conventions.md, lessons-digest.md
- **Issue:** Nothing to report. The lines 449c098 changes keep 2-space indentation, camelCase names and ungrouped imports, and add no import. Accessibility and API conventions do not apply: there is no user interface and no REST endpoint. The lessons digest has no entries. `.aidlc/context/constitution.md` and `.aidlc/context/decisions.md` do not exist, as read in this pass. Lint was not run; the project has no lint command.
- **Suggestion:** None.
- **Status:** open

## F18: No findings — compliance, third pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance
- **Issue:** No pack installed. `aidlc compliance list`, run in this pass, shows all six packs (aspice, gdpr, gxp, iso27001, soc2, sox) as "not installed". No check was run, no control applies, and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open
