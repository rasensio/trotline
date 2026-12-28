---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** `git diff main...HEAD` at 15ce668, all of `tools/src/aws/`, `tools/src/backends/`, `tools/src/tools.ts`, `tools/src/time-window.ts`
- **Issue:** Nothing to report. Trust boundaries the diff touches, each checked against `secure-defaults.md`:
  - **Log content (deserialization).** Every value is read through `get` (own properties only), `text`, `number` and the like in `tools/src/aws/fields.ts`. Lookups by record text use `Map`/`Set` (`USER_CALLS`, `RESULTS`, `MONTHS`, `METHODS`), never a plain object. The old `months[m[2]]` object lookup is gone.
  - **Errors.** Reasons are fixed text. `fault()` and the `findings.json` error in `aws-records.ts` name only `basename(path)` and a line or item number; parser messages are dropped. `aws-answers.test.ts` checks that neither quotes the record.
  - **Tool arguments.** `list_findings` passes zod-validated arguments on. `GROUP_KEYS[mode]` in `local-bundle.ts` is indexed only by the zod enum in `tools.ts:98`.
  - **File paths.** Unchanged: the bundle root joined with fixed file names.
  - **Regular expressions.** The ARN, S3 time, trailing-dot and trailing-hyphen patterns are linear.
  - **Secrets, authentication, subprocess, queries, network.** None added. `node:net` is imported for `isIP` only; `ocsf-isolation.test.ts` pins the `node:` imports. No secret is in the diff. `npm audit` reports 0 vulnerabilities and no package was added.
  - Not confirmed by execution: the reviewer shell refused node, so this rests on reading the code and on the brief's results (`npm run build` exit 0, `npm test` exit 0, commit 15ce668).
- **Suggestion:** None.
- **Status:** open

## F2: The source read of an S3 copy becomes Write [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/aws/s3-access.ts:55-70 (`METHODS`, `readActivity`); docs/ocsf-aws-mapping.md, "What `activity_id` says", S3 access logs
- **Issue:** `readActivity` takes the second part of the operation as the method, and `COPY` is Write (5). S3 logs a copy twice: `REST.COPY.OBJECT` for the destination, and `REST.COPY.OBJECT_GET` for the read of the source object. The second one gets `activity_id` 5, so the event says the source object was written when it was only read. In an exfiltration case that inverts the meaning for the victim bucket. The mapping document states the rule as built, so AC-3 holds literally, and no tool returns events yet, so no answer changes. This is the named risk "a valid event says the wrong thing". Confirmed by reading the code; `aws-s3-access.test.ts` covers only `REST.COPY.OBJECT`. The existence of `REST.COPY.OBJECT_GET` is from the S3 server access log documentation, not from the samples.
- **Suggestion:** Add `REST.COPY.OBJECT_GET` (and `REST.COPY.PART_GET`, if AWS lists it) to `OPERATIONS` as Read (1), with a row in the mapping document and a test case. Or mark it `accepted-risk` until Stage 2 returns events.
- **Status:** resolved (68296b2)

## F3: A record without a time keeps an event with more invented values than the comment says [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/backends/aws-records.ts:19-29 (`LoadedRecord`), :62-76 (`loadRecord`)
- **Issue:** For a record without a usable time, the loader converts a copy with `1970-01-01T00:00:00Z` and keeps that event. The comment on `LoadedRecord.event` warns only about `event.time`. The kept event also holds:
  - `metadata.original_time` set to the stand-in;
  - `raw_data` that is the re-serialized copy with the stand-in time, not the original line;
  - `query_time` or `start_time` of 0;
  - for a finding, `finding_info.created_time: 0`, with `finding_info.created_time` absent from `missing`.

  No answer uses these today: `aws-shape.ts` reads `timeText` and `raw`. But the mapping document says such a record "cannot become an event" and "has no substitute", and Stage 2 and `20261227-evidence-honesty` will read `event` directly. Confirmed by reading `loadRecord` and `withStandInTime`.
- **Suggestion:** Widen the comment to name every stand-in field, or carry an explicit flag on `LoadedRecord` so later code cannot return such an event by accident. A docs-only fix is enough for this instance.
- **Status:** resolved (68296b2) — a comment only, so no test can show it

## F4: The mapping document leaves out three things the code does [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** docs/ocsf-aws-mapping.md: "Fields returned by …" tables, "How values are read", "DNS Activity (4003)"
- **Issue:** Three behaviours are in the code and in `unattended-stops.md` or `design.md`, but not in the document that AC-3 and AC-8 point to:
  - **Where the returned time and the order come from.** The rows for `events[].eventTime`, `records[].queryTimestamp`, `records[].start` and `records[].time` give `time`. The answers actually return `metadata.original_time` (`aws-records.ts:71`, `aws-shape.ts`), and CloudTrail events are ordered by that text (`local-bundle.ts:108`). The design's filter table says so; the mapping document does not.
  - **The DNS root name.** `query_name: "."` becomes `query.hostname: ""` and is not listed as missing (`dns.ts:86`, tested in `aws-dns.test.ts`). The document says only that a missing name becomes `not provided by source`. Entry 12 of `unattended-stops.md` records the choice.
  - **An IPv6 address with a zone** is not an address and goes to `svc_name` or `name` (`fields.ts:74`). "Addresses" does not say so.
- **Suggestion:** Add `metadata.original_time` to the four rows with a note that the text is returned as written and that CloudTrail order uses it; add one sentence each for the root name and the zone. Docs-only, so no test can show the fix beyond the existing table checks.
- **Status:** resolved (68296b2) — documentation only, so no test can show it

## F5: The proof that the list of changed answers is complete cannot be repeated [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261227-aws-normalizers/test-results.md, "Old build against new build"; code-complete.md, "What was checked"
- **Issue:** AC-16 needs every changed answer listed. The evidence is a comparison of the old and new builds (135,010 queries) whose script "is not in the repository". It varied one value at a time, and one example per group was read. The requirements name this as a risk: earlier reviews found the table incomplete twice. I compared the five removed functions with the new path by hand, for each returned field and each filter, across `null`, empty and blank text, `-`, numbers, booleans, lists, objects, `0` and out-of-range values. I found no difference without a row. That is a reading, not a run.
- **Suggestion:** Commit the comparison script (for example under `evaluation/`), or mark this `accepted-risk` with the reason that the hand comparison and the 15-row test in `ocsf-mapping.test.ts` stand in for it.
- **Status:** accepted-risk — a comparison needs a build of the code from before this change, so the script would be of no use once this is merged. The stored reference answers, `incomplete-records.test.ts` and `aws-answers.test.ts` guard the answers from now on, and the reviewer's own reading found no unlisted difference

## F6: An existing isolation check now ignores block comments in every file [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/ocsf-isolation.test.ts:11-13
- **Issue:** The check that no file reached from the server mentions `third_party`, `ocsf/schema` or `okta-system-log` now strips every `/* … */` from every reached file first. The reason is one header comment in `tools/src/ocsf/types.ts`. The regular expression is not a parser: a `/*` inside a string, such as a glob, would hide all code up to the next `*/`. The path check on line 10 still stands, so this is a second line of defence made looser, not a hole. `code-complete.md` discloses it.
- **Suggestion:** Limit the exemption to the leading comment of `tools/src/ocsf/types.ts`, and keep the full-text check for all other files.
- **Status:** resolved (68296b2) — a stricter check in an existing test

## F7: `design.md` still says what the code no longer does [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261227-aws-normalizers/design.md, "Values that come from the original record instead" and "What will still differ from today"
- **Issue:** The design says "No other value is read from the original". The code reads two more: a flow `end` written as a date, and an S3 `http_status` that is no plain number (`aws-shape.ts:112-119`, `:145`). The design lists 7 changed inputs; the mapping document lists 15. Entries 10 and 11 of `unattended-stops.md` record both, and the mapping document is right. The design itself was not corrected, so a reader who checks the code against it finds a mismatch.
- **Suggestion:** Add one line under each of the two design sections that points to entries 10 and 11 and to the mapping document as the current list. Docs-only.
- **Status:** resolved (68296b2) — instance records only, so no test can show it

## F8: The `README.md` hunk traces to no task [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** README.md:311 ("will map" becomes "map")
- **Issue:** `tasks.md` T10 names only `docs/ocsf-aws-mapping.md` and its test; no task or criterion names `README.md`. `code-complete.md` books the line under T10. The change is one word and keeps the README true, and it changes no behaviour. Every other hunk traces: `GROUP_KEYS`, `inWindow` and `FindingQuery` to T7 and T9 through the design, the test edits to the tasks that need them. The `.aidlc/knowledge/` records are lifecycle bookkeeping and are not counted here.
- **Suggestion:** Mark `accepted-risk`: the line belongs to the docs update that step 1 of the review skill asks for.
- **Status:** accepted-risk — the line belongs to the docs update that the review phase asks for, and changes one word

## F9: Local names in snake_case against the style guide [minor] [accepted-risk]
- **Lens:** project rules
- **Severity:** minor
- **Section:** tools/src/aws/fields.ts:97 (`original_time`), cloudtrail.ts:46-48, :81-82, :139 (`uid_alt`, `credential_uid`, `status_code`, `status_detail`, `user_agent`, `iam_role`), flow-logs.ts:48-66, s3-access.ts:83-85, dns.ts:60, guardduty.ts:39
- **Issue:** `.aidlc/context/style-guide.md` says "Naming convention: camelCase". The normalizers name locals and one parameter after the OCSF field they fill, so that object shorthand can be used. This breaks the rule as written. The other always-read layers were checked and nothing else applies: `secure-defaults.md` is covered in F1, `api-conventions.md` and `accessibility.md` have no REST endpoint or user interface to apply to, and `lessons-digest.md` has no entries. There is no constitution. The decision records under `.aidlc/knowledge/decisions/` were read for conflicts (`ocsf-missing-identity-words`, `normalize-record-adds-original-and-scope`, `ocsf-mapping-checked-by-test`): none found beyond the root name in F4. I did not check whether older code under `tools/src/` does the same.
- **Suggestion:** Mark `accepted-risk` with the reason that the names mirror OCSF fields, or add that exception to the style guide.
- **Status:** accepted-risk — these names repeat the OCSF field they fill, so a reader can compare code and schema directly; nothing outside the normalizers depends on them

## F10: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief carries no compliance check result, so no control was applied and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open

## F11: No findings — security, re-review [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** `git diff main...HEAD` at 59ab432, read again from the merge base: `tools/src/aws/`, `tools/src/backends/`, `tools/src/tools.ts`, `tools/src/types.ts`, `tools/src/time-window.ts`, and `git diff 15ce668 68296b2` for the fixes
- **Issue:** Nothing to report. Read again, not carried over from F1:
  - **Log content.** Record values still reach the events only through `get` (own names), `text`, `logText`, `number`, `plainNumber` and `port`. The one line the fix adds to code, `["REST.COPY.OBJECT_GET", READ]`, is a `Map` entry. The stand-in copy in `aws-records.ts` is built with an object spread and a fixed field name, which defines own properties and cannot reach a prototype.
  - **Errors.** `fault()` and the `findings.json` error still name a base name and a place only. `normalizeRecord` drops what a normalizer throws. I looked for a record that makes a normalizer throw twice, which would stop every search of that file, and found none: dates out of range give `NaN`, not an exception, and `toISOString` is called only on times that were read as valid.
  - **Tool arguments.** `list_findings` passes on arguments that its zod schema checked (`tools.ts:126-139`). `GROUP_KEYS[mode]` is reached only through the zod enum at `tools.ts:98`.
  - **Regular expressions.** None added by the fix. The test's new pattern `^\/\*[\s\S]*?\*\/` is anchored and runs on source files only.
  - **Secrets, sign-in, subprocess, queries, network, packages.** None added. No secret is in the diff. `npm audit` reports 0 vulnerabilities (brief, commit 59ab432). `git diff --stat main...HEAD` over `evidence`, `evaluation`, `tools/src/normalizer.ts`, `tools/src/ocsf`, `third_party` and the package files is empty.
  - This rests on reading and on the brief's results: `npm run build` exit 0 and `npm test` exit 0 on 59ab432, macOS Node 24.15.0 and Linux Node 22.24.0. The reviewer shell runs no code.
- **Suggestion:** None.
- **Status:** open

## F12: Re-review — the resolved findings hold, and the accepted risks are reasonable [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** `git diff 15ce668 68296b2`; F2 to F8 above
- **Issue:** Each `resolved` finding was checked against commit 68296b2 by reading its diff and the files at 59ab432. `git diff --stat 68296b2 59ab432` shows only this findings file, so the checked code is the fixed code.
  - **F2 holds.** `s3-access.ts:54-55` adds `REST.COPY.OBJECT_GET` to `OPERATIONS` as Read, and `readActivity` looks there before the method. The test case `["REST.COPY.OBJECT_GET", 1]` in `aws-s3-access.test.ts:70` cites `code-review F2`. Without the map entry the operation falls to `COPY`, which is Write (5), so the case fails; the brief reports that run (expected 1, got 5). The mapping document and `design.md` carry the rule.
  - **F3 holds.** The comment on `LoadedRecord.event` now names every invented value and says the event must not leave the backend. A comment only; the reason given for no test is right.
  - **F4 holds.** The four time rows name `metadata.original_time`, the `query.hostname` row states the root name, and "Addresses" states the zone. Each sentence matches the code (`aws-records.ts:76`, `local-bundle.ts:108`, `dns.ts:86`, `fields.ts:74`).
  - **F6 holds.** The exemption is now the first comment of `tools/src/ocsf/types.ts` only, which starts at the first character of that file. Every other file is read in full. `code-complete.md` was corrected in the same commit.
  - **F7 holds.** Both design sections have a "Since implementation" line that points to entries 10 and 11 and to the mapping document.
  - **F5, accepted-risk: reasonable.** One part of the reason is not exact: the earlier build can be rebuilt from the merge base, so the repository does keep it. The rest stands. A script that needs the merge base is of no use after the merge, and the stored answers, `incomplete-records.test.ts` and `aws-answers.test.ts` guard the answers from here on. I compared the removed functions with the new path again in this pass, field by field, and found no difference without a row.
  - **F8 and F9, accepted-risk: reasonable**, for the reasons given.
  - **Criteria.** AC-7: the five functions are gone from `local-bundle.ts`. AC-8: every use of `raw` in `aws-shape.ts` and `event-values.ts` matches a line of "Values that come from the original record". AC-10 to AC-13 rest on the empty `git diff --stat` above and on the brief's test and scorer results. AC-14: the `list_findings` answer keeps its fields and their order.
  - **Tracing.** The fix commit's hunks trace to F2, F3, F4, F6 and F7. Its one other hunk, a `Review:` line in `unattended-stops.md`, is lifecycle bookkeeping.
- **Suggestion:** None.
- **Status:** open

## F13: The source read of a multipart copy would still become Write [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/aws/s3-access.ts:50-56 (`OPERATIONS`), :66-71 (`readActivity`); docs/ocsf-aws-mapping.md, "What `activity_id` says", S3 access logs
- **Issue:** Not confirmed that S3 writes this operation. The fix for F2 lists `REST.COPY.OBJECT_GET` by its exact name. Any other operation of the form `REST.COPY.<thing>_GET` still takes the method `COPY` and becomes Write (5). That much is confirmed by reading: `"REST.COPY.PART_GET".split(".")[1]` is `COPY`, and `OPERATIONS` has no entry for it. Whether S3 logs `REST.COPY.PART_GET` for the source of `UploadPartCopy` is from my recollection of real access logs, not from the AWS page: the brief says the page gives `REST.COPY.OBJECT_GET` as its example and lists no `PART_GET`. If the operation exists, a large object copied out in parts gets the inversion that F2 described. No tool returns events yet, so no answer changes.
- **Suggestion:** Read any `REST.COPY.…` operation that ends in `_GET` as Read (1), state that rule in the mapping document and `design.md`, and add `REST.COPY.PART_GET` to the test table. Or mark this `accepted-risk` with the reason that AWS documents no such operation and no tool returns events before Stage 2.
- **Status:** resolved (19a876e)

## F14: Two document gaps of the kind that F3 and F4 closed remain [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** docs/ocsf-aws-mapping.md: filter and returned-field tables of `dns_search`, `network_search` and `s3_access_search`; .aidlc/state/20261227-aws-normalizers/design.md:96
- **Issue:** Both confirmed by reading.
  - **Paths the filters and answers read, which the rows do not name.** Text that is no address goes to the `name` of the endpoint, and the tools read it there: `addressIn` in `event-values.ts:30` returns `ip`, then `svc_name`, then `name`. So `sourceIP` and `contains` find such a record, and `srcAddr`, `dstAddr` and `remoteIp` return it; `aws-answers.test.ts` checks this ("text that is no address", "keep other texts"). The rows for these filters and fields name only `src_endpoint.ip` and `dst_endpoint.ip`. The row for `records[].protocol` names only `connection_info.protocol_num` and says "Becomes a number", while `aws-shape.ts:125` also returns `connection_info.protocol_name`. "How values are read" says where such text goes, but not that the tools read it. The CloudTrail rows do name `svc_name` and `name`, so the page is uneven.
  - **A copy of the comment that F3 corrected.** The code block in `design.md:96` still shows the old comment on `LoadedRecord.event`, which warns about `event.time` only. Step 4 of the review skill asks that every copy of a corrected claim is corrected in the same commit.
- **Suggestion:** Add `src_endpoint.name`, `dst_endpoint.name` and `connection_info.protocol_name` to those rows, with a note that they hold text that is no address or no number. Add a "Since implementation" line under the design's code block, as F7 did. Docs-only, so no test can show the fix beyond the existing table checks. Or mark `accepted-risk`: the inputs are ones no AWS log should hold.
- **Status:** resolved (19a876e) — documentation only, so no test can show it

## F15: No findings — project rules, re-review [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change at 59ab432; `.aidlc/guidance/index.yaml`, `.aidlc/context/style-guide.md`, `.aidlc/knowledge/decisions/`
- **Issue:** Nothing new.
  - **Style guide.** The fix commit adds no identifier. Indentation is 2 spaces throughout. F9 still describes the snake_case locals, and its reason stands.
  - **Always-read layers,** read again in this pass. `secure-defaults.md`: see F11. `api-conventions.md` is about REST endpoints and `accessibility.md` about user interfaces; the change has neither. `lessons-digest.md` has no entries.
  - **Decisions.** There is no constitution. The three decision records this change adds (`aws-filters-read-events`, `aws-read-only-is-api-activity`, `undated-records-stand-in-time`) match the code: filters read events through `event-values.ts`, `readOnly: true` is always API Activity (`cloudtrail.ts:164-204`), and the loader converts a stand-in copy. I did not read the older decision records again in this pass; F9 records that the first pass found no conflict in them.
- **Suggestion:** None.
- **Status:** open

## F16: No findings — compliance, re-review [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief carries no compliance check result, so no control was applied and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open

## F17: No findings — security, third pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** `git diff main...HEAD` at 237f00f, read again from the merge base: `tools/src/aws/`, `tools/src/backends/`, `tools/src/tools.ts`, `tools/src/types.ts`, `tools/src/time-window.ts`; `git diff 59ab432 19a876e` for the second fix
- **Issue:** Nothing to report. Read again in this pass, not carried over from F1 or F11:
  - **Log content.** Record values reach the events only through `get` (own names), `text`, `logText`, `number`, `wholeNumber`, `plainNumber` and `port` in `fields.ts`. Lookups by record text use `Map` or `Set`. The stand-in copy in `aws-records.ts:48` and `:55` is an object spread with a fixed field name, so a `__proto__` key in a record stays an own property.
  - **Regular expressions.** The one pattern that 19a876e adds, `/^REST\.COPY\..*_GET$/` in `s3-access.ts:67`, is anchored at the start and has one `.*`, so it runs in linear time. The ARN, S3 time, trailing-dot and trailing-hyphen patterns are unchanged and linear.
  - **Errors.** `fault()` and the `findings.json` error name a base name and a line or item number only. `normalizeRecord` drops what a normalizer throws. I looked again for a record that fails both conversions and would stop every search of its file, and found none: the stand-in copy is always a JSON object with a readable time, and `toISOString` is called only on times that were read as valid.
  - **Tool arguments.** `list_findings` passes on arguments that its zod schema checked. `GROUP_KEYS[mode]` is reached only through the zod enum.
  - **Secrets, sign-in, subprocess, queries, file paths, network, packages.** None added or changed. No secret is in the diff. `node:net` is imported for `isIP` only.
  - This rests on reading and on the brief's results on 237f00f: `npm run build` exit 0 and `npm test` exit 0 (macOS Node 24.15.0; Linux Node 22.24.0 with one older macOS-only test skipped), `npm audit` 0 vulnerabilities, and an empty `git diff --stat main...HEAD` over `evidence`, `evaluation`, the package files, `third_party`, `tools/src/ocsf`, `normalizer.ts` and `incomplete-records.test.ts`. The reviewer shell runs no code.
- **Suggestion:** None.
- **Status:** open

## F18: Third pass — the resolved findings hold [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** `git diff 59ab432 19a876e`; F2 to F9, F13 and F14 above; the whole change at 237f00f
- **Issue:** Each `resolved` finding was checked by reading its commit and the files at 237f00f. `git diff --stat 19a876e 237f00f` shows only this findings file, so the checked code is the fixed code.
  - **F13 holds.** `readActivity` in `s3-access.ts:67` returns Read for any `REST.COPY.…` operation that ends in `_GET`, before the method is looked at. The test cases `["REST.COPY.PART_GET", 1]`, which cites `code-review F13`, and `["REST.COPY.PART", 5]` are in `aws-s3-access.test.ts:71-72`. Before 19a876e, `OPERATIONS` held only `REST.COPY.OBJECT_GET`, so `PART_GET` fell to `COPY`, which is Write (5). The brief reports that run on the earlier file: expected 1, got 5. The mapping document (lines 164-166) and `design.md:84` state the rule. `git diff main...HEAD -G"COPY" --stat` names no other record that repeats the old rule.
  - **F14 holds, with one part left over: see F19.** The filter and returned-field rows of `dns_search`, `network_search` and `s3_access_search` now name `src_endpoint.name`, `dst_endpoint.name` and `connection_info.protocol_name`. Each matches the code: `addressIn` in `event-values.ts:30`, and `aws-shape.ts:125`. The code block in `design.md:96` carries the corrected comment. Documentation only, and the reason given for no test is right.
  - **F2 holds.** `REST.COPY.OBJECT_GET` fits the new pattern, and its test case, which cites `code-review F2`, is still at `aws-s3-access.test.ts:70`.
  - **F3 holds.** The comment on `LoadedRecord.event` (`aws-records.ts:20-25`) names every invented value.
  - **F4 holds.** The four time rows name `metadata.original_time`, the `query.hostname` row states the root name, and "Addresses" states the zone.
  - **F6 holds.** `ocsf-isolation.test.ts:12` exempts only the first comment of `tools/src/ocsf/types.ts`.
  - **F7 holds.** Both "Since implementation" lines are in `design.md` (lines 167 and 208).
  - **F5, accepted-risk: the reworded reason is exact now.** It no longer says that the repository loses the earlier build. I compared the removed functions with the new path once more, per returned field and per filter, for `null`, empty and blank text, `-`, numbers, `true` and `false`, lists, objects and values out of range. I found no changed answer without a row in "Answers that did change". That is a reading, not a run.
  - **F8 and F9, accepted-risk:** unchanged, and the reasons stand.
  - **Criteria.** AC-7: the five functions are gone from `local-bundle.ts`. AC-8: every use of `raw` in `aws-shape.ts` and `event-values.ts` matches a line of "Values that come from the original record". AC-9: `aws-records.ts:100` and `:118` skip what is no object. AC-10 to AC-13 rest on the brief's empty `git diff --stat`, test and scorer results on 237f00f. AC-14: tool names, filters and answer fields are unchanged; `list_findings` keeps its fields and their order. The test count fits the records: 962 after testing, one case added for F2 and two for F13, 965 now.
  - **Tracing.** The hunks of 19a876e trace to F13 and F14. The `action` filter row, which F14 did not name, is the same kind of gap and is right: `flowActionOf` reads `action_id` and then `action`.
- **Suggestion:** None.
- **Status:** open

## F19: Two copies of what F14 corrected still name the address only [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261227-aws-normalizers/design.md:148 and :150 (table "Filter, group or order"); docs/ocsf-aws-mapping.md:413 (`records[].action`)
- **Issue:** Both confirmed by reading. Neither changes an answer or an event.
  - **The design's filter table.** F14 corrected the mapping document: `sourceIP` in `dns_search` and `s3_access_search` also reads `src_endpoint.name`. The same claim is in `design.md`. Line 148 gives `query.hostname`, `src_endpoint.ip`, `src_endpoint.instance_uid` for DNS, and line 150 gives `src_endpoint.ip` for S3. The code reads `name` too (`event-values.ts:30`). Step 4 of the review skill asks that every copy of a corrected claim in the instance's records is corrected in the same commit. 19a876e changed two other lines of `design.md`, but not these. The flow row says "both addresses" and is not wrong.
  - **Two rows about the same field now differ.** 19a876e changed the filter row for `action` (line 393) to say "`action` holds any other text". The returned-field row at line 413 still says "`action` holds the OCSF name: Allowed or Denied". Both are half of the rule: the event holds the OCSF name for `ACCEPT` and `REJECT`, and the text of any other action, which the tool returns (`flowActionOf`, `event-values.ts:91-96`). "How values are read" has the whole rule.
- **Suggestion:** Add a "Since implementation" line under the design's filter table that points to the mapping document for the current paths, as F7 did. Add "or any other text of the record" to the note of line 413. Docs-only, so no test can show it. Or mark `accepted-risk`: the mapping document is the reference, its filter rows are right, and the inputs are ones no AWS log should hold.
- **Status:** accepted-risk — the design's filter table is corrected with this status. The row for `records[].action` stays: it is true for `ACCEPT` and `REJECT`, the only values AWS writes, and "How values are read" on the same page has the whole rule

## F20: No findings — project rules, third pass [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change at 237f00f; `.aidlc/guidance/index.yaml`, `.aidlc/context/style-guide.md`, `.aidlc/knowledge/decisions/`
- **Issue:** Nothing new.
  - **Style guide.** 19a876e adds no identifier. Indentation is 2 spaces throughout the new files. F9 still describes the snake_case locals, and its accepted reason stands.
  - **Always-read layers,** each read again in this pass. `secure-defaults.md`: see F17. `api-conventions.md` is about REST endpoints and `accessibility.md` about user interfaces; the change has neither. `lessons-digest.md` has no entries.
  - **Decisions.** There is no constitution. The three decision records this change adds (`aws-filters-read-events`, `aws-read-only-is-api-activity`, `undated-records-stand-in-time`) match the code at 237f00f. I did not read the older decision records in this pass; F9 records that the first pass found no conflict in them.
  - **Review skill, step 4.** One corrected claim has a copy left in `design.md`: see F19.
- **Suggestion:** None.
- **Status:** open

## F21: No findings — compliance, third pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief carries no compliance check result, so no control was applied and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open
