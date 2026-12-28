---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** `git diff main...HEAD` (8 commits, head 03f0b9d)
- **Issue:** Checked the whole diff against `.aidlc/guidance/secure-defaults.md`. The change touches six files in `tools/src/__tests__/` and files under `.aidlc/`; no runtime code changes (the brief's `git diff --stat main -- tools/src/aws docs evaluation third_party evidence package.json package-lock.json` gave no output). Trust boundaries touched: none. No user input, file path, subprocess, query, authentication, authorization or deserialization code is added or changed. The one new import, `namesIn`, reads the schema copy that is already in the repository. No secret is in the diff: the records keep example account numbers, documentation addresses and example key IDs that were there before. No dependency changes; `npm audit` on 03f0b9d exited 0 with 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F2: AC-4 does not hold for 32 of the 48 IAM calls [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/aws-cloudtrail.test.ts:153-189; requirements.md AC-4
- **Issue:** AC-4 says a number changed to another valid one "in both the normalizer and the expected number of its test" fails a test. For the 32 IAM calls outside the new 16-row table, the expected number is parsed from `docs/ocsf-aws-mapping.md` (line 154) and the names are sliced off (line 164), so a call moved to another activity in both `tools/src/aws/iam-calls.ts` and the document passes. `test-results.md` ("Limit") records this with `PutUserPolicy`, and `unattended-stops.md` stop 7 records it as an unattended interpretation of AC-4. The limit is narrower than it sounds: each of the 16 activity objects in `iam-calls.ts` has its number compared with a name by one call, so a wrong number in an activity is caught; only a wrong call-to-activity assignment made in both places is not. No person has confirmed the interpretation.
- **Suggestion:** Either accept the risk with the reason given in stop 7 (comparing the document with the names is out of scope), or extend the table at lines 170-186 to all 48 calls with their names written by hand, which closes it without reading the document.
- **Status:** accepted-risk — design decision 3 chose one call for each activity and rejected a second list of 48. A wrong call in the normalizer alone still fails. The limit is stated in `test-results.md`, `deployment-record.md` and entry 7 of `unattended-stops.md`.

## F3: The criterion comments trace to no task and do not match what the blocks compare [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** commit 6a96f8d: tools/src/__tests__/aws-cloudtrail.test.ts:70, :227, :247; aws-dns.test.ts:21; aws-flow-logs.test.ts:24-26 hunk; aws-guardduty.test.ts:24-26 hunk; aws-s3-access.test.ts:22-24 hunk
- **Issue:** The eight `// Official names: 20261228-aws-event-names/AC-n` comments were added in the testing commit and trace to no task in `tasks.md` (T1 to T4 do not ask for them). They are comments only, so this is a reformat-level hunk. Three of them are also inaccurate in the CloudTrail file: (a) line 70 cites AC-1 and AC-3, but the block also holds the table of 16 IAM calls, which is the AC-2 coverage for User and Role Management; (b) the block "the class of a CloudTrail event" (line 192) has no comment, yet lines 213-224 are the only place the Unknown activity is compared in all four CloudTrail classes, and line 198 compares Read; (c) the block "a flow record with gaps" and "an S3 request with gaps" hold the only Unknown comparisons for `action_id` and the S3 activity and are not cited either. The earlier convention in these files puts the criterion in the `describe` title, not in a comment above it.
- **Suggestion:** Add AC-2 to the comment at line 70, and add a comment (or the ID in the title) to the three uncited blocks. No test can show a comment-only change.
- **Status:** resolved (a43f0d8) — comments only, so no test can show it. AC-2 is added to the first CloudTrail block, and the three uncited blocks have a comment.

## F4: Two names still stand only in comments in the CloudTrail tests [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/aws-cloudtrail.test.ts:277 and :365
- **Issue:** `expect(...event.status_id).toBe(1); // Success` (line 277) and `activity_id: 99, // Other` (line 365) keep the name in a comment that no test reads, which is the problem the roadmap item describes. Both numbers are compared with their names elsewhere in the file, so AC-2 is met; the design also says comments are removed only "where the name is now compared". The cost is that a maintainer reading these two tests sees a name that nothing checks, beside rows where the name is checked.
- **Suggestion:** Compare `names.status_id` and `names.activity_id` in these two tests and drop the comments, or accept as it is with the design's reason.
- **Status:** resolved (a43f0d8) — both names are compared, and so are three more in `aws-guardduty.test.ts` (High, Create, Unknown). The changed assertions are the test: with these names replaced in a temporary copy of the schema, all four tests failed.

## F5: No further findings — adversarial [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** `git diff main...HEAD`; requirements.md, design.md, tasks.md, code-complete.md, test-results.md, deployment-record.md, unattended-stops.md
- **Issue:** What was checked beyond F2 to F4. **Criteria.** AC-1: eight tests compare the whole of `names`, one for each class, in the five source files (cloudtrail :95, :113, :129, :145; guardduty, dns :46, flow logs, s3). AC-2: every row of the "Numbers to cover" table was traced to a comparison, and the table was read against `tools/src/aws/*.ts`; no normalizer can give a number that the table leaves out (CloudTrail activities and statuses, the 11 and 5 IAM activities, GuardDuty 0/1/2 and 0/2/3/4/5, flow actions 0/1/2/99, S3 0/1/5/7/8/99 and 1/2, the 20 DNS results and 99). AC-3: every expected name is a literal in a test file; only `convertOne` calls `namesIn`. In the DNS table the name defaults to the expected text of the same row, which is also written by hand. AC-5 and AC-6: the brief's diff of the runtime, docs, evaluation and package paths is empty, and `npm test` exited 0 on 03f0b9d (1020 passed on macOS; 1019 passed and 1 skipped on Linux, Node 22.24.0). **The soft check.** `expect.soft` in `tools/src/__tests__/aws-convert.ts:30` still fails the test; its callers (`convertOne` in `ocsf-mapping.test.ts:532` and `aws-guardduty.test.ts`, `convertLine` in the other four) all call it inside a running test, and no test file uses concurrent tests. `npm run build` (tsc, tests included) exited 0 on 03f0b9d. **Tests that pass with the code removed.** None found: a missing name is `undefined` or the fixed no-name text, neither of which equals an expected name. **Hunks.** Every hunk in the six test files traces to T1, T2 or T3, except the comments in F3. The knowledge entry matches design decision 1 and 2. **Records.** The counts in `test-results.md` agree with the files: 70 CloudTrail and 29 DNS tests, and the failed-test counts of the five AC-4 trials match the rows that hold each number (2, 3, 2, 1, 4). 85 cases in the design plus the four constant numbers make the 89 in `test-results.md`. `git diff f0b85e2 6a96f8d -- tools` shows comments only, as `test-results.md` says, and 03f0b9d touches only two state files. "Build and test" in `deployment-record.md` is the job name in `.github/workflows/ci.yml`. Unconfirmed: the 89 replaced-name cases, the five AC-4 trials and the `PutUserPolicy` trial were run in the testing phase on f0b85e2 and not repeated on 03f0b9d; since only comments changed in between, repeating them in a temporary copy would settle it, and nothing suggests a different result.
- **Suggestion:** None.
- **Status:** open

## F6: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** `.aidlc/guidance/` always-read layers, `.aidlc/context/style-guide.md`, `.aidlc/knowledge/decisions/`
- **Issue:** Read `secure-defaults.md`, `accessibility.md`, `api-conventions.md` and `lessons-digest.md` (a stub with no entries). The change has no user interface and no REST API, so the accessibility and API layers do not apply. `.aidlc/context/constitution.md` does not exist. Style guide: the new code uses 2-space indentation and camelCase (`kindOf`, `classUid`, `names`); the snake_case names are OCSF field names that were there before. Decisions: the change agrees with `ocsf-names-of-whole-event` (each class has a test that compares all names of an event) and `ocsf-names-beside-enum`, and the new entry `aws-tests-get-names-from-convert-one.yaml` states what the code does. The project has no lint or docs check, and `verify.command` is not set, as the brief says.
- **Suggestion:** None.
- **Status:** open

## F7: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** `aidlc compliance list`
- **Issue:** No pack installed, per the brief's check result, so there is no control to apply and no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open
