---
artifact: code-review.md
reviewer: aidlc-reviewer
---

Whole-change review of `20261227-okta-source`, first pass. Range: `git diff main...HEAD`, `main` at 0d43caa, HEAD 5fcdcdd.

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
- **Status:** resolved (96822d7). No test: the sentence describes imports, and nothing else in the project lists them.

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
