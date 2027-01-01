---
artifact: code-review.md
reviewer: aidlc-reviewer
---

Whole-change review of `20261227-okta-source`, fourth pass. Range: `git diff main...HEAD`, `main` at 0d43caa, HEAD 64b8337. F1 to F6 are the blocks of the first pass (HEAD 5fcdcdd then), F7 to F11 those of the second (HEAD 81edea6 then) and F12 to F16 those of the third (HEAD b867518 then), kept as they were. F17 to F20 are new.

What this pass found for the earlier blocks:

- **F2, F3, F5, F8, F9, F10 and F14 hold as `resolved`.**
  - Commit 96822d7 makes the changes of F2, F3 and F5. F3 has its test in `okta-source.test.ts` and F5 in `okta-pack.test.ts`, each citing the finding. The test for F2 came with F8.
  - Commit 073419d makes the changes of F8, F9 and F10. The test in `okta-mapping.test.ts` cites F2 and F8, and the one in `okta-pack.test.ts` cites F9. F10 is wording and has its one line in place of a test.
  - Commit 9091892 makes the change of F14. Its test in `before-bundle-manifest.test.ts` cites the finding and builds the expected sentence from `NEW_SOURCES`, so it fails on the sentence from before the fix. The same commit lists `evaluation/README.md` as a design fault and corrects the count in `code-complete.md`, `test-results.md` and `deployment-record.md`.
- **The `accepted-risk` of F4 is sound.** I counted the files of `git diff --stat main...HEAD` on 64b8337: 31 outside `.aidlc/`, which are the 16 listed, 12 of Okta and the 3 registrations.
- **The `accepted-risk` of F15 is sound for a `minor` finding.** The manual's own table of stages says that Stage 4 is finished only when an incident without AWS data passes, and `README.md` and `docs/bundle-manifest.md` say today how an Okta export loads. For `docs/product/architecture.html` I confirmed only that the words "AWS tool" are in the page (`git log -S`, added in 2ed79f7 and never removed). I did not read the sentence: the page is too long to read in one part.
- **Check results.** `npm run build` and `npm test` exit 0 on 64b8337 (macOS, Node 24.15.0: 4,226 of 4,226 tests; Linux arm64, Node 22: 4,225 pass, 1 skipped). `npx tsc --noEmit` exit 0 was run on the same content just before it was committed. No finding below rests on a failing check.
- **New in this pass:** one `minor` finding under adversarial, F18, about a line in `unattended-stops.md`. Nothing new under security or project rules.
- **Looked at and not counted:**
  - `code-complete.md` and `test-results.md` give the test counts of their own phases (4,206 and 4,221) and say that Linux was not used. They are records of those phases.
  - The manual says that `cloudtrail-mgmt.jsonl` is required. That was already untrue for a bundle with a manifest before this change.
  - The citations `code-review F4` and `code-review F13` in `okta-normalizer.test.ts` are from an earlier instance (commits 325050d and d21cdb6), not from this review.

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** tools/src/okta/system-log.ts, tools/src/okta/event-types.ts, tools/src/backends/okta-shape.ts, tools/src/backends/sources.ts, catalog/packs/okta.json
- **Issue:** No vulnerability found, and no secret in the diff. The trust boundaries the change touches, and what was checked at each:
  - **Untrusted log content.** Every value is type-checked before use (`text`, `finite`, `address`), and keys are read with `get`, which finds own names only. Reading found no input that makes the normalizer throw.
  - **Reason and error texts.** The four reasons in `system-log.ts` are fixed text. The change adds no error message.
  - **Limits.** The regular expressions in `readTime` and `findRole` are linear. The lists built from `target` and `request.ipChain` are not kept and not returned. The change adds no cap on the length of a returned value, and the other sources have none either.
  - **Scope.** It comes only from the manifest. `metadata.tenant_uid` is written from it and never read from the record (`okta-source.test.ts`, "is not read from the record").
  - **Who acted and what was changed.** `readCaller` reads only `actor`; `findUser`, `findRole` and `readResources` read only `target`.
  - **Gap words.** A gap is decided from the original record through `isSupplied`, so planted words cannot fake one.
  - **Hidden secrets and the untrusted mark.** These are applied by the shared exit of the tools, which the change does not touch. I did not read that exit in full. I rest on `okta-source.test.ts`, "what protects the evidence", in `npm test` (commit 3c891a2, exit 0). It plants a token in the user name, the display name, the user agent and the failure reason. It plants none in the application name of a single sign-on, which is returned as `service`.
  - **File paths, subprocesses, queries, authentication, deserialization beyond `JSON.parse`, dependencies.** None added. `npm audit` reports 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F2: The list of ties to AWS leaves out the imports of okta-shape.ts [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** docs/ocsf-okta-mapping.md, "Ties that needed no change"; tools/src/backends/okta-shape.ts:13-15
- **Issue:** The document names one tie to AWS code: `isAddress` in `tools/src/aws/fields.ts`. The format file has more. `okta-shape.ts` imports `./event-values.js`, which imports `../aws/cloudtrail.js` and `../aws/fields.js`. It also imports `./gaps.js`, which imports `../aws/dns.js`, `../aws/fields.js`, `../aws/flow-logs.js` and `../aws/s3-access.js`. So the Okta source loads five AWS modules through shared files, and the third user story of `requirements.md` asks for exactly this knowledge ("what still ties the project to AWS"). No file changed for it, so AC-17 is not broken.
- **Suggestion:** Add one bullet to "Ties that needed no change" naming `event-values.ts` and `gaps.ts` and the AWS modules they bring in.
- **Status:** resolved (96822d7). The test came with F8 (073419d).

## F3: No test shows what the documents say about an Okta file that cannot be opened [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** README.md:209; docs/bundle-manifest.md:102; docs/ARCHITECTURE.md ("What could not be read"); tools/src/__tests__/okta-source.test.ts
- **Issue:** Three documents now say that an Okta file which cannot be opened makes the source `failed`, that `coverage` has `notLoaded`, and that the other files still answer. Reading `tools/src/backends/local-bundle.ts:229-248` confirms it, because the rule is `needsManifest`, which is true for `okta`. No test in the diff asks it for `okta`. Entry 5 of `unattended-stops.md` names giving Okta a fixed file name as the way to switch that decision. That switch would make all three sentences false with `npm test` still passing.
- **Suggestion:** Add one case to `okta-source.test.ts`: two listed Okta files, one of them a folder or a link to nothing. Assert `state: "failed"` in `list_sources`, `notLoaded` in `coverage` of `evidence_search`, and the events of the other file.
- **Status:** resolved (96822d7), with a test in `okta-source.test.ts`. It fails in a copy where `okta` has a fixed file name.

## F4: The list of design faults is compared with a hand-written list, not with the branch [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/okta-mapping.test.ts:190-216; requirements.md AC-17
- **Issue:** AC-17 says "The list is compared with the files of the pull request." The test compares the table in the document with the constant `FILES` in the same test. The comparison with the branch was made by hand in the testing phase. I repeated it with `git diff --stat main...HEAD`: the 14 listed files, the Okta files and the three registrations are exactly what the branch changes outside `.aidlc/`. A fix commit made in this phase that touches another shared file would pass `npm test` unlisted.
- **Suggestion:** After the last fix of this phase, repeat the comparison against `git diff --name-only main...HEAD` and record it in `code-review.md`. Or mark this `accepted-risk`, with the reason that the check is by hand by design.
- **Status:** accepted-risk. The comparison is by hand by design: a test cannot know the base of a branch. Repeated on 96822d7 with `git diff --name-only main...HEAD`: 30 files outside `.aidlc/`, which are the 15 listed, 12 of Okta and the 3 registrations. Again on 9091892: 31 files, with 16 listed.

## F5: catalog/README.md still describes a catalog with one pack [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** catalog/README.md (the table of files at the top, the row for `source` under "Mapping packs", and "Files"); docs/ocsf-okta-mapping.md, "Ties that needed no change"
- **Issue:** `.aidlc/guidance/removing-a-feature.md` says that when a feature changes what it covers, the text it shares with others is checked, because "it may no longer be true for all of them". The catalog now loads two packs. `catalog/README.md` lists only `packs/aws.json` in its table and in its file tree, and gives `cloudTrail` as the only example of a `source`. The change knows this and leaves it, as a tie "that needed no change". AC-18 does not protect this file, and AC-17 allows the change when it is listed as a design fault.
- **Suggestion:** Add `packs/okta.json` to the table and the file tree of `catalog/README.md`, and add the file to "Design faults" in the document and to `FILES` in `okta-mapping.test.ts`. Or mark this `accepted-risk`, with the reason for leaving a user document out of date.
- **Status:** resolved (96822d7), with a test in `okta-pack.test.ts`. `catalog/README.md` is now a listed design fault.

## F6: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief reports that `aidlc compliance list` shows none, so no control was applied and no compliance file is written.
- **Suggestion:** None.
- **Status:** open

## F7: No findings — security, second pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** tools/src/tools.ts:141-172 and 366-379; tools/src/secrets/hide.ts:320-418; tools/src/backends/okta-shape.ts; tools/src/okta/system-log.ts; tools/src/backends/not-shown.ts
- **Issue:** No vulnerability found, and no secret in the diff. This pass read in full the shared exit that F1 rested on a test for. The Okta fields do go through it:
  - **One way out.** `registerTool` (tools.ts:366) is the only place that calls `server.registerTool`, and all ten tools use it. It writes the whole answer through `json` (tools.ts:158), and turns every error into one from `withoutSecrets`.
  - **Every text is searched, whatever its field.** `json` runs `hideInJson` over the finished text of the answer. Its `walk` (hide.ts:320) visits each JSON string, names and values alike, and runs the pattern of every kind of secret on it. Only the hiding by name depends on the field. So a token in the application name returned as `service` is found by the same code as one in `userAgent`, also as a group key of `evidence_aggregate` and in the line that `get_original` returns.
  - **The mark is outside the data.** `json` adds `logValues` after the secrets are hidden and beside the data, so no Okta value can change it. Only `catalog_lookup` has none, and it returns no evidence: the Okta pack is text of this project.
  - **Names from the record.** The names in `notShown` are chosen by whoever wrote the log. `not-shown.ts` limits their number and length, and they leave through the same exit.
  - **The range does not touch this code.** `git diff --stat main...HEAD` lists no file under `tools/src/secrets/`, and not `tools/src/tools.ts`.
  - **The test gap that F1 named stays, and is not a finding.** No test plants a secret in the application name. Because the exit does not know the fields, such a test would repeat what "hides a secret in every answer" in `okta-source.test.ts` already shows for four fields (`npm test`, 81edea6, exit 0).
  - **A log value can equal a fixed word.** An application whose display name is `Okta` is grouped and filtered with the fixed service `Okta` of every other event. Only an administrator of the Okta organisation can name an application, and the answer is marked as untrusted, so this is not counted.
  - **The rest of F1 was read again and holds:** type checks before use, own names only, fixed reasons, the scope from the manifest only, and who acted kept apart from what was changed. No file path, subprocess, query, credential or package is added. `npm audit` reports 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F8: The new sentence about AWS files names five, and the code for Okta loads at least six [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** docs/ocsf-okta-mapping.md:338-340, "Ties that needed no change"; tools/src/aws/cloudtrail.ts:32; the status line of F2
- **Issue:** The sentence added for F2 says that `event-values.ts` and `gaps.ts` import `cloudtrail.ts`, `dns.ts`, `fields.ts`, `flow-logs.ts` and `s3-access.ts`, and "So the code for Okta loads these AWS files too". The direct imports are right. But `tools/src/aws/cloudtrail.ts:32` imports values from `./iam-calls.js`, so `tools/src/aws/iam-calls.ts` is loaded too, and the list is one short. The third user story asks for what still ties the project to AWS. The status of F2 gives as its reason for no test that "nothing else in the project lists them". A helper does: `reachedFrom` in `tools/src/__tests__/imports.ts`, which `okta-normalizer.test.ts` already uses for `system-log.ts`. F2 stays `resolved`, because the commit did what its suggestion named.
- **Suggestion:** Name `iam-calls.ts` in the bullet. Then either add a test in `okta-mapping.test.ts` that compares the files under `tools/src/aws/` in `reachedFrom("tools/src/backends/okta-shape.ts")` with the bullet, or mark this `accepted-risk` with the reason.
- **Status:** resolved (073419d), with a test in `okta-mapping.test.ts` that compares the sentence with the imports. It fails on the text before the fix. It also stands for F2.

## F9: `catalog_lookup` finds no technique for an Okta event asked in the form that its description gives [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** catalog/load.ts:52 and catalog/lookup.ts:109-117 (both unchanged); tools/src/tools.ts:617 (unchanged); catalog/packs/okta.json; docs/ocsf-okta-mapping.md, "Techniques" and "Ties that needed no change"; tools/src/__tests__/okta-pack.test.ts
- **Issue:** The argument `event` of `catalog_lookup` is described as "Service and operation of a recorded API call, e.g. signin:ConsoleLogin". An Okta event is returned with `service: "Okta"` and `operation: "user.session.start"`. `lookUpEvent` compares the whole text after `trim` and lower case, and the pack holds `user.session.start`. So `Okta:user.session.start` gives `noMapping`, and only the bare event type gives the techniques. The document says so for people ("takes the event type as it is"), but the agent reads only the description, and an Okta-only bundle returns no `guidance`. AC-14 is met: its test asks with the bare type. AC-18 forbids changing the description, and advice for the agent is out of scope. What is missing is the record: "Ties that needed no change" names the description of `list_sources` and not this one, and no test fixes what the other form answers. Whether an agent really asks in that form was not tried.
- **Suggestion:** Add a bullet to "Ties that needed no change" that names the description of `catalog_lookup` and what `Okta:<event type>` answers. Add one assertion to `okta-pack.test.ts` that this form gives `noMapping`, so that the behaviour is known and a later change is seen. Or mark this `accepted-risk`, with the out-of-scope line of `requirements.md` as the reason.
- **Status:** resolved (073419d): the document has the tie, and a test in `okta-pack.test.ts` fixes what both forms answer. The behaviour itself stays, because AC-18 does not allow another description. The release plan names it as known.

## F10: README.md still says that catalog_lookup maps CloudTrail events [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** README.md:89; docs/ARCHITECTURE.md:27 (the diagram)
- **Issue:** `.aidlc/guidance/removing-a-feature.md` says: "When a statement about a feature is corrected, also after a review finding, look for every other file that repeats it." F5 corrected `catalog/README.md`, which described a catalog with links for AWS only. Two places repeat that in other words and were not changed. `README.md:89` describes the tool as "`catalog_lookup`: map CloudTrail events to TTC and MITRE ATT&CK techniques". The diagram in `docs/ARCHITECTURE.md:27` shows the catalog as "MITRE ATT&CK 20.2 + AWS links". Both are still true, and both now read as the whole of what the catalog links. Both files are already listed as design faults, so AC-17 allows the change, and AC-18 does not protect them. The test added for F5 reads only `catalog/README.md`. One more copy was looked at and is not counted: `deployment-record.md` lists the documents "Updated during implementation" without `catalog/README.md`, which is true as written.
- **Suggestion:** Change `README.md:89` to say recorded events, such as those of CloudTrail and the Okta System Log, and the line of the diagram to name the mapping packs. No test can show wording; say so on the status. Or mark this `accepted-risk` with the reason.
- **Status:** resolved (073419d). No test: it is wording, and both old texts were true but incomplete.

## F11: No findings — compliance, second pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief reports that no compliance pack is installed, so no compliance check was run, no control was applied, and no compliance file is written.
- **Suggestion:** None.
- **Status:** open

## F12: No findings — security, third pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** tools/src/okta/system-log.ts; tools/src/okta/event-types.ts; tools/src/backends/okta-shape.ts; tools/src/backends/records.ts, gaps.ts, event-values.ts and not-shown.ts; tools/src/fields.ts; tools/src/guidance.ts; tools/src/scope-policy.ts; the diff of 073419d
- **Issue:** No vulnerability found, and no secret in the diff. The input is untrusted log content, so the three Okta files were read again in full, with the shared code that their values pass through. `tools/src/tools.ts` and `tools/src/secrets/hide.ts` were not read again: for them I rest on F7, on `git diff --stat main...HEAD`, which lists neither, and on `okta-source.test.ts`, "what protects the evidence", in `npm test` (b867518, exit 0).
  - **No record makes the normalizer throw.** This matters because `records.ts` stops the whole search on a fault of a normalizer. `readTime` checks for an invalid date before `toISOString`, which would throw on one. `JSON.parse` is caught. The lookups by a value of the record (`EVENT_TYPES`, `STATUS`, `FACTOR_TYPES`) are maps, so `constructor` or `__proto__` as an event type finds nothing. `get` reads own names only, and returns nothing for a value that is no object. A record nested too deep to be written again is given as an object, and the normalizer takes it.
  - **The stand-in time does not leave.** A record without a usable time is converted with `1970-01-01T00:00:00Z`, and `eventTime` is read from the record, not from that event (`okta-source.test.ts`, "without a usable time are returned as written").
  - **No text of an Okta file is followed.** `GUIDES` in `guidance.ts` names the AWS sources one by one, and `okta` is not among them. An Okta-only bundle returns no `guidance`, and a test asserts it.
  - **Scope.** The policy reads the accepted sources from `SCOPED_SOURCES`, so an Okta file with an unknown scope is `blocked` until `okta` is accepted. Nothing in the record reaches the scope.
  - **Filters.** The value for the filter `actor` holds the name and the ID, not the display name that a user can choose. This is the form that `ocsf-shape.ts` already uses.
  - **The fix commit 073419d** adds wording in three documents and two tests that read files of this repository. It adds no input, path, subprocess or package. The test records stay synthetic: `okta-fixtures.test.ts` checks the addresses, domains and IDs, also the ID of an API token.
  - **The rest of F1 and F7 holds:** fixed reasons, linear regular expressions, who acted kept apart from what was changed, and gaps decided from the original record. `npm audit` reports 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F13: No findings — adversarial, third pass [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** the whole range, read again from 0d43caa; requirements.md AC-1 to AC-22; tasks.md T1 to T7
- **Issue:** Nothing new. What was checked:
  - **The criteria.** Each of AC-1 to AC-17, AC-19 and AC-20 has a test that I read, and `npm test` exits 0 on b867518. AC-18, AC-21 and AC-22 are checks by hand, recorded in `code-complete.md` and `test-results.md`. `git diff --stat main...HEAD` lists no file under `evidence/`, no package file, and none of `tools/src/tools.ts`, `tools/src/list-sources.ts`, `tools/src/normalizer.ts`, `tools/src/ocsf/`, `workflow/` and `adapters/`.
  - **The code against the document.** The table of event types, the results, the expected fields and the returned fields in `docs/ocsf-okta-mapping.md` agree with `event-types.ts`, `system-log.ts` and `okta-shape.ts`. The pack has 22 links from 21 event types, and the document has a reason for each of the other 23.
  - **Edge cases.** These were read for: a target that is no list, a result or an ID of the wrong type, planted gap words, an unknown type without a time, a time with an offset, and a record that is one JSON list. The code handles each as the document says, and each has a test.
  - **Tests that would pass without the code.** None found. The test for F8 fails when the bullet is removed or when no AWS file is reached. The test for F9 fixes both answers of `catalog_lookup`.
  - **Every hunk traces.** The 30 files outside `.aidlc/` trace to T1 to T6. The hunks of 96822d7 trace to F2, F3 and F5, and those of 073419d to F8, F9 and F10.
  - **Two things were looked at and are not counted.** The third assertion of the test for F9 expects a line break at one place of the Markdown, so rewrapping that paragraph fails a test about behaviour. `signInResult` is given for every Authentication event but a sign-out, also for a factor check. That is the rule that `ocsf-shape.ts` already has, and the document states it.
  - **The open question stays with a person:** the two changed stored answers of `list_sources` (`unattended-stops.md`, entry 6). Entry 7, the parent techniques, is recorded the same way.
- **Suggestion:** None.
- **Status:** open

## F14: evaluation/README.md still says that the frozen-answer test leaves out only the entry of `ocsf` [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** evaluation/README.md:315 (not changed by the branch); evaluation/__tests__/before-bundle-manifest.test.ts:28-34; docs/ocsf-okta-mapping.md:312
- **Issue:** `.aidlc/guidance/removing-a-feature.md` asks for every file that describes a changed feature to be listed and read. The branch changed `before-bundle-manifest.test.ts` so that it leaves out the entries of `ocsf` and `okta` (`NEW_SOURCES`). `evaluation/README.md:315` describes this test: "It leaves out only the entry of `ocsf` in `list_sources`, which is new." After this change the sentence is false. The design-fault row for the test in `docs/ocsf-okta-mapping.md` even quotes the old rule ("It left out only the entry of `ocsf`"). A search over the tree finds the sentence in no test, so `npm test` passes with it. AC-18 does not protect the file, and AC-17 allows the change when the file is listed as a design fault.
- **Suggestion:** Change the sentence to name both entries, for example "It leaves out only the entries of `ocsf` and `okta` in `list_sources`, which came later." Add `evaluation/README.md` to "Design faults" in the document and to `FILES` in `okta-mapping.test.ts`. In the same commit, correct the count of 15 listed files in `code-complete.md` and wherever else the instance records repeat it. No test can show wording; say so on the status. Or mark this `accepted-risk` with the reason.
- **Status:** resolved (9091892), with a test in `before-bundle-manifest.test.ts`. `evaluation/README.md` is now a listed design fault, the 16th.

## F15: The product manual still gives AWS logs as the only evidence today, and a non-AWS sign-in service as planned [minor] [accepted-risk]
- **Lens:** project rules
- **Severity:** minor
- **Section:** docs/product/manual.html:29, the table under "What it is, and what it is not", row "Evidence" (not changed by the branch)
- **Issue:** `.aidlc/guidance/removing-a-feature.md` lists "guides, web pages and prompts" among the files to list when a feature changes what it covers. The requirements list no such files. The manual says, under "Today (0.1.0)", that the evidence is "AWS logs, from exported files", and under "Planned": "Any source, starting with one non-AWS sign-in service". With this change an export of the Okta System Log loads today. The manual is kept current in other places: its table of tools has the neutral names, and `README.md` and four test files refer to it (`guides.test.ts`, `evidence-honesty-docs.test.ts`, `list-sources-docs.test.ts`, `scope-docs.test.ts`). I did not read what those tests check in it. One reading speaks against this finding: the manual follows the stages of the product plan, and Stage 4 is finished only when the incident without AWS data passes, which is a later item. AC-18 does not protect the file.
- **Suggestion:** Say in the row that exports of the Okta System Log load today when a manifest names them, and keep "any source" as planned. Then add the file to "Design faults" and to `FILES`, and run `npm test`, because tests read this file. Or mark this `accepted-risk`, with the reason that the manual changes with a stage and not with an item.
- **Status:** accepted-risk. The manual and `docs/product/architecture.html` describe the product by the stages of the plan, and the second says that Trotline is still an AWS tool until an incident without AWS data passes. That is a later item (`20261227-non-aws-incident`). `README.md` and `docs/bundle-manifest.md` say today how an Okta export loads. The release plan names it as known.

## F16: No findings — compliance, third pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief reports that no compliance pack is installed, so no compliance check was run, no control was applied, and no compliance file is written.
- **Suggestion:** None.
- **Status:** open

## F17: No findings — security, fourth pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** tools/src/okta/system-log.ts; tools/src/okta/event-types.ts; tools/src/backends/okta-shape.ts; tools/src/backends/records.ts, gaps.ts, event-values.ts and not-shown.ts; tools/src/fields.ts; catalog/packs/okta.json; the diff of 9091892
- **Issue:** No vulnerability found, and no secret in the diff. The input is untrusted log content, so the three Okta files and the shared code that their values pass through were read again in full. `tools/src/tools.ts` and `tools/src/secrets/` were not read again: the range changes neither (`git diff --stat main...HEAD` over those paths is empty), so I rest on F7 and on `okta-source.test.ts`, "what protects the evidence", in `npm test` (64b8337, exit 0).
  - **No record makes the normalizer throw.** I walked each path again with hostile values: an event type such as `constructor`, a time with a valid form and an invalid date, a target that is no list or holds values that are no objects, and a scope of the wrong type. None throws. `okta-shape.ts` reads `raw.published` without `get`, which is safe because `raw` comes from `JSON.parse`, where `__proto__` is an own name.
  - **A number as the time is returned as text.** `timeTextOf` uses the `text` of `tools/src/fields.ts`, which turns a number into text. Such a record is counted in `noUsableTime`, and `eventTime` is named in `notReadable`. No invented time leaves the server.
  - **The scope** is still written only from the manifest, and the reasons are still fixed text.
  - **The fix commit 9091892** changes one sentence in `evaluation/README.md`, one row of the document, one entry of `FILES`, and adds a test that reads a file of this repository. It adds no input, path, subprocess or package.
  - **Trust boundaries not touched:** file paths, subprocesses, queries, authentication and credentials. `npm audit` reports 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F18: A line in unattended-stops.md says that a person kept the open question, and three records still call it open [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261227-okta-source/unattended-stops.md:54 (entry 6, added by 64b8337); deployment-record.md:27 and :60; test-results.md:57; requirements-questions.md:23
- **Issue:** Commit 64b8337 adds three `**Review:**` lines to `unattended-stops.md`. Entries 7 and 10 say "kept by the autopilot watcher, not a person". Entry 6, the two changed stored answers of `list_sources`, says "kept 2027-01-01 (by Rodrigo Asensio in the autopilot watcher)". The other records of the instance say the opposite:
  - `deployment-record.md` has "Before the merge, a person approves the two changed stored answers" as step 4, and "one open" in its checklist.
  - `test-results.md` lists the approval under "Still open".
  - `requirements-questions.md` still has the answer "A. Accept the new entry (unattended default)".

  The brief for this pass also calls it an open question that a person answers on the pull request. I cannot tell from the repository who wrote the line. The commit message says only that it records the third review pass, and its trailers name an AI session. Two readings are possible, and each leaves a record wrong. If a person kept the decision, the three other records are out of date. If no person did, the line claims an approval that was not given, and a reader of the pull request can take it for the approval that step 4 asks for. No code depends on it, and `aidlc spec fold --dry-run` exits 0.
- **Suggestion:** Ask the person named. Until they confirm on the pull request, do not treat the line as the approval of the stored answers. Then make the records agree in one commit: either word entry 6 so that it says what was kept and that the approval on the pull request is still wanted, or record the answer in `requirements-questions.md`, `deployment-record.md` and `test-results.md`. No test can show this; say so on the status.
- **Status:** resolved (28ce87b). The line is right: the answer log of autopilot has the option `keep` by Rodrigo Asensio at 2027-01-01T19:37:15Z, and names the watcher for entries 7 and 10. `aidlc autopilot` wrote the lines while the review ran, and 64b8337 took them in. The other records now say that the question is answered. No test: these are records.

## F19: No findings — project rules, fourth pass [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** .aidlc/guidance/secure-defaults.md, accessibility.md, api-conventions.md, lessons-digest.md and removing-a-feature.md; .aidlc/context/style-guide.md; README.md, catalog/README.md, docs/ARCHITECTURE.md, docs/bundle-manifest.md, docs/ocsf-okta-mapping.md, evaluation/README.md; .aidlc/knowledge/
- **Issue:** Nothing new. What was checked:
  - **`removing-a-feature.md`.** I read `docs/ARCHITECTURE.md`, `docs/bundle-manifest.md` and `docs/ocsf-okta-mapping.md` from start to end, and the changed parts of `README.md`, `catalog/README.md` and `evaluation/README.md`. I found no further sentence that this change makes false. The brief reports the same from a search of all documents, prompts and non-test code. The knowledge entry `normalizer-interface.yaml` no longer calls the Okta converter test code, and the nine new entries agree with the code.
  - **The fix for F14** corrected the same claim in the instance records, as step 4 of the review skill asks: `code-complete.md` says 16 files, and `test-results.md` and `deployment-record.md` name `evaluation/README.md`.
  - **Style guide.** The new code has 2-space indentation and camelCase names of its own. Names with an underscore are OCSF field names, as in the AWS normalizers.
  - **`api-conventions.md` and `accessibility.md`** do not apply: the change adds no REST endpoint and no user interface. `lessons-digest.md` has no entries. `.aidlc/context/constitution.md` does not exist.
  - **F15 stays `accepted-risk`,** as the opening of this file says.
- **Suggestion:** None.
- **Status:** open

## F20: No findings — compliance, fourth pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief reports that no compliance pack is installed, so no compliance check was run, no control was applied, and no compliance file is written.
- **Suggestion:** None.
- **Status:** open
