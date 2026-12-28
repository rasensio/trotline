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
- **Status:** accepted-risk: finding such a pair costs about 2^64 hash calls and exact control of both whole lines, times included. The effect is a loud error, not hidden evidence, and longer IDs would make every answer larger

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
