---
artifact: code-review.md
reviewer: aidlc-reviewer
---

Whole-change review of `20261227-okta-source`, second pass. Range: `git diff main...HEAD`, `main` at 0d43caa, HEAD 81edea6. F1 to F6 are the blocks of the first pass (HEAD 5fcdcdd then), kept as they were. F7 to F11 are new.

What this pass found for the earlier blocks:

- **F2, F3 and F5 hold as `resolved`.** Commit 96822d7 makes each change. F3 and F5 each have a test that cites the finding. F2 has its one line in place of a test; F8 says what that line and the new sentence leave out.
- **The `accepted-risk` of F4 is sound.** It is a `minor` finding with its reason. I repeated the comparison on 81edea6 with `git diff --stat main...HEAD`: 30 files outside `.aidlc/`, which are the 15 listed, 12 of Okta and the 3 registrations. `git diff --stat 96822d7 81edea6` shows only this findings file.
- **Check results.** `npm run build`, `npx tsc --noEmit` and `npm test` all exit 0 on 81edea6 (macOS, Node 24.15.0: 4,223 of 4,223 tests; Linux arm64, Node 22: 4,222 pass, 1 skipped). No finding below rests on a failing check. The one earlier Linux failure, in `hide-json.test.ts`, is a time limit in a test and code that this range does not change.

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
- **Status:** accepted-risk. The comparison is by hand by design: a test cannot know the base of a branch. Repeated on 96822d7 with `git diff --name-only main...HEAD`: 30 files outside `.aidlc/`, which are the 15 listed, 12 of Okta and the 3 registrations.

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
