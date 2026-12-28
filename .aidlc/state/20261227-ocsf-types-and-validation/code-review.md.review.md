---
artifact: code-review.md
reviewer: aidlc-reviewer
---

Whole-change review of `main...HEAD` at 76ab6d67219cd44b451a14deec4772ba38905897, first pass.

Re-review of `main...HEAD` at 4da595f, whose code is that of f3fb18b: the whole change was read again from the merge base. F1 to F11 are kept as they were. F12 to F19 are new.

Third pass: re-review of `main...HEAD` at 092dfe2, whose code is that of 624f14e. The whole change was read again from the merge base. F1 to F19 are kept as they were. F20 to F25 are new.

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

## F12: No findings — security, re-review [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole diff; tools/src/__tests__/ocsf/build-schema.ts:80-83, :134-136, :216-219
- **Issue:** Read again from the merge base. Trust boundaries the change touches: the OCSF checkout that `npm run ocsf:update` reads (file paths, names that become TypeScript), the `git` subprocess in `update.ts`, and the event a test hands to `validateEvent`. No tool, backend or running-server file changes, so no boundary that log or evidence data reaches is touched. F1 is fixed in f3fb18b: a `$include` that leaves the folder throws, and every class, object and field name must match `^[a-z][a-z0-9_]*$` before it reaches `generateTypes`. Enumeration values are written with `JSON.stringify`, and the commit comes from `git rev-parse`. Three cases in `ocsf-schema.test.ts` cite `code-review F1`. The rebuild on the pinned commit with the changed `build-schema.ts` gave identical files, so the new checks refuse nothing in the real source. `git` still runs through `execFileSync` with fixed arguments and no shell. The diff holds no secret; the key identifiers in `examples.ts` and the demo data are placeholders. `npm audit` on f3fb18b reports 0 vulnerabilities and `dependencies` is unchanged. One observation below a finding: the path check is lexical (`relative` of a `join`), so a symbolic link inside the checkout is still followed. Its target would have to be JSON marked `"meta": "profile"`, and its content would reach only `schema.json`, which the maintainer reads as a diff.
- **Suggestion:** None.
- **Status:** open

## F13: The verb rule gives credential and policy calls an activity that says a user or role was created or deleted [major] [resolved]
- **Lens:** adversarial
- **Severity:** major
- **Section:** docs/ocsf-aws-mapping.md:118-120 ("What `activity_id` says", `readOnly` is false), :65-83 (the two IAM lists), :97 (bundle row)
- **Issue:** For a CloudTrail call that changes something, the document says: "Create, Update or Delete when the verb says so", and "User Management and Role Management have more exact values for some calls, such as Attach Policies." It names no call beyond that example. In API Activity the verb rule is right: Create (1), Update (3) and Delete (4) there describe the call. In User Management and Role Management the same captions describe the user or the role: at the pinned commit 1 is Create, 2 is Update and 3 is Delete of the user (3007) or the role (3008). The rule read as written therefore gives:
  - `CreateAccessKey`, `CreateLoginProfile`, `CreateServiceSpecificCredential`: User Management Create (300701), which says a user was created. A key or a password was added to an existing user.
  - `DeleteAccessKey`, `DeleteLoginProfile`, `DeleteUserPolicy`, `DeleteUserPermissionsBoundary`, `DeleteSSHPublicKey`, `DeleteSigningCertificate`, `DeleteServiceSpecificCredential`: User Management Delete (300703), which says a user was deleted.
  - `DeleteRolePolicy`, `DeleteRolePermissionsBoundary`: Role Management Delete (300803), which says a role was deleted.
  Two of the five User Management events in the bundles are affected, and both are steps of the attack: `CreateAccessKey` in the demo incident and `CreateLoginProfile` in the sample. No filter result changes, because every non-zero activity in these classes is a change (F2), and no test can see it: the path test proves only that `activity_id` exists. But `activity_id` and `type_uid` are what a reader of the event, or a query on another system, uses to tell "a user was created" from "a key was added". The document is the plan the AWS conversion will follow, so the wrong meaning would be built in. Calls whose verb is none of the three (`Put…`, `Tag…`, `Enable…`, `Deactivate…`, `AddUserToGroup`) have no stated value either, except by the fallback Other (99).
- **Suggestion:** Give the activity for each listed call, for example as a third column in the two IAM tables. In 3007, Create and Delete only for `CreateUser` and `DeleteUser`; Password Change (8) for `ChangePassword`; Attach Policies (10) for `AttachUserPolicy`; every other credential, policy, tag or group call Update (2) or a more exact value where the class has one, else Other (99). In 3008, Create and Delete only for `CreateRole`, `CreateServiceLinkedRole`, `DeleteRole` and `DeleteServiceLinkedRole`; Attach Policies (8) for `AttachRolePolicy`; Update (2), Remove Privileges (5) or Other (99) for the rest. State that the verb rule holds for API Activity only. A test citing `code-review F13` can check that each of the 48 calls has an activity in its class's enumeration, and that Create and Delete appear only on the calls named above.
- **Status:** resolved (624f14e)

## F14: "Every other record is Success" marks failed sign-in steps other than `ConsoleLogin` as succeeded [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** docs/ocsf-aws-mapping.md:137-140 ("What `status_id` says")
- **Issue:** The rule added for F4 is: Failure (2) with an `errorCode`, or for a `ConsoleLogin` whose `responseElements.ConsoleLogin` is `Failure`; "Every other record is Success (1)." `signin.amazonaws.com` writes other events that report their result the same way and carry no `errorCode`, for example `SwitchRole` and `CheckMfa`, with `responseElements` holding the event name and `Failure`. Rule 1 of the class rule sends only `ConsoleLogin` to Authentication, so these are API Activity, and the status rule calls a failed one Success. Today `errorsOnly` misses them as well, so no filter result differs; the harm is an event that states a success the record denies. Unconfirmed against a record: neither bundle holds such an event, and this rests on the shape of AWS sign-in events as I know them.
- **Suggestion:** Widen the second condition to any `signin.amazonaws.com` event whose `responseElements` value is `Failure`, or say that an event from that source without a clear result gets Unknown (0), not Success. Keep "Success (1)" for records that give no sign of failure.
- **Status:** resolved (624f14e)

## F15: Two more differences from today are not in the list (AC-15) [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** docs/ocsf-aws-mapping.md:530 (`minSeverity` row), :343 and :509 (`records[].bucket`, `databucket.name`); tools/src/tools.ts:163-164; tools/src/backends/local-bundle.ts:381
- **Issue:** Both follow from today's code and are not said:
  1. **`list_findings`, `limit`.** The tool sorts by the score, highest first, and then cuts to `limit` (`tools.ts:163-164`). The `minSeverity` row says the filter needs the original score in `unmapped`. The order needs it too: sorted by `severity_id`, findings with scores 7.0 and 8.9 are the same level, so a `limit` can return other findings than today, in another order.
  2. **`s3_access_search`, `bucket`.** `normalizeS3Access` removes a hyphen at the end of the bucket name (`local-bundle.ts:381`); the sample records hold `example-prod-data-lake-`, and the tool returns and searches the name without it. The document fills `databucket.name` with `bucket` and says nothing of this, while it does say so for the dot at the end of a DNS name. With the raw value, `contains: "lake-"` finds the records and the returned name changes.
  Neither shows in the reference results until a record is converted.
- **Suggestion:** Add "and the order before `limit`" to the `minSeverity` row of the differences table. Add "Without the hyphen at the end, as today" to the notes of `records[].bucket`, or a row to the differences table.
- **Status:** resolved (624f14e)

## F16: The answer's `account` is mapped to a field of each event, and the fill rule for that field is not the tool's [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** docs/ocsf-aws-mapping.md:212, :247, :276, :305, :339 (rows `account`), :426 (`cloud.account.uid`); tools/src/backends/local-bundle.ts:93-99, :155-165
- **Issue:** `account` is one value per answer: the account found most often among the bundle's CloudTrail events, or `unknown`. The agent checks it against the case scope (`tools.ts:6-7`). The document maps it to `cloud.account.uid`, a field of each event, in all six event tools. Three things are then left open:
  - Events of one answer can carry different accounts, so the path does not give the answer's value. The document does not say that the value stays a count over the CloudTrail events.
  - The required-field table fills `cloud.account.uid` with "The account of the record". The tool falls back to the caller's account (`accountOf`). For a call from another account, the caller's account is not the account the event happened in, which is what `cloud.account` is for.
  - Flow, DNS and GuardDuty records carry their own account, and S3 access records carry none, so `cloud.account` is left out there. The rows say only "Today it comes from the CloudTrail events in the same bundle".
  No filter reads the account, so AC-15 is not broken; the risk is a scope check that reads a different account after the conversion.
- **Suggestion:** In the `account` rows, say that the value describes the answer and how it is derived from the events' `cloud.account.uid`, or map it to None with that reason, as `backend` is. In the required-field table, say which record value fills `cloud.account.uid` for each source, and that the caller's account is not used for it.
- **Status:** resolved (624f14e)

## F17: Earlier findings confirmed, and the fix hunks trace [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** commit f3fb18b; whole diff, 51 files
- **Issue:** Each `resolved` finding was checked against f3fb18b and its test.
  - **F1:** fixed in `build-schema.ts`; three "stops on" cases cite `code-review F1`.
  - **F2:** the rule is in "What `activity_id` says", `class_uid` is in the `mutatingOnly` and `events[].readOnly` rows of all four classes, and the differences row names it; a test cites `code-review F2`. The captions in the brief agree with the text: 2 and 5 are Read and List in API Activity, Update and Disable in User Management, Update and Remove Privileges in Role Management, Logoff and Service Ticket Renew in Authentication. A `ConsoleLogin` has `readOnly` false in the demo bundle (`demo/generate.mjs:74`), so Logon (1) counts as a change, as today.
  - **F3:** all four rows are present and match `principalOf`, `normalize`, `normalizeFlow`, `normalizeFinding` and `inWindow`; the row test names each tool and filter.
  - **F4:** the rule is written and a test cites it; F14 is about its last sentence.
  - **F5:** `src_endpoint.name` is in the grouping row, with a test.
  - **F6:** the note is in `findings[].resource`; the reason given for having no test holds.
  - **F7:** the `__proto__` case and the S3 count test exist, so both lines of `test-results.md` are now true.
  - **F8, rejected:** the reason holds. This pass's brief gives `npm run build` exit 0 on f3fb18b, on macOS and Linux, so the `@ts-expect-error` checks of AC-1 and AC-2 are confirmed.
  The figures in `test-results.md` agree with the diff: 22 tests added, 17 of which could not pass before the fix, 428 in all, and `npm test` exit 0 on f3fb18b. The hunks of f3fb18b trace to F1 to F7; the edits to `design.md`, `test-results.md` and `unattended-stops.md` are record corrections of the same claims. 4da595f changes only this file. The gap F9 left is closed for the four CloudTrail classes by the captions in the brief. Not confirmed from the source: the captions the document names for Detection Finding, DNS Activity, Network Activity and Datastore Activity, and for `action_id` and `rcode`. Their numbers exist in the schema copy and the names agree with OCSF as I know it. The tests were not run on a merge with `main` in this pass; `main` is still at 8401823, the commit of the earlier trial merge, and `git merge-tree` reports no conflict.
- **Suggestion:** None.
- **Status:** open

## F18: No findings — project rules, re-review [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole diff
- **Issue:** Checked again against secure-defaults, accessibility, api-conventions, the lessons digest (no entries), the style guide and the decision register; there is no `constitution.md`. The code added by the fix uses 2-space indentation and camelCase. The new section "What `status_id` says" keeps the heading order, and the new table rows have their header rows. The five decisions of this change still match the code, and none of the earlier register entries is contradicted. No lint or docs check exists to cite.
- **Suggestion:** None.
- **Status:** open

## F19: No findings — compliance, re-review [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** n/a
- **Issue:** No pack installed.
- **Suggestion:** None.
- **Status:** open

## F20: No findings — security, third pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole diff; commit 624f14e
- **Issue:** Read again from the merge base. The trust boundaries are the ones F12 names: the OCSF checkout that `npm run ocsf:update` reads, the `git` subprocess in `update.ts`, and the event a test hands to `validateEvent`. 624f14e changes only `docs/ocsf-aws-mapping.md`, `ocsf-mapping.test.ts` and two records, so it touches none of them, and no tool, backend or server file changes anywhere in the diff. `build-schema.ts` still refuses an `$include` outside the folder and any name that is not a plain name, `git` still runs through `execFileSync` with fixed arguments and no shell, and `validate.ts` imports only `node:fs` and `node:url` beside project files. The diff holds no secret: the key identifiers in `examples.ts` are placeholders, and the mapping document says that `events[].accessKeyId` holds the identifier of a key, never the secret. The document keeps its warning that text inside logs is untrusted. `npm audit` on 092dfe2 reports 0 vulnerabilities, and `dependencies` is unchanged.
- **Suggestion:** None.
- **Status:** open

## F21: The class ignores `readOnly`, but the activity rule assumes a read-only call is always API Activity [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** docs/ocsf-aws-mapping.md:48-54 ("The rule for CloudTrail"), :134-137 and :144-149 ("What `activity_id` says")
- **Issue:** The class rule says "Only the source and the name of the event count". The activity rule says that with `readOnly` true the activity is List (5) or Read (2), and adds "Such a call is always API Activity". Nothing in the class rule makes that so. A `ConsoleLogin`, or a call on one of the two IAM lists, whose record says `readOnly: true` is Authentication, User Management or Role Management by the first rule, and gets 2 or 5 by the second. In those classes 2 and 5 are Logoff and Service Ticket Renew, Update and Disable, or Update and Remove Privileges. The event would state something the record does not, and the filter rule at :147-149 would count it as a change, where today `mutatingOnly: true` drops it and `false` returns it (`local-bundle.ts:124-125`). So the claim "it never contradicts `readOnly`" fails in this one case, and the difference is not in "Where results would differ from today". Unconfirmed against a record: neither bundle holds such an event, and AWS writes `readOnly` false for all of these calls as I know them. It can only come from a record that was altered or made by hand, which a bundle that people export themselves can hold.
- **Suggestion:** Close the gap with one sentence. Either add to rules 1 to 3 of the class rule that they hold only when `readOnly` is not true, so such a record becomes API Activity with Read or List; or say in "What `activity_id` says" which activity such a record gets in its class, and add the case to the differences table. A test citing `code-review F21` can assert the sentence.
- **Status:** accepted-risk: AWS writes `readOnly` as false for all of these calls, as far as the reviewer knows, and neither bundle holds such a record. It takes an altered or hand-made record, and nothing is converted yet.

## F22: The `errorsOnly` difference still names console sign-ins only, after the status rule was widened (AC-15) [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** docs/ocsf-aws-mapping.md:548 (differences row `errorsOnly`), :158-162 ("What `status_id` says")
- **Issue:** The fix for F14 made Failure (2) apply to any event from `signin.amazonaws.com` whose `responseElements` holds the value `Failure`. Such an event without an `errorCode` is missed by `errorsOnly` today (`local-bundle.ts:126`) and found with OCSF. The differences row was not widened with the rule: it speaks of "The 16 failed console sign-ins in the demo bundle" and says Failure holds "for them too". A reader of the row alone would take `ConsoleLogin` to be the only case. The bundles hold no other failed sign-in event, so no reference result shows it.
- **Suggestion:** In the row, say that every failed sign-in event without an error code is found, and keep the 16 console sign-ins as the example. The existing count test needs the words "The 16 failed console sign-ins" to stay.
- **Status:** accepted-risk: the row is incomplete, not wrong. "What `status_id` says", which the `errorsOnly` filter row links to, gives the full rule for every failed sign-in event.

## F23: F13 to F16 confirmed, and the activity of each of the 48 IAM calls checked [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** commit 624f14e; docs/ocsf-aws-mapping.md:65-103; whole diff, 51 files
- **Issue:** Each finding marked `resolved` after the second pass was checked against 624f14e and its test. The earlier ones (F1 to F7) still hold in the code at 092dfe2.
  - **F13:** both tables now give an activity for every call: 33 in User Management and 15 in Role Management, 48 in all. Every number and caption agrees with the list in the brief. Create (1) and Delete (3) stand only on `CreateUser` and `DeleteUser`, and on `CreateRole`, `CreateServiceLinkedRole`, `DeleteRole` and `DeleteServiceLinkedRole`. The two attack steps in the bundles are now right: `CreateAccessKey` is Add Programmatic Credentials (18) and `CreateLoginProfile` is Update (2). The verb rule is limited to API Activity, and `design.md` was corrected in the same commit. Two test cases cite `code-review F13`, and neither could pass before the fix.
  - **Meaning of each activity.** Exact: the user and role calls themselves, `ChangePassword` (8), access keys, signing certificates, SSH keys and service-specific credentials added (18) or removed (19), `EnableMFADevice` (12), `DeactivateMFADevice` (13), and the attach and detach calls. Closest fit, and true of the call: `UpdateLoginProfile` as Password Reset (9), since an administrator sets another user's password; `CreateLoginProfile` and `DeleteLoginProfile` as Update (2), since the class has no value for adding or removing a password; `PutUserPolicy`, `PutRolePolicy`, `DeleteUserPolicy` and `DeleteRolePolicy` as Attach or Detach Policies, for an inline policy; the permissions boundary, tag, key status, MFA resync and group membership calls as Update (2). None states a creation or a deletion that did not happen.
  - **Limit of the F13 test.** It checks that each number is in the class's enumeration and where Create and Delete stand. It cannot check that a caption belongs to its number, because the schema copy holds no captions. That pairing was checked here by hand against the brief.
  - **F14:** the rule covers any `signin.amazonaws.com` event, with Unknown (0) when the record shows neither result; a test cites it. `errorsOnly` reads Failure only, so Unknown changes no result. F22 is about the differences row.
  - **F15:** the `limit` row and the note on the bucket name are present and match `tools.ts:163-164` and `local-bundle.ts:381`; two tests cite it.
  - **F16:** `account` is "One value for the whole answer" in all five tables and None outside CloudTrail. `cloud.account.uid` is filled per source and never with the caller's account, and `actor.user.account.uid` or `user.account.uid` holds the caller's. This matches `accountOf`. A test cites it.
  - **Records and tracing.** `test-results.md` says 27 tests added in review, 22 of which failed before their fix, and 433 in all; 624f14e adds five tests, and the brief gives `npm test` exit 0 with 433 on 092dfe2. The hunks of 624f14e trace to F13 to F16. One added line, "A `-` that stands for a missing value … is left out", repeats the rule "Never copy the `-` from a log" for AC-15. 092dfe2 changes only this file.
  - **Other sources.** The captions F17 left open are confirmed by the brief: Create and Update for findings, Traffic (6) for DNS and flow logs, Read (1), Write (5), Delete (7) and List (8) for S3 access, and Allowed (1) and Denied (2). Still from OCSF as I know it only: `NoError` for `rcode`, S3 (1) for `databucket.type_id`, and Success (1) and Failure (2) for `status_id`.
  - **Checks.** `npm run build` exit 0 on 092dfe2 on macOS and Linux, so the `@ts-expect-error` cases of AC-1 and AC-2 hold. The trial merge with `main` at 8401823 has no conflict and passes 441 tests. The rebuild result predates f3fb18b, but `build-schema.ts`, `generate-types.ts` and `update.ts` are unchanged since.
- **Suggestion:** None.
- **Status:** open

## F24: No findings — project rules, third pass [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole diff
- **Issue:** Checked again against secure-defaults, accessibility, api-conventions and the lessons digest, which has no entries, and against the style guide; there is no `constitution.md`. The test code added by 624f14e uses 2-space indentation and camelCase. The two IAM tables keep their header rows with the new third column, and the heading order of the document is unchanged. The five decisions this change adds still match the code. Of the eleven earlier register entries, I read the four whose subject is nearest to this change (the AWS SDK import check, tests in a compiled copy, the in-memory MCP client, and the refusal of live AWS settings); nothing contradicts them. The other seven I know by file name only: they concern dependency versions, the reference results, the CI workflow and the Codex profile. The project has no lint or docs check to cite.
- **Suggestion:** None.
- **Status:** open

## F25: No findings — compliance, third pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** n/a
- **Issue:** No pack installed.
- **Suggestion:** None.
- **Status:** open
