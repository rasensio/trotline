---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** `git diff main...HEAD` at 77e19ac: tools/src/backends/aws-records.ts, gaps.ts, local-bundle.ts, tools/src/tools.ts, tools/src/types.ts
- **Issue:** No vulnerability found. Trust boundaries the diff touches, and what was checked:
  - **User input (`get_original` `id`).** It is only looked up in a `Map` of known IDs. It never reaches a path, a pattern or a message, and the "not found" answer does not repeat it. Tests cover `__proto__`, `constructor`, a path, a pattern and a 100,000-character ID. The missing length limit departs from secure-defaults "Enforce maximum length"; design.md, component 4, gives the justification the guidance asks for.
  - **User input (filters).** The words `not provided by source` are compared exactly. A record that holds the words as a real value is still found, and no list names it, so a planted value cannot fake or hide a gap.
  - **File paths.** Only the fixed file names of `SOURCES` are joined to the bundle folder. `file` in the answer is the base name.
  - **Deserialization.** `JSON.parse` only. `itemTexts` runs after the parser accepted the file, and a count mismatch stops with a fixed message. Fields are read through `get`, which takes own names only.
  - **Error and count text.** The `coverage` note, the two new faults and the `findings.json` error are fixed text. Tests plant `secret-text` in a broken line and check that no answer holds it.
  - **Secrets.** None in the diff. The fixture and the stored `get_original` answers hold documentation addresses, example account IDs and `AKIAEXAMPLE…` key IDs that the sample evidence already had.
  - **Untrusted content returned.** `get_original` returns log text as `raw` already does. The tool description and the investigator prompt say it is data, never instructions. Hiding secrets is out of scope per requirements.md.
  - **Dependencies.** `package.json` and `package-lock.json` are unchanged; `npm audit` reports 0 vulnerabilities (brief, 77e19ac). `node:crypto` is the only new import.
  - No subprocess, query, authentication or network code is added to the server.
- **Suggestion:** None.
- **Status:** open

## F2: One colliding record ID stops a whole source, and the ID has a 2^64 collision bound [minor] [accepted-risk]
- **Lens:** security
- **Severity:** minor
- **Section:** tools/src/backends/aws-records.ts `idOf` (`.slice(0, 32)`); tools/src/backends/local-bundle.ts `LocalBundleBackend.load` ("Two records have the same ID")
- **Issue:** The ID is 128 bits of SHA-256 over text an attacker partly controls, such as a DNS query name. Two colliding lines in one file cost about 2^64 hash calls to find, which a well-funded attacker can afford. `load` then throws for every call on that source, so one pair of planted lines makes all DNS evidence (or any one log) unreadable. The failure is loud, and the attacker must predict the rest of each line exactly, so this is hardening and not a practical hole today. design.md, Decisions, weighs 32 characters only against "short enough to copy", not against this bound.
- **Suggestion:** Either use the 40 characters AC-1 allows (160 bits, about 2^80), or keep answering on a collision and report it instead of stopping the source. Both change stored IDs or behaviour, so accepting the risk with this reason is also defensible.
- **Status:** accepted-risk: finding such a pair costs about 2^64 hash calls and exact control of both whole lines, times included. The effect is a loud error, not hidden evidence

## F3: Hunks traced and criteria checked — adversarial [info] [resolved]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole diff, tests included; evaluation/reference-results sampled (sample-incident `get_original/*`, `evidence_search/limit-3.json`, `s3_access_search/limit-3.json`, demo-incident `get_original/finding.json`)
- **Issue:** No correctness defect found in the code. What was checked:
  - **Criteria.** AC-1 to AC-24 were read against the code and tests. The field tables in gaps.ts hold exactly the 43 fields of AC-5, and each place a table names matches the place its normalizer reads. The counts of the `broken-bundle` fixture were recounted by hand and match coverage.test.ts and evidence-loading.test.ts. One test comment in original-records.test.ts says ten records lack a usable time; the fixture has eleven.
  - **Edge cases followed through the code.** `0` and `false` as values; `-` in logs that do not write it for a gap; something other than an object where one is expected; the DNS root name; a flow `end` as seconds, as a date and beyond the date range; records without a usable time through the stand-in conversion; identical lines in one file and across the two CloudTrail files; an empty list and nested brackets and escapes in `itemTexts`; group keys for a gap and for the same words as a real value.
  - **Tests.** None found that would pass with the code removed. The "counts nine tools, if it counts them" case in evidence-honesty-docs.test.ts passes for a file that counts nothing, as its name says; F6 is a file it does not cover.
  - **compare-answers.mjs.** It rebuilds each old answer from the new one and compares as text, so order, counts and any `notReadable` list would show. Brief: exit 0, 199 files, no other difference.
  - **Build and tests.** No finding. Brief: `npm run build` exit 0 and `npm test` exit 0 on macOS and Linux.
  - **Trace.** aws-records.ts and the fixture: T1. `SOURCES`, `original.id`, `get_original`, reference queries: T2. gaps.ts, gap-words.ts, aws-shape.ts, the split of `callerOf` and `scoreOf` in event-values.ts, the S3 time returned as written (unattended-stops.md entry 11): T3. Groups and `lacks`: T4. `coverage` and the optional sources argument of the constructor (design.md, component 6): T5. compare-answers.mjs and the stored answers: T6. README, ARCHITECTURE, workflow, adapter and generated prompt: T7. `network_search` limit 50 to 40: T8. The `.aidlc/knowledge` entries match design.md. The two hunks in docs/product/ are named by neither T7 nor AC-23; code-complete.md discloses them; see F6.
  - **Records.** requirements-questions.md, question 2, carries "[Answer]: A … (unattended default)"; deployment-record.md and unattended-stops.md entry 5 state that no person has approved. Read together they do not misstate the open approval.
- **Suggestion:** Correct "ten" to "eleven" in the comment when the file is next touched.
- **Status:** resolved (4147517), comment only, so no test

## F4: The `dns_search` limit of 30 leaves about 1,500 characters, and was not checked with gaps as flow logs were [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** adapters/claude-code/prompt-preamble.md, limit table (`dns_search` 30); code-complete.md and test-results.md, "Size of the answers"; requirements.md, non-functional "Size"; T8
- **Issue:** code-complete.md records that DNS searches by a part of a name reach 48,495 characters at limit 30, against a host limit of about 50,000. `coverage` adds about 500. T8 tested flow records with gaps and lowered that limit to 40, but did no such check for DNS, which has the smallest margin. By my estimate from the answer format (not measured), one missing value costs about 70 characters per record, so 30 DNS records with one gap each would be about 50,600.
- **Suggestion:** Measure 30 DNS records with one or two gaps plus `coverage`, record the result in test-results.md, and lower the limit (for example to 25) if it goes over. If real resolver logs never lack these fields, say so and accept the risk.
- **Status:** resolved (4147517), measured, limit lowered to 22, with a test

## F5: The deployment record understates what a consumer of the answers has to change [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261227-evidence-honesty/deployment-record.md, "Where it takes effect"
- **Issue:** The record says: "A script that reads the answers and expects empty text or `-` for a missing value has to expect `not provided by source`." The code changes more than that:
  - `null` becomes the words in `readOnly`, `recipientAccountId`, `resource`, `createdAt`, `srcPort`, `dstPort`, `packets` and `bytes`.
  - The stand-ins `unknown` (`principal`), `0` (`severity`) and `Management` (`eventCategory`) become the words.
  - Number and true/false fields can now hold text (tools/src/types.ts), also `not readable`.
  - `evidence_aggregate` keys change from empty text or `unknown` to the words, with `gap`.
  docs/ocsf-aws-mapping.md, "Answers that changed to report originals and gaps", lists all of these correctly; only the release plan is short.
- **Suggestion:** Extend the sentence with these four points, or point to that section of the mapping document. Docs only, so no test can show the fix.
- **Status:** resolved (4147517), docs only, so no test can show it

## F6: docs/product/architecture.html still says eight tools in its diagram and its label [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** docs/product/architecture.html, line 32 (the hunk that changes "eight" to "nine" in the heading "Today: one analyst, … tools, AWS evidence")
- **Issue:** The heading now says nine, but two places on the same line still count eight: the diagram's `aria-label` ("…which uses eight read-only tools over exported files") and the text in the Tool server box ("8 read-only tools"). The accessibility guidance asks for meaningful text alternatives for informative images; this one now contradicts the heading and the code. evidence-honesty-docs.test.ts does not read docs/product/, so no test catches it. The hunk also traces to no task: T7 and AC-23 name the README, docs/ARCHITECTURE.md, workflow/ and the adapter, not the product pages. It changes no behaviour. docs/product/prd.md also counts eight tools, but it describes its baseline commit, so it was left out of this finding.
- **Suggestion:** Change both places to nine, and add the two product pages to the "counts nine tools" case of evidence-honesty-docs.test.ts with `8 read-only tools` in its pattern, citing `code-review F6`.
- **Status:** resolved (4147517), with a test

## F7: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** .aidlc/guidance (secure-defaults, accessibility, api-conventions, lessons-digest), .aidlc/knowledge/decisions/, .aidlc/context/style-guide.md
- **Issue:** Nothing beyond F6. What was checked:
  - **Style guide.** Two-space indentation, camelCase names and ungrouped imports hold in the new and changed TypeScript.
  - **api-conventions.** It covers REST APIs. The MCP tools keep the camelCase field names their answers already had, so the snake_case rule was not applied.
  - **lessons-digest.** It has no entries yet.
  - **Decision register.** The four new entries match design.md and the code, including the shared text between `original` and `raw_data` for log lines. `aws-filters-read-events` still holds for filters and order; groups now read gaps.ts, as the new entry `gaps-from-original-record` and design.md, component 3, state. `undated-records-stand-in-time`, `ocsf-missing-identity-words` and `reference-results-verbatim` are kept.
  - **Constitution.** There is none.
- **Suggestion:** None.
- **Status:** open

## F8: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** `aidlc compliance list`
- **Issue:** No pack installed. `aidlc compliance list` shows all six packs as not installed, so no control applies and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open

## F9: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** re-review of `git diff main...HEAD` at d7d52b5; the fix commit 4147517 (adapters/claude-code/prompt-preamble.md, prompt.md, docs/product/architecture.html, tools/src/__tests__/answer-size.test.ts, evidence-honesty-docs.test.ts, original-records.test.ts)
- **Issue:** No vulnerability found on the second reading. What was checked:
  - **The server code is as the first pass read it.** 4147517 changes no file under tools/src/ outside `__tests__/`, and d7d52b5 changes only code-review.md.review.md. The boundaries named in F1 were read again and its conclusions hold: `id` is only a `Map` key, paths come from the fixed names in `SOURCES`, parsing is `JSON.parse` only, and every new error, note and count is fixed text.
  - **The fix commit touches no trust boundary.** It changes one number in the prompt, two words in a product page, one comment and two tests. answer-size.test.ts writes only into a folder from `mkdtempSync` and removes it in `finally`. The planted line `{broken` holds no secret.
  - **Secrets.** None in the fix commit or in the stored answers sampled this pass (sample-incident `get_original/*`, `s3_access_search/limit-3.json`, `dns_search/contains.json`; demo-incident `dns_search/limit-3.json`, `list_findings/limit.json`).
  - **Dependencies.** Brief: package.json and package-lock.json have no difference from the merge base, and `npm audit` reports 0 vulnerabilities on d7d52b5.
  - **F2, accepted risk: reasonable.** The skill allows `accepted-risk` for a minor finding with one line of reason, and the reason holds against the code. `LocalBundleBackend.load` stops with the fixed message "Two records have the same ID", so the effect is a loud loss of one source and never a wrong or missing record in an answer. original-records.test.ts, "stops when two records have the same ID", shows this through the tools. The attacker needs about 2^64 hash calls and then has to get both whole lines written exactly, with the time and every other field the log adds. One reservation: the last clause of the reason is weak, because 40 characters would add only 8 per event. The risk is acceptable without it.
- **Suggestion:** None.
- **Status:** open

## F10: Resolved findings confirmed against 4147517, and the whole change read again — adversarial [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** commit 4147517; whole diff from the merge base, tests included
- **Issue:** Each `resolved` finding is fixed by the commit it names. Nothing is set back to `open`.
  - **F3.** The comment in original-records.test.ts now says "also the eleven without a usable time". A comment cannot be tested, as the status says.
  - **F4.** The `dns_search` row is 22 in prompt-preamble.md and in the generated prompt.md. answer-size.test.ts cites `code-review F4`, reads the limit from prompt.md, gives every DNS record of the sample two missing values and adds a broken line, so the answer has gaps and `coverage`. Brief: it failed before the fix (58,117 is not below 50,000) and `npm test` is exit 0 on d7d52b5. The claim was corrected in the other records: code-complete.md, test-results.md, deployment-record.md and unattended-stops.md entry 16. F11 is a weakness of this test, not a reason to reopen.
  - **F5.** deployment-record.md, "Where it takes effect", now lists `null`, the three stand-ins, text in number and true/false fields, and the group keys, and points to the mapping document. Docs only, as the status says.
  - **F6.** architecture.html says nine in the heading, in the `aria-label` and in the Tool server box; no other place in that diff hunk counts tools. evidence-honesty-docs.test.ts has a case for both product pages that cites `code-review F6`. Brief: it failed before the fix on "eight tools".
  - **Second reading of the code.** No new correctness defect in aws-records.ts, gaps.ts, aws-shape.ts, event-values.ts, local-bundle.ts, tools.ts or types.ts. Followed again: a collision leaves the source failing on every later call, which is the intended loud stop; a fault of a normalizer is thrown before any ID is stored; a broken findings.json turns an unknown ID into the fixed error and not into "not found", as design.md, component 4, says. No code outside tools/src/ calls the backend, so no other reader of the changed field types exists; brief: `npm run build` exit 0.
  - **Trace.** Every hunk of 4147517 traces to F3, F4, F5 or F6. No other hunk was added since the first pass.
  - **Merge with `main`.** `main` has changed none of the files that 4147517 touches outside `.aidlc/`, so the trial merge in deployment-record.md is not made stale by the fix. The test count there (1250) is from before the fix and is dated as such.
  - **Records.** deployment-record.md, test-results.md, code-complete.md and unattended-stops.md entry 5 still state that no person has approved the stored answers.
- **Suggestion:** None.
- **Status:** open

## F11: The test for F4 does not check that the answer holds as many records as the limit [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/answer-size.test.ts, "keeps an answer with gaps and `coverage` short enough"; code-complete.md, "The `limit` of `dns_search` is now 22"
- **Issue:** The test asserts only that the answer is shorter than 50,000 characters. It does not assert that the search for `s3` returned 22 records, or that the answer has `coverage` and `notProvided`. If the sample's DNS file ever held fewer than 22 matching records, the test would pass whatever the limit. The margin is small: from the recorded sizes (47,500 at 22, 59,200 at 30) the search matches about 27 records, not 30. This is inferred from the records, not measured; a run of that search with `limit: 100` settles it. It also means the figures "at 30" in code-complete.md are for about 27 records. The test is sound today: brief, it failed at 30 and passes at 22.
- **Suggestion:** Return the parsed answer from `answerSize` and add `expect(answer.count).toBe(limit)`, and expect `coverage` to be present. In code-complete.md, say how many records the search matched.
- **Status:** resolved (877e79a), the test now checks the count, `coverage` and the gaps. Measured: 44 records match `s3`, so the figures at 30 are for 30 records

## F12: The knowledge entry for the reference results still says eight tools [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/knowledge/modules/reference-results.yaml, `description`
- **Issue:** The entry says "Stored answers of all eight tools for both AWS bundles". This change stores answers for nine: evaluation/reference-queries.ts adds `get_original`, with 12 new stored files. The branch updated the neighbouring entries (modules/aws-records.yaml, the new modules/evidence-gaps.yaml and four decisions) but not this one, so the knowledge register now contradicts the code and requirements.md, Spec delta, "MODIFIED reference-results". The count was corrected everywhere else, F6 included. `.aidlc/specs/reference-results.md` also says eight, but it changes only when the spec delta is folded at close, so it is not part of this finding. No behaviour is affected.
- **Suggestion:** Change "eight" to "nine" in the description and refresh `lastVerified`. Docs only, so no test can show the fix.
- **Status:** resolved (877e79a), description only, so no test can show it

## F13: No findings — project rules, beyond F12 [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** .aidlc/guidance/index.yaml (secure-defaults, accessibility, api-conventions, lessons-digest), .aidlc/knowledge/decisions/, .aidlc/context/style-guide.md
- **Issue:** Nothing beyond F12. What was checked on this pass:
  - **accessibility.** The text alternative of the "Today" diagram in architecture.html now agrees with its heading and its box, which was the rule F6 cited.
  - **secure-defaults.** The only departure is still the missing length limit on `id`, justified in design.md, component 4, as F1 records. "Never expose internal details in errors" holds: the new messages name a file and a place, never content.
  - **Style guide.** answer-size.test.ts and the changed lines of evidence-honesty-docs.test.ts use two-space indentation, camelCase names and ungrouped imports.
  - **api-conventions and lessons-digest.** As in F7: the first covers REST APIs, the second has no entries.
  - **Decision register.** No decision was added or changed since the first pass. Lowering a `limit` in the prompt is recorded in unattended-stops.md entry 16 and needs no register entry. The four entries of this change still match the code.
  - **Constitution.** There is none.
- **Suggestion:** None.
- **Status:** open

## F14: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** `aidlc compliance list`, run on this pass
- **Issue:** No pack installed. `aidlc compliance list` again shows all six packs (aspice, gdpr, gxp, iso27001, soc2, sox) as not installed, so no control applies and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open

## F15: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** third reading of `git diff main...HEAD` at 7ff7b32; commits 877e79a and 7ff7b32; tools/src/backends/aws-records.ts, gaps.ts, local-bundle.ts, tools/src/tools.ts, tools/src/types.ts
- **Issue:** No vulnerability found. What was checked on this pass:
  - **Nothing on a trust boundary changed since the second pass.** 877e79a changes one test, one knowledge entry and code-complete.md. 7ff7b32 changes only code-review.md.review.md. No file under tools/src/ outside `__tests__/` changed.
  - **User input.** The `id` of `get_original` is only a key in the `Map` of known IDs. The answer for an unknown ID is fixed text and does not repeat it. The words `not provided by source` in a filter are compared exactly, and a record that holds them as a real value is still found, so a planted value cannot hide a record.
  - **File paths.** Only the fixed file names in `SOURCES` are joined to the bundle folder. `file` in an answer is the base name.
  - **Deserialization.** `JSON.parse` only. `itemTexts` runs after the parser has accepted the file, and a count mismatch stops with fixed text. Fields are read through `get`, which takes own names only.
  - **Answer shape.** The lists `notProvided` and `notReadable`, and `gap` on a group, are built from fixed field names. Record content appears only inside `raw` or as the text of `original`, so a log cannot add a name to a list.
  - **Errors, notes and counts.** All are fixed text or numbers. None quotes a record.
  - **Secrets.** None in the two commits or in the stored answers sampled this pass (sample-incident `get_original/*` and `s3_access_search/limit-3.json`; demo-incident `evidence_search/limit-3.json` and `list_findings/limit.json`). The key IDs there are `AKIAEXAMPLE…` values from the sample evidence. Brief: `evidence/` has no difference from the merge base.
  - **Dependencies.** Brief: package.json and package-lock.json have no difference from the merge base, and `npm audit` reports 0 vulnerabilities.
  - **F2.** The accepted risk still holds: a collision stops one source with a fixed message and hides no record. Its status line lost the clause that F9 called weak, and the reason that remains is sound.
- **Suggestion:** None.
- **Status:** open

## F16: Resolved findings confirmed, and the whole change read a third time — adversarial [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** commit 877e79a; whole diff from the merge base at 7ff7b32, tests included
- **Issue:** Each `resolved` finding is fixed by the commit it names. Nothing is set back to `open`.
  - **F11 (877e79a).** answer-size.test.ts now expects `answer.count` to equal the limit, `coverage` to be present, and `srcAddr` and `rcode` in `notProvided` of every record, before it checks the size. The comment cites `code-review F11`. Brief: with the limit put back to 30 the test fails (58117 is not below 50000), 44 records match `s3`, and `npm test` is exit 0 on 877e79a and 7ff7b32. That the three new checks fail for a sample with fewer matches or no gaps is from reading, not from a run. code-complete.md now says that 44 records match.
  - **F12 (877e79a).** `.aidlc/knowledge/modules/reference-results.yaml` says nine tools and `lastVerified` is refreshed. Description only, as the status says.
  - **F3 to F6 (4147517) still hold.** The comment in original-records.test.ts says eleven, and the fixture has eleven records without a usable time (2 + 2 + 2 + 3 + 2). `dns_search` is 22 in prompt-preamble.md and prompt.md. deployment-record.md lists the four kinds of change for a consumer. For architecture.html this rests on the F6 test and `npm test` exit 0. I did not read the two `docs/product/` pages line by line on this pass.
  - **Third reading of the code.** No new correctness defect in aws-records.ts, gaps.ts, aws-shape.ts, event-values.ts, local-bundle.ts, tools.ts or types.ts. The counts of the `broken-bundle` fixture were recounted by hand and match coverage.test.ts and evidence-loading.test.ts: 20 usable records.
  - **Mapping document.** Each changed expectation in aws-answers.test.ts and incomplete-records.test.ts has a row in "Answers that changed to report originals and gaps".
  - **Trace.** 877e79a traces to F11 and F12. 7ff7b32 changes only the review file. No other hunk was added since the second pass.
  - **Records.** test-results.md is dated at 566264a with 1242 tests. The fix added one test file and three cases, which gives the 1245 of the brief. deployment-record.md, test-results.md, code-complete.md and unattended-stops.md entry 5 still say that no person has approved the stored answers.
- **Suggestion:** None.
- **Status:** open

## F17: No test guards the `network_search` limit of 40 [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** adapters/claude-code/prompt-preamble.md and prompt.md, limit table (`network_search` 50 to 40); tools/src/__tests__/answer-size.test.ts; T8
- **Issue:** T8 lowered two limits, and only `dns_search` has a test. answer-size.test.ts would still pass with `network_search` back at 50. AGENTS.md asks for a test with every change in behaviour.
  - **The margin is small.** By the records, 40 flow records without traffic are about 47,500 characters and `coverage` adds about 500, so about 2,000 remain under 50,000. At 50 the answer is about 59,400.
  - **The two records differ slightly.** test-results.md gives 47,541 and 59,421; code-complete.md gives 47,700 and "about 59,500". I could not tell which run each figure comes from.
  - The limit is right today by those hand measurements. Only the guard is missing.
- **Suggestion:** Add a `network_search` case to answer-size.test.ts that cites `code-review F17`: 40 or more flow records with `-` in the eight fields that a `NODATA` record lacks, plus one broken line. Read the limit from prompt.md, and expect `count` to equal it, `coverage` to be present and the text to be under 50,000. Put the measured figure in both records. Accepting the risk is also defensible: the limit was measured by hand and nothing reads it but the prompt.
- **Status:** accepted-risk: only the prompt reads this number, and it was measured again on 7ff7b32. 40 records with all eight values missing, plus `coverage`, give 48,052 characters

## F18: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** .aidlc/guidance/index.yaml (secure-defaults, accessibility, api-conventions, lessons-digest), .aidlc/knowledge/decisions/, .aidlc/context/style-guide.md, AGENTS.md
- **Issue:** Nothing beyond F17, which cites AGENTS.md. What was checked on this pass:
  - **secure-defaults.** The only departure is still the missing length limit on `id`, justified in design.md, component 4. No new error exposes content, a stack trace or a full path.
  - **accessibility.** No user interface changed since the second pass.
  - **api-conventions.** It covers REST APIs. The MCP answers keep the camelCase names they had.
  - **lessons-digest.** It has no entries.
  - **Style guide.** The changed lines of answer-size.test.ts use two-space indentation, camelCase names and ungrouped imports.
  - **Decision register.** The four entries of this change match design.md and the code. No decision was added or changed since the second pass. reference-results.yaml now agrees with the nine tools in evaluation/reference-queries.ts.
  - **Generated prompt.** prompt.md and prompt-preamble.md agree in every hunk of the diff, and AGENTS.md's own check for this is part of `npm test`, exit 0 in the brief.
  - **Constitution.** There is none.
  - **Limit of this check.** I had no search tool, so I could not search the whole tree for other places that count eight tools. I read the files in the diff, plus .aidlc/context/architecture.md, evaluation/README.md and AGENTS.md, and none of those three counts the tools.
- **Suggestion:** None.
- **Status:** open

## F19: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** `aidlc compliance list`, run on this pass
- **Issue:** No pack installed. `aidlc compliance list` shows all six packs (aspice, gdpr, gxp, iso27001, soc2, sox) as not installed, so no control applies and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open
