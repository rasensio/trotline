---
artifact: code-review.md
reviewer: aidlc-reviewer
---

Whole-change review of `main...HEAD` at 76ab6d67219cd44b451a14deec4772ba38905897, first pass.

## F1: The update command trusts paths and names from the OCSF checkout [minor] [resolved]
- **Lens:** security
- **Severity:** minor
- **Section:** tools/src/__tests__/ocsf/build-schema.ts:129-130; tools/src/__tests__/ocsf/generate-types.ts:15-17, 35-41
- **Issue:** This is hardening of a maintainer-only command, not a flaw that event or log data can reach. `ownAttributes` reads every `$include` path with `join(folder, path)` and never checks that the result stays inside the checkout, so a `../` path in a schema file reads JSON from elsewhere on the maintainer's machine. `generateTypes` writes object and field names from the checkout straight into `tools/src/ocsf/types.ts`, which the build compiles into `dist/` and the Docker image; a name that is not a plain identifier becomes source text. `updateOcsf` accepts any clean checkout whose `version.json` matches, so the pinned commit is not what protects it. secure-defaults, "File and Resource Handling": "canonicalize paths and reject `..` sequences". The other boundaries are clean: `git` runs through `execFileSync` with a fixed argument list and no shell; the validator reads only the stored schema and handles a hostile `class_uid`; the diff holds no secret; the Dockerfile adds only a licence copy.
- **Suggestion:** In `ownAttributes`, resolve the include path and throw when it leaves `folder`. In `buildSchema`, throw when a class, object or attribute name does not match `^[a-z][a-z0-9_]*$`. Add a failing case for each to the "stops on" table in `ocsf-schema.test.ts`.
- **Status:** resolved (f3fb18b)

## F2: `mutatingOnly` cannot be answered from `activity_id` alone [major] [resolved]
- **Lens:** adversarial
- **Severity:** major
- **Section:** docs/ocsf-aws-mapping.md:114-121 ("What `activity_id` says"), :158 (filter row `mutatingOnly`), :505 (differences row)
- **Issue:** The filter row gives `activity_id` as the only path for all four CloudTrail classes, and the differences row names Unknown (0) as the one thing the filter must handle. But the numbers mean different things per class. Read (2) and List (5) mark read-only calls in API Activity (6003). The same numbers exist in User Management (`activity_id: 0 | 1 | … | 19` in `tools/src/ocsf/types.ts`) and Role Management (0 to 11), where the document itself says every call is a change. A filter written from this row as "2 or 5 means read-only" would drop IAM changes that map to 2 or 5 from `mutatingOnly: true` and return them for `false`. Today `matches` in `tools/src/backends/local-bundle.ts:124-125` keeps them for `true`. Neither bundle holds such an event (the IAM changes present are `CreateUser`, `CreateAccessKey`, `CreateLoginProfile`, `AttachUserPolicy`, `PutUserPolicy`), so the reference results would not catch it. The sentence "Both exist in API Activity only" is true of the names, not the numbers.
- **Suggestion:** State the filter rule in the `mutatingOnly` row and in the section: an event is read-only only when `class_uid` is 6003 and `activity_id` is 2 or 5; any other non-zero value in any of the four classes is a change; 0 matches both. Add `class_uid` to the row's paths. Reword "Both exist in API Activity only" to say the numbers have other meanings in 3007 and 3008. Add a row to "Where results would differ from today" or say there that the rule above gives the same result.
- **Status:** resolved (f3fb18b)

## F3: "Where results would differ from today" misses differences the code shows (AC-15) [major] [resolved]
- **Lens:** adversarial
- **Severity:** major
- **Section:** docs/ocsf-aws-mapping.md:498-510
- **Issue:** AC-15 asks the document to say wherever OCSF would give a different filter result, and the section calls itself the list the conversion must handle. These follow from today's code and the document's own fill rules, and are not listed:
  1. **`principal`, no identity.** `principalOf` (`local-bundle.ts:60-71`) returns the text `unknown`. Today `principal: "unknown"` and `contains: "unknown"` find such events, and `evidence_aggregate` in mode `principal` counts them under `unknown`. With OCSF the value is `not provided by source` in `actor.user.name`. The fallback table at :165-174 stops at `userIdentity.type` and never mentions `unknown`.
  2. **`network_search`, `sourceIP: "-"`.** `normalizeFlow` keeps the `-` of a `NODATA` or `SKIPDATA` record, and the filter compares it exactly (`local-bundle.ts:269`), so `-` finds those records today. The document says at :476 that these records get no address. Only the same case for `s3_access_search` is listed.
  3. **`evidence_aggregate`, other modes.** Modes `eventName`, `region` and `eventSource` count a missing value under an empty key today (`normalize`, :76-78). With OCSF the value is `not provided by source`, or the object is left out. Only `sourceIP` is listed.
  4. **`list_findings`, no creation time.** `normalizeFinding` returns a finding with `createdAt: null`. Rule 5 at :387 says a record without a time cannot become an event. The last row covers "all log tools", which does not clearly include findings.
  None of these occurs in the two bundles (`by-principal.json` and `by-source-ip.json` show no such key), so the reference results would not reveal them.
- **Suggestion:** Add a row for each of the four. For 1, also add the `unknown` fallback as the last line of "How `principal` is filled". This is a document change; the AC-15 test can assert the new rows by filter name, as it does for `errorsOnly`.
- **Status:** resolved (f3fb18b)

## F4: The rule that makes a failed sign-in `status_id` Failure is not written [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** docs/ocsf-aws-mapping.md:159, :206, :504
- **Issue:** The row for `events[].errorCode` says "`status_id` is Failure (2) when there is an error code". The differences row says the 16 failed console sign-ins, which have no error code, are Failure too. Nothing says what in the record decides that. The mapping test finds them by `responseElements.ConsoleLogin === "Failure"`, so the rule exists only in a test. The document also does not say what `status_id` a record without an error code gets otherwise.
- **Suggestion:** Write the rule once, near the `errorsOnly` row: Failure (2) when the record has an `errorCode`, or is a `ConsoleLogin` whose `responseElements.ConsoleLogin` is `Failure`; Success (1) otherwise. Say that `errorMessage` goes to `status_detail`.
- **Status:** resolved (f3fb18b)

## F5: The `sourceIP` grouping row contradicts the differences table [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** docs/ocsf-aws-mapping.md:186, :506
- **Issue:** The grouping row for mode `sourceIP` lists `src_endpoint.ip` and `src_endpoint.svc_name` and says "An event has one or the other". The differences table says events without an address are counted under `not provided by source`, which the required-field tables put in `src_endpoint.name`. An event with only `name` has neither listed path, so the grouping row gives no key for it.
- **Suggestion:** Add `src_endpoint.name` to the row and change the note to "an address, a service name, or the gap words in `name`". The path test will check that the new path exists.
- **Status:** resolved (f3fb18b)

## F6: `resourceType` maps to a list without saying how many items it has [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** docs/ocsf-aws-mapping.md:221, :238, :463
- **Issue:** Today a finding has one resource type: `Resource.ResourceType` (`normalizeFinding`, `local-bundle.ts:320`). The filter and the returned field both map to `resources[].type`. For `finding_info.types[]` the document says "A list with one item"; for `resources[]` it says nothing. A sample finding (`Exfiltration:S3/AnomalousBehavior`) has `ResourceType: S3Bucket` and also `AccessKeyDetails`. If the conversion adds the access key as a second resource, `resourceType: "AccessKey"` finds this finding; today it does not.
- **Suggestion:** Say that every item of `resources[]` carries the finding's one `ResourceType`, or that the list has one item per affected resource of that type, and that other details such as `AccessKeyDetails` do not become resources. Otherwise add the case to the differences table.
- **Status:** resolved (f3fb18b). No test: it is a note in the document about what a list holds, and no record is converted yet.

## F7: `test-results.md` lists two security tests that no test in the change performs [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261227-ocsf-types-and-validation/test-results.md:36, :39
- **Issue:** "Field names such as `__proto__` and `constructor` are refused as unknown fields": `ocsf-validate.test.ts` tests `constructor` only. "The S3 record counts in the document (135 without an address, 17 more without a requester, of 167) match the sample bundle": no test reads `evidence/sample-incident/s3-access.jsonl` for these counts; the mapping test checks only the count of failed sign-ins. Both may be true, but as written they read as tests that run with `npm test`.
- **Suggestion:** Add a `__proto__` case built with `JSON.parse` to the "refuses" table, and a count check beside the sign-in count test in `ocsf-mapping.test.ts`. Or reword both lines as checks done by hand.
- **Status:** resolved (f3fb18b)

## F8: The build result that AC-1 rests on is not confirmed [minor] [rejected]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/ocsf-types.test.ts:37-41, :56-94
- **Issue:** Unconfirmed: the brief gives no exit code for `npm run build` (tsc) on 76ab6d6, only that it printed no compiler error. "The build fails without a required field" (AC-1) and "another version is refused" (AC-2) are enforced only by the `@ts-expect-error` markers, which tsc checks and vitest does not. `npm test` exit 0 therefore does not show them. `tsconfig.json` does include `tools/src/**/*`, so the test file is compiled by the build.
- **Suggestion:** Record `npm run build`, its commit and exit code 0 in the brief for the re-review. Nothing to change in the code if it is 0.
- **Status:** rejected: the build passed. `npm run build` exited with 0 on 76ab6d6; the brief went out before that was confirmed. Nothing in the code changes.

## F9: Every hunk traces to a task [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole diff, 50 files
- **Issue:** Checked each file against `tasks.md`: T1 (`version.ts`, `build-schema.ts`, `ocsf-schema.test.ts`, `third_party/ocsf/`), T2 (`types.ts`, `generate-types.ts`, `update.ts`, `examples.ts`, `ocsf-types.test.ts`, the `ocsf:update` script), T3 (`validate.ts`, `ocsf-validate.test.ts`), T4 (`docs/ocsf-aws-mapping.md`), T5 (`ocsf-mapping.test.ts`), T6 (`NOTICE`, `Dockerfile`, `.dockerignore`, `README.md`, `ocsf-isolation.test.ts`). The rest are lifecycle records and knowledge entries. No hunk touches `tools/src/tools.ts`, the backend, `evaluation/` or `evidence/` (AC-17), and `dependencies` is unchanged (AC-18). The three recorded deviations (stops 11 to 13) are in the document as described. The generators were read in full; `schema.json` and `types.ts` were sampled and agree with them. The IAM lists and the "acts on the caller" list at :442-445 match the IAM API as I know it. Not verified here: the captions of enumeration values named in prose, such as "List (5)" in API Activity, because the schema copy holds numbers only.
- **Suggestion:** None.
- **Status:** open

## F10: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole diff
- **Issue:** Checked against the always-read layers (secure-defaults, accessibility, api-conventions, lessons-digest, which has no entries), the style guide and the decision register; there is no `constitution.md`. Hand-written code uses 2-space indentation and camelCase; the snake_case names in the generated types are OCSF's own. The five new decisions match the code. The mapping document has headings in order, header rows on every table and no colour or image. api-conventions covers REST endpoints and none is added. One observation below a finding: the table in `third_party/ocsf/README.md:7` has an empty header row.
- **Suggestion:** None.
- **Status:** open

## F11: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** n/a
- **Issue:** No pack installed.
- **Suggestion:** None.
- **Status:** open
