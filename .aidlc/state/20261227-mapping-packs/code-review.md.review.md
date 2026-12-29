---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** catalog/load.ts, catalog/lookup.ts, catalog/packs.ts, tools/src/tools.ts:566-598
- **Issue:** Nothing to report. Trust boundaries the diff touches, and what was checked:
  - **User input:** the `event` argument is trimmed, lower-cased and used only as a key of a `Map` (`catalog/load.ts:49`, `catalog/lookup.ts` `lookUpEvent`). It is never executed, joined into a path or used as an object key, so `__proto__` and `toString` get `noMapping`. `catalog-lookup.test.ts` covers this with hostile strings and with non-string values.
  - **File paths:** pack file names come only from the constant `PACKS` in `catalog/packs.ts`, never from a request (`catalog/load.ts:78`).
  - **Deserialization:** packs are JSON read with `JSON.parse` and hold no code. They are cast, not validated, at load; they ship with the repository and `npm test` checks every one in `catalog/`.
  - **Errors:** the error of a missing pack names `catalog/packs/<name>` and has no stack trace.
  - **Secrets, authentication, subprocess and query construction:** none in the diff. I found no secret in it.
  - **Dependencies:** `package.json` and the lock file are unchanged; `npm audit` on 23d24c2 found 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F2: Two reasons in the AWS pack say more than the call supports (AC-6) [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** catalog/packs/aws.json:836 and catalog/packs/aws.json:310
- **Issue:** I read all 138 reasons against `description` and `detection` of their entry in `catalog/ttc.json`, and object to two. Both objections rest on my knowledge of the AWS API, which I could not look up from this session.
  - **`ecs:DeleteService` → T1578.003 (line 836):** "Deletes an ECS service, whose running containers are then stopped." The call deletes a service that still runs tasks only with `force`; without it, the call is refused until the service is scaled to zero. The reason states the stopping without that condition, where its neighbours write "can". The TTC's text says nothing about it.
  - **`sts:SwitchRole` → T1199.A002 (line 310):** "Changes from the current identity to a role and its permissions." STS has no operation `SwitchRole`; a role switch is recorded by the console sign-in service, as the entry `signin:SwitchRole` at line 618 says. The reason describes as a fact what a call of that name would do. The TTC's text for T1199.A002 does not name the event. This is the weaker objection: the reason follows the event's name.
  The other 136 claim nothing I could not find in the call's purpose or the TTC's text. The reasons are not returned by `catalog_lookup`, so a reader of the pack is the only one misled.
- **Suggestion:** Write the first as "Deletes an ECS service; with `force`, its running tasks are stopped too." Write the second as what the name says and no more, such as "Records a switch to a role; STS has no call of this name, and the console records role switches." Correcting the link itself is out of scope. No test can show either fix: AC-6 is judged by reading.
- **Status:** resolved (1339646). Both facts were checked in the AWS API reference first. No test can show it: AC-6 is judged by reading.

## F3: The deviation that shows CloudTrail events without an AWS entry has no test [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** catalog/lookup.ts:52
- **Issue:** `...((aws || cloudtrailEvents.length > 0) && { cloudtrailEvents })` adds a second condition that `design.md` section 4 does not have. `unattended-stops.md` entry 12 records it as a deviation. No test reaches it: every link of the AWS pack has an AWS entry, and the made-up pack in `tools/src/__tests__/fixtures/packs/example.json` uses only the source `exampleLog`. With `|| cloudtrailEvents.length > 0` removed, all tests in the diff would still pass. Unconfirmed: no check result shows this; `npm test` with the condition removed settles it.
- **Suggestion:** Add one entry to the made-up pack with the source `cloudTrail` and a technique that has no AWS entry, and expect `cloudtrailEvents` in the answer by ID. Or drop the condition and entry 12.
- **Status:** resolved (1339646). Test in `mapping-packs-order.test.ts`; it fails with the condition removed.

## F4: Three cases of links across packs are neither handled nor tested [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** catalog/load.ts:81-85, tools/src/__tests__/check-packs.ts
- **Issue:** None of these can happen with the AWS pack alone. Each can happen with the second pack that AC-2 promises needs no code change.
  - **`idChanged` depends on the order of `PACKS`.** `linksByEvent` keeps the first link of an event to a technique. If a pack registered before `aws.json` links the same event to `T1685.002` without `formerTechnique`, the AWS link is dropped and the answer loses `idChanged`, which AC-17 requires. `mapping-packs-source.test.ts` only registers the made-up pack after `aws.json`.
  - **The source is compared exactly, the event is not.** `lookup.ts` puts events into `cloudtrailEvents` only when `source` is exactly `cloudTrail`. A pack that writes `cloudtrail` passes `packProblems` and its events land in `otherEvents` without a word.
  - **A link repeated across two packs is listed twice.** `packProblems` finds a repeat only inside one pack. Two packs with the same source, event and technique both push the event into `eventsByTechnique`, so a lookup by ID lists it twice.
- **Suggestion:** Prefer the link that has `formerTechnique` when two packs link the same event to the same technique, and add the reversed order to `mapping-packs-source.test.ts`. For the other two, either check all packs together in `mapping-packs.test.ts` (one spelling per source, no link repeated across packs) or say in `catalog/README.md` that `source` is matched exactly and that each source has one pack.
- **Status:** resolved (1339646). `idChanged` is kept in any order of the packs; its test in `mapping-packs-order.test.ts` fails on the old `load.ts`. For the other two cases `catalog/README.md` now says that letter case matters in `source` and that the links of a source are all in one pack, and `mapping-packs.test.ts` checks that text.

## F5: Two records say that test files are unchanged which the branch changed [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261227-mapping-packs/code-complete.md:26, .aidlc/state/20261227-mapping-packs/design.md:211-212
- **Issue:** `code-complete.md` lists `score.test.ts` and `unchanged-behaviour.test.ts` under "Not changed", and the test table in `design.md` says "Not changed" for both. Commit 75f5365 changed both, and `reference-results.test.ts`: `git diff main...HEAD` shows the new criteria in their test names. Only names changed, no assertion. `test-results.md` does say that references to AC-19 and AC-20 were added to existing tests, so the records disagree with each other and two of them with the code.
- **Suggestion:** Say in `code-complete.md` that the testing phase later added criteria to the names of tests in these files, or accept the risk: the claim was true at 189a91e. Docs only, so no test can show it.
- **Status:** resolved (1339646). Records only, so no test can show it.

## F6: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change
- **Issue:** Nothing to report. Checked against:
  - **Style guide:** two-space indentation and camelCase in the new code and in the new answer fields `noMapping`, `extension`, `otherEvents` and `formerTechnique`, as the existing `idChanged` and `cloudtrailEvents`.
  - **secure-defaults:** see F1.
  - **api-conventions:** it covers REST APIs. The change adds no endpoint; the new fields are additions to an MCP tool's answer, and `techniques` is still always a list.
  - **accessibility:** there is no user interface. `catalog/list.ts` prints the label and the "no mapping" text as words, not by colour.
  - **lessons-digest:** it has no entries yet.
  - **Constitution and decision register:** `.aidlc/context/constitution.md` does not exist, and I found no decision register. `design.md` says that none of its six decisions goes to one.
  - **Tracing:** every hunk outside the records traces to T1 to T4 in `tasks.md`, to a section of `design.md`, or to the tests added in testing (75f5365). The one behaviour beyond the design is in F3. `workflow/system-prompt.md` and `workflow/guidance/aws.md` are unchanged, as T4 requires.
  - **Check results:** build, typecheck and `npm test` (3108 of 3108) exited 0 on 23d24c2; only `.aidlc/state/20261227-mapping-packs/` changed since.
- **Suggestion:** None.
- **Status:** open

## F7: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief says that `aidlc compliance list` shows no installed pack, so no control applies and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open

## F8: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, read again from the merge base with `git diff main...HEAD`; for the fixes, catalog/load.ts:81-88 and tools/src/__tests__/mapping-packs-order.test.ts
- **Issue:** Nothing new to report in the re-review. What F1 says still holds at 1339646, and the fix commit touches no trust boundary:
  - **User input:** the fix in `catalog/load.ts` changes only which of two links of the same event and technique is kept. The event is still only a key of a `Map`.
  - **File paths:** `PACKS` in `catalog/packs.ts` is still the one line `aws.json`. The path with `..` to `fixtures/packs/first.json` is in a `vi.mock` of a test, not in code the server loads.
  - **Deserialization:** `first.json` is test data, read with `JSON.parse` like the other packs.
  - **Secrets, authentication, subprocess and query construction:** none in the diff, and I found no secret in it.
  - **Dependencies:** `package.json` and the lock file are unchanged; `npm audit` on 1339646 found 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F9: The reason of rds:CopySnapshot states as fact what a call of another name does (AC-6) [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** catalog/packs/aws.json:450
- **Issue:** I read all 138 reasons again against `description` and `detection` of their entry in `catalog/ttc.json`. One more has the fault that F2 corrected for `sts:SwitchRole`. `rds:CopySnapshot` → T1486.A003 has the reason "Copies a database snapshot, and the copy can be encrypted with another key." As far as I know, RDS has no call `CopySnapshot`: the call is `CopyDBSnapshot`, and `CopySnapshot` belongs to EC2. This rests on my knowledge of the AWS API, which I could not look up from this session, and the brief gives no fact about it. The TTC's own text supports it: `detection` of T1486.A003 names `rds:CopyDBSnapshot` (`catalog/ttc.json:997`), not the event in the list. So the reason describes `CopyDBSnapshot` under a name that RDS does not document, without saying so, while the reason of `sts:SwitchRole` now does say so.
  I do not object to events whose service prefix differs from the log but whose call exists, such as `cloudwatch:DeleteLogGroup` and `cognito:SignUp`: the reason describes a real call, and `requirements.md` names this under Risks. The other 137 reasons claim nothing I could not find in the call's purpose or the TTC's text. That includes the two that F2 corrected, and `sts:GetFederationToken` and `sts:GetSessionToken`, whose "stay valid if the access key is deleted" is in `description` of T1098.001.
  Reasons are not returned by `catalog_lookup`, so a reader of the pack is the only one misled.
- **Suggestion:** Check the list of RDS actions in the AWS API reference first. If it has no `CopySnapshot`, write the reason as the name says and no more, such as "By its name, a copy of a database snapshot, which can be encrypted with another key. RDS documents this call as CopyDBSnapshot." Correcting the event name is out of scope. Or accept the risk with that reason. No test can show the fix: AC-6 is judged by reading.
- **Status:** resolved (f691318). The RDS service model of the AWS CLI 2.44.8 has no `CopySnapshot`. All 130 event names were compared with those models: the other names they lack are events of CloudShell, Identity Center and console sign-in, and `sts:SwitchRole`, whose reason says so. No test can show it: AC-6 is judged by reading.

## F10: Three records still state what the fixes of F2 and F4 changed [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261227-mapping-packs/design.md:160, .aidlc/state/20261227-mapping-packs/design.md:103, .aidlc/knowledge/decisions/mapping-entry-names-former-technique.yaml
- **Issue:** Commit 1339646 corrected section 3 of `design.md` for F4, but not the other copies of the same claim, which step 4 of the review skill asks for.
  - **`design.md:160`** says "A link of another pack to `T1685.002` has no `formerTechnique`, so its answer has no `idChanged`." Since the fix this is true only for an event that the AWS pack does not link. For `cloudtrail:StopLogging`, linked by `fixtures/packs/first.json` without `formerTechnique`, the answer has `idChanged`, and `mapping-packs-order.test.ts` expects exactly that.
  - **The knowledge entry `mapping-entry-names-former-technique`** says "links of other sources never claim a change". The same exception applies.
  - **`design.md:103`** says of each reason "It is one sentence". The two reasons that F2 corrected, at `catalog/packs/aws.json:310` and `:836`, are now two sentences each.
  No code or test is wrong. Only a reader of the records is misled.
- **Suggestion:** Add the exception to `design.md:160` and to the knowledge entry: "unless the AWS pack links the same event with `formerTechnique`". Change `design.md:103` to "It is short, one or two sentences". Or accept the risk. Records only, so no test can show it.
- **Status:** resolved (f691318). Records only, so no test can show it.

## F11: Re-review: the fixes of F2 to F5 hold at 1339646 [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** commit 1339646
- **Issue:** Each `resolved` finding was checked against its commit and its test, or its line saying why no test can show it. None is set back to `open`.
  - **F2:** `catalog/packs/aws.json:836` now reads "Deletes an ECS service. With the force option, this also works while it has running tasks.", which matches the ECS DeleteService text in the brief. `catalog/packs/aws.json:310` now reads "By its name, a change to a role and its permissions. STS documents no call with this name.", which matches the brief's fact that the STS list of actions has no SwitchRole. The status has the line saying why no test can show it.
  - **F3:** `fixtures/packs/first.json` links the CloudTrail event `example:AskForSecondFactor` to `T1621`, which has no AWS entry. The test "shows a CloudTrail event of a technique without an AWS entry by ID too (code-review F3, ...)" in `mapping-packs-order.test.ts` expects `cloudtrailEvents` and no `guidanceSource`. The brief reports that it failed with the condition removed from `lookup.ts`.
  - **F4:** `catalog/load.ts:83-86` replaces a kept link by a later one that has `formerTechnique`, at the same position, so the order of the techniques does not change. The test "does not hide that an ID was replaced (code-review F4, ...)" registers `first.json` before `aws.json`. The brief reports that it failed on the old `load.ts`. For the other two cases, `catalog/README.md` has the two sentences about `source`, and `mapping-packs.test.ts` checks them under the comment `code-review F4`.
  - **F5:** `code-complete.md:26` now says that the testing phase added criteria to the names of tests, and `design.md:211-212` says "No check changes". The status has the line saying why no test can show it.
  - **Tracing of the fix commit:** every hunk of 1339646 traces to one of F2 to F5. `test-results.md` got a row for the new test file.
  - **Check results:** on 1339646, `npm run build` and `npx tsc --noEmit` exited 0, and `npm test` in three shards exited 0 with 3110 of 3110 tests in 93 files. That is the 3108 tests in 92 files of 23d24c2 plus the two tests of `mapping-packs-order.test.ts`. `git diff 1339646 HEAD --stat` shows only `code-review.md.review.md` changed since.
- **Suggestion:** None.
- **Status:** open

## F12: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change
- **Issue:** Nothing new to report in the re-review. Checked again:
  - **Style guide:** the fix in `catalog/load.ts` and the new test file use two-space indentation and camelCase.
  - **secure-defaults:** see F8.
  - **api-conventions, accessibility:** as in F6. The fix adds no endpoint, no answer field and no output.
  - **lessons-digest:** it still has no entries.
  - **Constitution and decision register:** `.aidlc/context/constitution.md` does not exist, and I found no decision register.
  - **Records against the code:** `unattended-stops.md` entry 12 matches `catalog/lookup.ts:52`. The counts in `code-complete.md` (3,104 tests) and `test-results.md` (3,108 tests at 75f5365) are dated to their own commits. `deployment-record.md` names the build and tests of testing and sends the reader to `code-review.md` for the final code. The mismatches I found are in F10.
  - **Not repeated after the fixes:** Linux with Node 22, which the brief says ran at 75f5365. The fix changes no platform-dependent code, and the release plan waits for "Build and test" on the pull request.
- **Suggestion:** None.
- **Status:** open

## F13: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief says that `aidlc compliance list` shows no installed pack, so no control applies and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open

## F14: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, read again from the merge base with `git diff main...HEAD`; for the second fix, commit f691318
- **Issue:** Nothing new to report in the third pass. What F1 and F8 say still holds at f691318:
  - **The second fix touches no trust boundary.** `git diff 1339646 f691318` changes one `reason` string in `catalog/packs/aws.json:450`, three lines of `design.md`, one knowledge entry and this findings file. No code changed.
  - **User input:** `event` is still only trimmed, lower-cased and used as a key of a `Map` (`catalog/load.ts:49`, `:82`, and `lookUpEvent` in `catalog/lookup.ts`). A reason is not returned by `catalog_lookup`, so the new text reaches no answer.
  - **File paths:** `readData` (`catalog/load.ts:18-27`) gets pack names only from `PACKS`, which is still the one line `aws.json`. The paths with `..` are in `vi.mock` calls of two test files.
  - **Deserialization:** the packs are JSON read with `JSON.parse`.
  - **Errors:** the error of a missing file names `catalog/<name>` and has no stack trace.
  - **Secrets, authentication, subprocess and query construction:** none in the diff, and I found no secret in it.
  - **Dependencies:** `package.json` and the lock file are not in `git diff --stat main...HEAD`. The brief reports `npm audit` with 0 vulnerabilities on f691318.
- **Suggestion:** None.
- **Status:** open

## F15: Re-review: the fixes of F9 and F10 hold at f691318, and F2 to F5 still hold [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** commit f691318, and the whole change read again from the merge base
- **Issue:** Each `resolved` finding was checked against its commit and its test, or its line saying why no test can show it. None is set back to `open`, and I found nothing new that is `minor` or above.
  - **F9:** `catalog/packs/aws.json:450` now reads "By its name, a copy of a database snapshot, which can be encrypted with another key. RDS documents this call as CopyDBSnapshot." That matches the brief's fact that the RDS service model of AWS CLI 2.44.8 has no `CopySnapshot`, and `detection` of T1486.A003, which names `rds:CopyDBSnapshot` (`catalog/ttc.json:997`). The reason is still unlike the other 137, which `mapping-packs.test.ts` requires. The status has the line saying why no test can show it.
  - **F10:** `design.md:160` and the knowledge entry `mapping-entry-names-former-technique` now carry the exception "unless the AWS pack links the same event with `formerTechnique`", which is what `catalog/load.ts:86` does and `mapping-packs-order.test.ts` expects. `design.md:103` now says "short, one or two sentences"; three reasons have two sentences (`aws.json:310`, `:450`, `:836`). I found no other copy of either claim in the records, `catalog/README.md` or the knowledge entries. The status has the line saying why no test can show it.
  - **F2 to F5:** the lines and tests that F11 names are unchanged since 1339646: `git diff 1339646 HEAD --stat` shows only `aws.json` (the one reason of F9), `design.md`, the knowledge entry and this file.
  - **All 138 reasons, read a third time** against `description` and `detection` of their entry in `catalog/ttc.json`: none claims what I could not find in the call's purpose or the TTC's text.
  - **The seven other names that the service models lack** (`cloudshell:CreateEnvironment`, `cloudshell:CreateSession`, `sso-directory:AddMemberToGroup`, `sso:Federate`, `sso:StartSSO`, `signin:ConsoleLogin`, `signin:SwitchRole`): I do not object to their reasons. Five have support in `ttc.json`: T1059.009 names both CloudShell events as logged in CloudTrail, T1538 names `signin:ConsoleLogin`, T1484.002 says that a `StartSSO` call shows Identity Center being enabled, and T1199.A002 describes federated access through Identity Center. For `sso-directory:AddMemberToGroup` and `signin:SwitchRole` the reason follows the name, and T1484.002 names `sso-directory.amazonaws.com` as an event source. That these seven are events that CloudTrail records without a public API agrees with my own knowledge of AWS. Neither the author nor I looked it up.
  - **Tracing of the fix commit:** every hunk of f691318 traces to F9 or F10.
  - **One sentence in a record is loose, and I do not raise it:** the Risks table of `design.md` calls `noMapping` "one sentence with an instruction". The constant in `catalog/lookup.ts` has two sentences. Section 4 of the same file quotes the text correctly.
  - **Check results:** on f691318, `npm run build` and `npx tsc --noEmit` exited 0, and `npm test -- --shard=1/3`, `2/3` and `3/3` each exited 0, with 3110 of 3110 tests in 93 files. `git diff f691318 HEAD --stat` shows only `code-review.md.review.md` changed since.
- **Suggestion:** None.
- **Status:** open

## F16: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change
- **Issue:** Nothing new to report in the third pass. Checked again:
  - **Style guide:** two-space indentation and camelCase in `catalog/`, the new test files and the new answer fields. The second fix changes no code.
  - **secure-defaults:** see F14.
  - **api-conventions:** it covers REST APIs. The change adds no endpoint, and the new answer fields follow the existing camelCase fields of the MCP tool.
  - **accessibility:** there is no user interface. `catalog/list.ts` prints the label and the "no mapping" text as words.
  - **lessons-digest:** it has no entries yet.
  - **Constitution and decision register:** `.aidlc/context/constitution.md` does not exist, and I found no decision register.
  - **Tracing:** every hunk outside the records traces to T1 to T4 in `tasks.md`, to the tests added in testing (75f5365), or to a finding of this review (1339646, f691318). `workflow/system-prompt.md` and `workflow/guidance/aws.md` are not in `git diff --stat main...HEAD`, as T4 requires.
  - **Documents against the code:** every file outside the instance state that names `ttc.json` is in the diff and now says that the links are in the packs, or is a test that reads the file. `docs/product/` does not name `ttc.json`, which agrees with "no change needed" in `deployment-record.md`.
  - **Records against the code:** `unattended-stops.md` entry 12 matches `catalog/lookup.ts:52`. The test counts in `code-complete.md` and `test-results.md` are dated to their own commits, and `test-results.md` says that `mapping-packs-order.test.ts` came in review. The one loose sentence I found is in F15.
  - **Not repeated after the fixes:** Linux with Node 22, which the brief says ran at 75f5365. The fixes since then change one line of `catalog/load.ts`, one test file, two fixtures and texts, none of which depends on the platform, and the release plan waits for "Build and test" on the pull request. Lint and a docs check were not run: the brief says the project has none.
- **Suggestion:** None.
- **Status:** open

## F17: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief says so, and `aidlc compliance list`, run in this pass, shows all six available packs as "not installed". No control applies and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open
