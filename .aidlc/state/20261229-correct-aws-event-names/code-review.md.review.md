---
artifact: code-review.md
reviewer: aidlc-reviewer
---

# Code review: 20261229-correct-aws-event-names

Range: `git diff main...HEAD`, HEAD `7f32442`. First pass.

Check results this review rests on, all on `7f32442`, macOS, Node 24.15: `npm run build` exit 0;
`npx tsc --noEmit` exit 0; `npm test` exit 0 (3,723 of 3,723 tests in 106 files); `npm audit` exit 0
(0 vulnerabilities). Not run: Linux, a lint, a docs check. `verify.command` is not set, so there is no receipt.

The linked AWS pages were not opened in this review. Another agent checks them.

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole diff
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`. The only code that runs outside tests is `eventName` in `catalog/suggest.ts:80-84`, which lost the table `OTHER_NAMES`. Trust boundaries touched: the service and event name of a Sigma rule (untrusted file) still go through the same `eventKey` lookup, the same length limit (`MAX_TEXT`) and the same cleaning of hidden characters before printing and writing. No new input, file path, subprocess, query, secret, permission or deserialization. The tool server does not load `suggest.ts`, and `catalog/load.ts`, `catalog/lookup.ts` and `tools/src/` outside tests have no diff. No secret is in the diff. Every link in `catalog/aws-event-names.md` is `https://docs.aws.amazon.com/`. No dependency changed; `npm audit` on `7f32442` exit 0.
- **Suggestion:** None.
- **Status:** open

## F2: Three corrected names are stated as recorded by CloudTrail, and the record says they are not confirmed [major] [resolved]
- **Lens:** adversarial
- **Severity:** major
- **Section:** catalog/aws-event-names.md "Names" (caption and the rows `cognito:SignUp`, `rds:CopySnapshot`, `sts:SwitchRole`); catalog/packs/aws.json:2; catalog/README.md:250-259; tools/src/__tests__/corrected-events.ts:1; .aidlc/knowledge/modules/technique-catalog.yaml
- **Issue:** The record contradicts itself, and three shipped texts claim more than it shows. (1) The caption says: "'CloudTrail records' is empty where no page shows it." But three wrong rows fill that column and say in the same row "Not confirmed": `rds:CopyDBSnapshot` ("no page read shows it in a CloudTrail record"), `signin:SwitchRole` ("the probable name ... no page read shows it as an `eventName`") and `cognito-idp:SignUp`. (2) `signin:SwitchRole` has its own row with the result "not confirmed" and an empty column, while the row `sts:SwitchRole` gives the same name under "CloudTrail records". (3) The pack's `description` says for all nine: "the event has the name that CloudTrail records". The README says "because CloudTrail records these events under another name". The comment in `corrected-events.ts` says "what it records instead". The knowledge entry says "because CloudTrail records them so". None says that three of the nine are not confirmed. AC-5 asks that the `description` is true. `mapping-packs.test.ts` pins both sentences, so the tests keep the overclaim in place (`npm test`, `7f32442`, exit 0).
- **Suggestion:** Say in the caption that a wrong row gives the corrected name, and that for three of them it is the probable name, not a confirmed one. In the README paragraph and the pack `description`, say that three of the nine new names are not fully confirmed by AWS and point to their rows. Correct the comment in `corrected-events.ts` and the knowledge entry the same way. Update the pinned strings in `mapping-packs.test.ts` in the same commit. A docs-only fix: the changed pinned strings are its test.
- **Status:** resolved (bcb34eb)

## F3: `sso-directory:CreatePermissionSet` is "wrong" on the same evidence that leaves three other `sso-directory` names "not confirmed" [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** catalog/aws-event-names.md, rows `sso-directory:CreatePermissionSet`, `sso-directory:CreateGroup`, `sso-directory:CreateUser`, `sso-directory:AddMemberToGroup`, and the rule "Wrong"
- **Issue:** The rule says a name is wrong only when "no AWS page shows or describes the name in the TTC as recorded". For `CreateGroup`, `CreateUser` and `AddMemberToGroup` the record says that the Identity Center page lets the console record events under `sso-directory.amazonaws.com` "but does not list them", and so they stay "not confirmed". The same page text applies to `sso-directory:CreatePermissionSet`: the public API name is listed under another source (`sso`), and the console events of `sso-directory` are not listed. Its row does not say why the console sentence does not cover it. As written, the rule gives the same result for all four, and the record gives two.
- **Suggestion:** Add to the `CreatePermissionSet` row what sets it apart, with its source (for example that `sso-directory` is the directory of users and groups and has no permission sets), or state in the rule how the two cases differ. If no page supports the difference, say so in the row as "Not confirmed", as the other three corrected rows do.
- **Status:** resolved (bcb34eb) — the row now gives the difference, with its source: AWS names `sso-directory` only for console operations of the Identity Store. Docs only, so no test shows it

## F4: The rule for "right" accepts a list of recorded calls, and drops the exception the design gave [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** catalog/aws-event-names.md "How they were compared"; rows `bedrock:Converse`, `bedrock:InvokeModelWithResponseStream`, `lambda:Invoke`, `s3:CopyObject`, `s3:DeleteObject`, `s3:DeleteObjects`, `s3:GetObject`, `s3:ListObjects`, `ses:SendEmail`, `ses:SendRawEmail`
- **Issue:** The record says a sentence about a call does not confirm a name "because it does not say under which name", and gives `PutBucketLifecycleConfiguration` as the proof. The same paragraph accepts "a list of the events or calls that are recorded". A list of calls also does not say under which name each is recorded. `design.md` section 1 allowed such a list only "unless the same page gives another name for the call"; the record leaves that out. Ten rows are "right" on a list of calls, five of them on the S3 page, which is the page that gives another name for a call. The count of 58 right names depends on this. `unattended-stops.md` entry 13 records the choice, but the record itself does not explain it.
- **Suggestion:** Put the exception in the rule: a list of calls confirms a name only when the page presents the list as what CloudTrail records and gives no other name for that call. Have the agent that checks the sources confirm these ten rows against that rule, and move any that fail to "not confirmed" with the counts.
- **Status:** resolved (bcb34eb) — the rule has the exception again. Another agent read the pages of the ten rows: each lists the call as recorded and gives no other name for it. Docs only, so no test shows it

## F5: The header of `catalog-lookup.test.ts` does not list AC-9, which one of its titles cites [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/catalog-lookup.test.ts:10-17 and :229
- **Issue:** The title "does not depend on letter case or blanks" now cites `20261229-correct-aws-event-names/AC-9`, and `test-results.md` maps AC-9 to it. The "Verifies" list in the header names only AC-2 and AC-8 of this instance. The test body did not change; only its title did, so it says nothing new about AC-9. The rest of AC-9 rests on the empty diff for `catalog/load.ts`, `catalog/lookup.ts`, `catalog/ttc.json`, `evaluation/` and `tools/src/` outside tests, which `git diff --stat main...HEAD` confirms. Unconfirmed: that `npm run reference:update` changes nothing; no check result shows it, and running that command then `git status` settles it.
- **Suggestion:** Add AC-9 to the header. Accept-risk is reasonable for the rest: the files AC-9 names have no diff.
- **Status:** resolved (bcb34eb) — `npm run reference:update` was run on bcb34eb and changed nothing. Only a comment changed, so no test shows it

## F6: Hunks traced, and tests checked against removed code [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole diff
- **Issue:** Every hunk traces to a task. T1: the merge `2bb3236` and the spec delta. T2 and T3: `catalog/aws-event-names.md`. T4: nine `event` values, two reasons and the `description` in `catalog/packs/aws.json`; `catalog/suggest.ts`; `corrected-events.ts`; `mapping-packs.test.ts`, `catalog-lookup.test.ts`, `catalog-list.test.ts`, `sigma-suggest.test.ts`. T5: `aws-pack-event-names.test.ts`. T6: `catalog/README.md`, its test, `.aidlc/knowledge/modules/technique-catalog.yaml`. The three new entries under `.aidlc/knowledge/decisions/` trace to `design.md` "Decisions". No option or abstraction is added that nothing asks for. Record against pack and tests: 130 rows, one per name of `fixtures/ttc-events.json`; 9 wrong rows equal `CORRECTED`; 29 service rows equal `SERVICES` and the services of the pack; the counts 58, 9 and 63 are read from the rows by the test (`npm test`, `7f32442`, exit 0). I counted the 9 wrong rows and the 29 services by hand, and the 120 events of the AC-8 test (130 less 9 old names less `signin:SwitchRole`). No test passes with the change removed, apart from those meant to: the AC-7, AC-8 and AC-9 tests pin unchanged behaviour. The refusal tests in `aws-pack-event-names.test.ts` exercise a helper in the test file, which is what AC-3 asks for. No test can show that a linked page says what a row claims; a row needs only a `docs.aws.amazon.com` link and ten characters of text. `deployment-record.md` agrees with the code: 138 links, 129 events, nine names, two reasons, the removed workaround, no change to tools or stored results. A search of the whole tree found the nine old names, "130 events" and "the page of the TTC that lists the event" only in this instance's records, finished instances, the roadmap item, `lessons.md`, the fixture, `corrected-events.ts` and the record. `PutBucketLifecycleConfiguration` stays in `catalog/ttc.json`, the answer key and the sample report, as AC-9 says.
- **Suggestion:** None.
- **Status:** open

## F7: Two listed sources were searched and not read in full [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/state/20261229-correct-aws-event-names/code-complete.md "Checks", last bullet; requirements.md "Texts that describe the names"
- **Issue:** `.aidlc/guidance/removing-a-feature.md` step 2 says: "Read every listed file from start to end, not only the lines a search found", and "A passing word search never replaces step 2." `requirements.md` lists `docs/ocsf-aws-mapping.md` and `.aidlc/knowledge/` as "Read in full in the implementation". `code-complete.md` says that of `docs/ocsf-aws-mapping.md` "only the introduction and the part about `catalog_lookup` were read, and the rest was searched", and that the knowledge entries "were searched, and the ones about the catalog were read". My own search of both for the old names and the old numbers found nothing, but that is the same kind of check the rule calls not enough.
- **Suggestion:** Read `docs/ocsf-aws-mapping.md` from start to end, and each knowledge entry that mentions events, the catalog or CloudTrail, then correct the sentence in `code-complete.md`. No test can show a read; say so on the status line.
- **Status:** resolved (bcb34eb) — `docs/ocsf-aws-mapping.md` and each knowledge entry that mentions events, the catalog or CloudTrail were read in full. No test can show a read

## F8: No other rule is broken [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole diff
- **Issue:** Checked the always-read layers (`secure-defaults.md`, `accessibility.md`, `api-conventions.md`, `lessons-digest.md`, which has no entries yet), `removing-a-feature.md`, `.aidlc/decisions/decision-register.md` and `.aidlc/context/style-guide.md`. There is no constitution. No user interface or REST API changes. The record uses words for its results, not colour. ADR-0001 is not touched, and the change adds no dependency, service or one-way door, so no new entry is due. New code has 2-space indentation and camelCase names; the upper-case constants `CORRECTED` and `SERVICES` follow `REPLACED` and `NO_MAPPING` in the same tests. `requirements.md` has the list of files that `removing-a-feature.md` step 1 asks for. Step 3 is followed: the pack is compared with an allowed list of services and a list of known wrong names.
- **Suggestion:** None.
- **Status:** open

## F9: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole diff
- **Issue:** No pack installed. `aidlc compliance list` shows no installed pack, as the brief states, so no control applies and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open
