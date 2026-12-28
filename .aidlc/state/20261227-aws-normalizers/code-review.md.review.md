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
- **Status:** accepted-risk — a comparison needs the build from before this change, which the repository will not keep. The stored reference answers, `incomplete-records.test.ts` and `aws-answers.test.ts` guard the answers from now on, and the reviewer's own reading found no unlisted difference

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
