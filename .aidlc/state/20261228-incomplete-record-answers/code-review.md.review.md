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
- **Status:** resolved (a9870f4)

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
