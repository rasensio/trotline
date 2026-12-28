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

## F8: No findings — security, re-review [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** `git diff main...HEAD` (10 commits, head 7306afa); fix commit a43f0d8
- **Issue:** Read the whole change again from the merge base against `.aidlc/guidance/secure-defaults.md`. Since the first pass, a43f0d8 changed four test files in `tools/src/__tests__/` and 7306afa added only `code-review.md.review.md`. Trust boundaries touched: none. No user input, file path, subprocess, query, secret, authentication, authorization or deserialization code is added or changed. The brief's `git diff --stat main -- tools/src/aws docs evaluation third_party evidence package.json package-lock.json` on 7306afa gave no output, and `git diff --stat main HEAD` over the same paths plus `.github`, `tools/src/__tests__/ocsf` and `ocsf-mapping.test.ts` gave none here. No secret is in the diff: the test records hold example account numbers, documentation addresses and placeholder key IDs. No dependency changes; `npm audit` on 7306afa exited 0 with 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F9: Two blocks that compare names since the fix carry no criterion comment [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** commit a43f0d8: tools/src/__tests__/aws-cloudtrail.test.ts:346 (assertion at :380); tools/src/__tests__/aws-guardduty.test.ts:149 (assertion at :178)
- **Issue:** The fix of F4 added `expect(names.activity_id).toBe("Other")` to the block "a CloudTrail event with gaps" and `expect([names.activity_id, names.severity_id]).toEqual(["Create", "Unknown"])` to the block "a finding with gaps". Neither block has the `// Official names: 20261228-aws-event-names/AC-2` comment that every other block comparing names has. The message of a43f0d8 says for F3 that "the comments with criterion IDs name every block that compares names"; that does not hold for these two. Comments only, and both numbers are also compared in blocks that are cited, so no criterion is affected. F3 itself stays resolved: the four changes it asked for are in a43f0d8.
- **Suggestion:** Add the AC-2 comment above both `describe` lines, or accept it: the comparisons in these two blocks are not the only ones for their numbers. No test can show a comment-only change.
- **Status:** accepted-risk — comments only. Both numbers are also compared in blocks that have the comment, so no criterion depends on these two.

## F10: No further findings — adversarial, re-review [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** `git diff main...HEAD` (head 7306afa); a43f0d8; requirements.md, design.md, tasks.md, code-complete.md, test-results.md, deployment-record.md, unattended-stops.md; tools/src/aws/*.ts
- **Issue:** What was checked beyond F9.
  - **Earlier findings.**
    - F3, resolved (a43f0d8): confirmed. `git diff 03f0b9d a43f0d8` adds AC-2 to the comment at `aws-cloudtrail.test.ts:70` and a comment above "the class of a CloudTrail event" (:192), "a flow record with gaps" (`aws-flow-logs.test.ts:95`) and "an S3 request with gaps" (`aws-s3-access.test.ts:116`). Its status says why no test can show it.
    - F4, resolved (a43f0d8): confirmed. `aws-cloudtrail.test.ts:278-279` compares `[1, "Success"]` and :380 compares `"Other"`; the two comments are gone. The fix is itself test code, so the changed assertions are its test, as the status says. The brief's trial bears this out: with Success, Other, High, Create and Unknown replaced in a copy of the schema, the four changed tests all failed, each showing the replaced and the expected name. The three GuardDuty changes (:106-115, :166-178) are outside F4's Section but are the same defect, and the status names them; they trace to F4.
    - F2, accepted-risk: reasonable for a minor finding. The reason matches design decision 3; the limit is stated in `test-results.md` ("Limit"), `deployment-record.md` ("Known and left as it is") and stop 7 of `unattended-stops.md`. Read against `tools/src/aws/iam-calls.ts`: each of the 11 user and 5 role activity objects is reached by one row of the table at `aws-cloudtrail.test.ts:170-186`, so a wrong number in an activity fails; only a call given another activity in both the code and the document passes. The interpretation was made unattended and no person has confirmed it; that remains for whoever reads stop 7.
  - **Criteria, read again on 7306afa.**
    - AC-1: eight whole-`names` comparisons (cloudtrail :95, :113, :129, :145; guardduty :55; dns :46; flow logs :56-63; s3 :55-62).
    - AC-2: each value the normalizers can give was traced from `cloudtrail.ts`, `iam-calls.ts`, `guardduty.ts`, `dns.ts`, `flow-logs.ts` and `s3-access.ts` to a comparison with a literal name; none is left out, and the table in `requirements.md` omits none.
    - AC-3: every expected name is a literal; only `convertOne` (`aws-convert.ts:32`) calls `namesIn`.
    - AC-5, AC-6: the runtime, docs, evaluation and package paths do not differ from `main`. `npm run build` exited 0 and `npm test` exited 0 on 7306afa (macOS, Node 24.15.0: 31 files, 1020 passed; Linux arm64, Node 22.24.0: 1019 passed, 1 skipped).
  - **Leftover comments.** No name stands only in a comment any more in the five `aws-*.test.ts` files; the comments that remain say more than a name.
  - **Tests that pass with the code removed.** None: a missing name is `undefined` or the fixed no-name text of `names.ts:8`.
  - **The soft check.** `expect.soft` (`aws-convert.ts:30`) is reached only from inside running tests, including `ocsf-mapping.test.ts:532`.
  - **Hunks.** Every hunk in the six test files traces to T1, T2, T3, F3 or F4. The new knowledge entry matches design decisions 1 and 2.
  - **Records.** a43f0d8 added no test, so the counts stand: 1,020 tests, 16 of them new (`code-complete.md`); 70, 30, 29, 15 and 29 per source file, and the failed-test counts 2, 3, 2, 1, 4 still match the rows holding each number on the head (`test-results.md`). `test-results.md` names f0b85e2 as the tested code and says its phase added only comments; both are still true of that phase, and the later change to four tests is recorded in this file. "Build and test" in `deployment-record.md` is the job name in `.github/workflows/ci.yml`. No claim in the records was made false by the fix, so no copy needed correcting.
  - **Not repeated.** Unconfirmed: the 89 replaced-name cases, the five AC-4 trials and the `PutUserPolicy` trial ran on f0b85e2 and were not repeated on 7306afa. The commits since changed comments and added assertions to four tests; an added assertion cannot make a failing trial pass. Repeating the trials in a temporary copy of 7306afa would settle it.
- **Suggestion:** None.
- **Status:** open

## F11: No findings — project rules, re-review [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** `.aidlc/guidance/index.yaml` always-read layers, `.aidlc/context/style-guide.md`, `.aidlc/knowledge/decisions/`
- **Issue:** Read again `secure-defaults.md` and `lessons-digest.md` (still a stub with no entries); the accessibility and API layers do not apply, since the change has no user interface and no REST API. `.aidlc/context/constitution.md` does not exist. Style guide: the lines added in a43f0d8 use 2-space indentation and camelCase. Decisions: the change agrees with `ocsf-names-of-whole-event.yaml` and `ocsf-names-beside-enum.yaml`, and `aws-tests-get-names-from-convert-one.yaml` states what `convertOne` does. Review skill, step 4: each resolved finding names its commit, and each status gives the line about its test. Lint or docs check: not run, the project has none; `verify.command` is not set, so there is no receipt, as the brief says.
- **Suggestion:** None.
- **Status:** open

## F12: No findings — compliance, re-review [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** `aidlc compliance list`
- **Issue:** No pack installed, per the brief's check result on 7306afa, so there is no control to apply and no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open
