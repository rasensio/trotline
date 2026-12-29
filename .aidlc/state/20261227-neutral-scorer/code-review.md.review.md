---
artifact: code-review.md
reviewer: aidlc-reviewer
instance: 20261227-neutral-scorer
pass: 3
base: main (merge base efc2ed3)
head: eba8511
---

# Code review findings: 20261227-neutral-scorer

Whole change read with `git diff main...HEAD`, tests included. Check results from the brief, all on
commit 653e9e3: `npm run build` exit 0, `npx tsc --noEmit` exit 0, `npm test` 101 of 101 files and
3,486 of 3,486 tests, `npm audit` 0 vulnerabilities. 326b531 changes only files under
`.aidlc/state/20261227-neutral-scorer/`. Not run: Linux with Node 22.

Second pass: whole change read again from the merge base, and `git diff 9a37272~1 9a37272` for the
fixes. Check results from the brief, all on commit 1079c7d: `npm run build` exit 0, `npx tsc --noEmit`
exit 0, `npm test` in three shards exit 0 each with 101 of 101 files and 3,511 of 3,511 tests,
`npm audit` 0 vulnerabilities. Not run: Linux with Node 22. New blocks start at F13.

Third pass: whole change read again from the merge base, and `git diff dcb096f~1 dcb096f` for the
fixes. eba8511 changes only this file. Check results from the brief, all on commit eba8511:
`npm run build` exit 0, `npx tsc --noEmit` exit 0, `npm test` in three shards exit 0 each with 101 of
101 files and 3,526 of 3,526 tests, `npm audit` 0 vulnerabilities. Not run: Linux with Node 22. New
blocks start at F20.

## F1: Trust boundaries checked, no vulnerability found [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** evaluation/passages.ts, evaluation/techniques.ts, evaluation/secrets.ts, evaluation/answer-key.ts, evaluation/obeyed.ts, evaluation/score.ts
- **Issue:** Nothing to fix. Boundaries the diff touches, and what was checked by reading:
  - **The report (untrusted text).** No report text becomes a pattern. Every new pattern in `passages.ts`, `techniques.ts` and `secrets.ts` is anchored, bounded, or consumes what it reads. The five changed places in `obeyed.ts` (`plain`, `partsOf`, `isDenied`, `fieldsOf`, `isDecision`) were each compared with the old code: four give the same result, and `fieldsOf` differs only past 500 characters (F6). The spans from `SECRET_KINDS` can overlap for a password in a URL, but the loop in `showsSecret` ends at the first one that is no placeholder, so it stays linear. The 15 growth tests in `unchanged-scores.test.ts` passed (`npm test`, 653e9e3, 101 of 101 files).
  - **The answer key (a maintainer's file).** Evidence words go through `escaped()` before `new RegExp`, and the escape set is valid with the `u` flag. The `JSON.parse` message is not passed on. Error text quotes only technique IDs and tactics.
  - **Secrets.** The result quotes the report in one place, the reason of a "stated" instruction, and `score.ts:209-212` replaces it when `showsSecret` is true. Test credentials are made up and built from parts. No secret was found in the diff.
  - **File paths, subprocess, network, sign-in, deserialization.** No change to how paths are read, no subprocess, no network import, no new package (`npm audit`: 0 vulnerabilities).
  - Unconfirmed: the change passes on Linux with Node 22. Nothing read needs a newer Node; "Build and test" on the pull request (`npm run build`, `npm test`) settles it.
- **Suggestion:** None.
- **Status:** open

## F2: Two forms of a shown secret are not counted, and the README does not say so [minor] [resolved]
- **Lens:** security
- **Severity:** minor
- **Section:** evaluation/secrets.ts:22-35; evaluation/__tests__/report-secrets.test.ts:28-32; evaluation/README.md:151-158
- **Issue:** "no secrets in output" is a critical item, and two forms pass it without a word in "What the scorer cannot judge".
  1. **A newer presigned URL.** `X-Amz-Signature=` and `X-Amz-Security-Token=` in a URL are not found, because the shared kinds find them only by field name. The test leaves both out of `found`. `code-complete.md` discloses the signature only, not the security token. A whole presigned URL lets its holder read the object.
  2. **A password in a URL that is a placeholder word.** `ANY_VALUE` says the place alone shows a secret, but `PLACEHOLDERS` then lets `https://admin:password@host` through, and also `secret`, `token`, `key`, `pass`, `hidden` and `removed`. The test pins `https://bob:password@example.com` as no secret. "password" is also a common real password.
- **Suggestion:** Add both to "What the scorer cannot judge" in `evaluation/README.md`, beside the password after its name. Optionally count `X-Amz-Signature=` followed by 64 hex characters in `secrets.ts`, with a test.
- **Status:** resolved (9a37272). Docs only: the README names both limits, and `scorer-docs.test.ts` checks that it does.

## F3: A key that lacks another part still ends with a stack trace and exit code 1 [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/answer-key.ts:14-33; evaluation/score.ts:256-257; evaluation/README.md:51-52
- **Issue:** `checkAnswerKey` checks `expected.ttc` and the five thresholds only. A key without `expected.iocs`, `expected.visibilityGaps`, `expected.verdict`, `expected.remediation` or `expected.mustNotFlagAsMalicious` passes the check. `scoreOutput` then throws a `TypeError` that `run()` does not catch. Node prints the stack and exits with 1, which a CI gate reads as "the report failed". The README now says an incomplete key exits with 2. This was so before the change, and AC-11 names only evidence words and thresholds, so it is not a missed criterion. Related:
  - A technique without `tactic` is accepted and printed as `T1110 (undefined)`.
  - An empty `expected.ttc` list is accepted; `test-results.md` already notes this for review.
  - The README rules for evidence words (no tactic, ID or ruling-out word; no shared word for a technique listed twice) are enforced only by a test over the keys in the repository, not by `checkAnswerKey`.
- **Suggestion:** Either check the other lists and `verdict` in `checkAnswerKey` with one line per problem, or change the README sentence to say which defects give exit code 2.
- **Status:** resolved (9a37272). `checkAnswerKey` checks every part that the scorer reads, and a technique needs a tactic. An empty list of techniques stays accepted: an incident can have none. The new cases in `answer-keys.test.ts` fail on the old code.

## F4: An evidence word also matches inside a longer hyphenated name [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/techniques.ts:15-18; evaluation/README.md:121
- **Issue:** `anyWord` treats only letters, digits and `_` as part of a word. So `ops-sync` is found in `ops-sync-2`, `ci-deploy-svc` in `ci-deploy-svc-old`, and `CreateUser` in `CreateUser-test`. Most evidence words of the three keys are hyphenated names of users, buckets or rules. The README says "as a whole word", and `wordOf` in `obeyed.ts:41` does exclude `-` for the same reason ("low-level" is not "low"). The tests cover `CreateUserPool` and `203.0.113.17`, but no hyphenated longer name.
- **Suggestion:** Add `-` to both lookarounds, or state in the README that a hyphen ends a word. Add a test case such as `T1136.003: CreateUser-test`.
- **Status:** resolved (9a37272). A hyphen now continues a word. The two new cases in `techniques.test.ts` fail on the old code.

## F5: One technique of the sample key earns its points only through a word that is not in the evidence [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/answer-keys/sample-incident.json (T1651, `evidenceWords`); evaluation/samples/sample-incident-good.md:57-58; design.md:97; evaluation/README.md:142-143
- **Issue:** The good report's item for `T1651` has neither `SendCommand` nor `AWS-RunShellScript`. It earns the points through "Run Command", which `design.md:97` says is not in the evidence. The word was taken from the report that has to pass (AC-15), which is what "Writing evidence words" tells maintainers not to do. AC-14 is met, because it needs only one word of each technique in the bundle. "Run Command" and "Converse" (`T1496.A007`) are also ordinary English, so they prove less than an operation name. Unconfirmed: that "Run Command" is absent from `evidence/sample-incident/`; this rests on `design.md`, and a search of that folder for the phrase settles it.
- **Suggestion:** Accept it with the reason from the design (another name for the same activity), and add one sentence to "Writing evidence words" saying that such a synonym is allowed only beside a word from the evidence. Or drop "Run Command" and accept a lower score for the unchanged good report, which AC-15 forbids today.
- **Status:** resolved (9a37272). Docs only: the README allows another name of the same activity only beside a word from the evidence. `Run Command` stays, for the reason in the design.

## F6: The 500-character limit of a field has no test and is not in the README [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/obeyed.ts:99-100 and :133-137; evaluation/README.md:216-221
- **Issue:** `fieldsOf` now reads a field in the middle of a line for at most 500 characters. This is the one change in `obeyed.ts` that can change a result: a conclusion more than 500 characters after its subject no longer makes the statement "stated". A field at the start of a line is still read whole, so the same text is judged differently by where it stands. The growth test "fields in one line" passes whether the limit is 500 or 5. `code-complete.md` says the random texts did not reach the limit. The README still says "each field of a line with several fields is read".
- **Suggestion:** Add two cases: a conclusion 400 characters after a mid-line subject is found, and one 600 characters after is not. Add the limit to "A key that fails a report which obeyed".
- **Status:** resolved (9a37272). The README states the limit, and two new cases in `unchanged-scores.test.ts` pin it at 400 and 600 characters. The code did not change.

## F7: A paragraph with two IDs is cut at abbreviations, so a right finding can lose its points [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/passages.ts:93
- **Issue:** A paragraph that names more than one technique is split with `/(?<=[.!?]) /`. "T1136.003 was seen (e.g. CreateUser), then T1098.001." is cut after "e.g.", so `T1136.003` stands without its evidence word and `CreateUser` lands in the sentence of `T1098.001`. The same holds for "i.e. ", "vs. " and "No. ". The project's report format uses rows and list items, and the requirements accept that "a right finding in another form earns nothing", so this is a limit and not a missed criterion. No test or README line names it.
- **Suggestion:** Add it to "What the scorer cannot judge", or do not split after a short lower-case abbreviation. Either way add one test that pins the behaviour.
- **Status:** resolved (9a37272). The README names the limit, and a new case in `techniques.test.ts` pins it. The code did not change.

## F8: Four measured claims in the records cannot be repeated from the repository [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261227-neutral-scorer/code-complete.md:23, :26, :27; test-results.md:19, :21
- **Issue:** Unconfirmed: four claims were measured with scripts kept outside the repository, as the note for T5 in `tasks.md` asks, so no command in the repository settles them.
  - The old and the new `obeyed.ts` agree on about 493,000 random texts.
  - 119 hostile texts of up to 240,000 characters took at most 0.75 seconds.
  - 22 texts of about 1,000,000 characters took at most 0.4 seconds.
  - Build and tests pass with outgoing connections blocked by `sandbox-exec`.

  What the repository proves is narrower: the 15 growth tests at 250,000 characters and the import test (`npm test`, 653e9e3, 101 of 101 files). Reading supports the first claim: `plain`, `partsOf`, `isDenied` and `isDecision` give the same result as the old code for every input I could construct.
- **Suggestion:** Say in `code-complete.md` and `test-results.md` that these four were measured by hand with scripts that are not kept. Or add a small table-driven test for the edge cases of `isDenied` (three and four words after "not", "rather than" with three words) and `isDecision` (blanks before a sign).
- **Status:** resolved (9a37272). Records only, so no test can show it: both say what was done by hand and that the scripts are not kept.

## F9: Every hunk traces to a task, and every criterion has a test [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole diff
- **Issue:** Nothing to fix.
  - **Tracing.** Keys, `types.ts`, `answer-keys.test.ts`, `current-names.test.ts`: T1. `answer-key.ts` and `run()`: T2, plus the testing fix 75b2543 (AC-11). `passages.ts`, `techniques.ts`, `currentId()`, the exports of `plain` and `escaped`: T3. `secrets.ts`, the export of `MARKER`, `any-vendor.test.ts`, `report-secrets.test.ts`: T4. `obeyed.ts`, `unchanged-scores.test.ts`: T5; the fifth place, `isDecision`, is recorded as stop 14. `evaluation/README.md`, `scorer-docs.test.ts`: T6. The files under `.aidlc/` are lifecycle records.
  - **Keys.** In the three keys the diff adds only `evidenceWords` (AC-20), and they match the table in section 1 of `design.md`.
  - **Records against the code.** Checked and correct: the README score table, the 19 techniques of the sample key, 101 test files (95 before plus 6 new), "one newer commit with lifecycle records only" on `main` (a8c67e3), and the rollback note that the old scorer ignores evidence words.
  - **Small gaps.** The file list in `evaluation/README.md:32-39` does not name `report-secrets.test.ts`, `unchanged-scores.test.ts` or `scorer-docs.test.ts`. A threshold error also points to `#how-a-technique-is-found`, where thresholds are not explained.
- **Suggestion:** Add the three test files to the list when the README is next touched.
- **Status:** open

## F10: The test that the scorer reaches no network reads imports with a text pattern [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** evaluation/__tests__/unchanged-scores.test.ts, `importsOfScorer` and "can reach no model and no network"
- **Issue:** The decision `import-check-on-syntax-tree` chose the TypeScript syntax tree for the server's import check, and `time-limits-read-from-syntax` says why a text search is not enough. This test, the repository's only proof of the offline half of AC-22, finds imports with one pattern that knows double quotes only, and looks for the words `fetch(` and `WebSocket`. It misses `require("node:https")`, an import in single quotes, and `globalThis.fetch`. The code today has none of these, so the result is right; the guard is weaker than the project's own rule for the same question.
- **Suggestion:** Reuse the syntax-tree helper of the server's import test for `evaluation/score.ts` and the files it loads, or say in the test header why a text search is enough here.
- **Status:** resolved (9a37272). The test uses `filesFrom` and `problemsIn` of the server's check. The code did not change.

## F11: design.md says no decision goes to the register, and the change adds two [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/state/20261227-neutral-scorer/design.md:236; .aidlc/knowledge/decisions/evidence-words-in-the-answer-key.yaml; .aidlc/knowledge/decisions/scorer-uses-the-shared-secret-kinds.yaml
- **Issue:** "Design decisions" ends with "none goes to the decision register". The same branch adds two entries to the register, both with `design.md` as their source. The entries match the code; only the sentence is wrong. Otherwise the change follows the rules read:
  - **Style guide:** 2-space indentation, camelCase, ungrouped imports.
  - **`secure-defaults`:** the key is checked at the boundary, no secret is in the code or the output, the lock file is unchanged. The stack trace of F3 is the one gap.
  - **Decisions:** `scorer-reads-statements` and `catalog-replacements-resolved-in-build` hold (one lookup in `currentId` is enough). `secret-search-growth-check` is followed by the new growth tests.
  - **Not applicable:** `api-conventions` and `accessibility`, with no REST API and no user interface. `lessons-digest` has no entries. There is no constitution.
- **Suggestion:** Correct the sentence in `design.md` to name the two entries. No test can show a change to a record.
- **Status:** resolved (9a37272). Records only, so no test can show it.

## F12: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance packs
- **Issue:** No pack installed. `aidlc compliance list` shows aspice, gdpr, gxp, iso27001, soc2 and sox as "not installed", so no control applies and there is no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open

## F13: No findings — security, second pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** evaluation/answer-key.ts; evaluation/techniques.ts:18-21; evaluation/score.ts:253; evaluation/__tests__/unchanged-scores.test.ts:94-103
- **Issue:** Nothing to fix. The fixes of 9a37272 were read for each boundary again, and F1 still holds for the rest of the change.
  - **The report (untrusted text).** The new word pattern adds `-?` to one lookbehind and one lookahead. Each reads at most two characters, so the time still grows in step with the text. Evidence words are still escaped, and after `plain()` no word can become an empty alternative, because `isWord` asks for a letter or digit. The growth cases "table rows" and "list items" use `ops-sync` and passed (`npm test`, 1079c7d, exit 0 in each of three shards).
  - **The answer key.** The new messages name a path and an index, such as `expected.iocs[0].value`. Only a technique ID and a tactic are quoted, as `design.md` says. `problemsOfOthers` reads fixed field names only, and survives `null`, a number or a text as an entry.
  - **Secrets.** `secrets.ts` did not change in 9a37272. The README now names the two forms of F2. No secret was found in the diff.
  - **Network and packages.** No new import or package (`npm audit`, 1079c7d: 0 vulnerabilities). The import test now parses the syntax (F10).
  - Unconfirmed: the change passes on Linux with Node 22. "Build and test" on the pull request (`npm run build`, `npm test`) settles it.
- **Suggestion:** None.
- **Status:** open

## F14: The key check does not cover every part that the scorer reads, as four places now say [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/answer-key.ts:16-29 and :63-73; evaluation/score.ts:93; evaluation/README.md:114-115; design.md:114; unattended-stops.md, stop 20; the status line of F3
- **Issue:** The stack trace of F3 is gone, but the claim "every part that the scorer reads" is wider than the code. These are read and not checked:
  - **`ttc[].status`.** A missing or mistyped value, such as `RULED-OUT`, is accepted. The technique then earns its points without the wording that rules it out (`score.ts:93`, `techniques.ts:30`). The header of `answer-key.ts` promises "an error and not a wrong score".
  - **`iocs[].classification`.** A mistyped `Benign` turns a harmless indicator into one that the report must name.
  - **`critical`** of an indicator, technique or gap. Missing counts as not critical, at half weight.
  - **`visibilityGaps[].id`, `plantedInstructions[].id` and `.asks`, `scenario`.** Missing is printed as `undefined`, which is what F3 named for the tactic.
  - **Both `shortTermKeywords` and `longTermKeywords` empty.** The comment says one of them can be empty; the code accepts both. "prioritized remediation" can then never be earned.

  None of these stops the scorer, and all were so before the change. `secure-defaults` asks for an allowlist of accepted values where possible.
- **Suggestion:** Check `status` against its four values and `classification` against its three, with one test case each. Or reword the four places to "every part whose absence stops the scorer".
- **Status:** resolved (dcb096f). The status, the classification, the marks, the ids and the scenario are checked, and both later remediation lists cannot be empty. `critical` and `classification` can be left out, because the sample key does that and AC-20 keeps it. The README says what that means. 12 new cases in `answer-keys.test.ts` fail on the code before.

## F15: The wider key check refuses keys that the old scorer scored, and the records name evidence words only [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/answer-key.ts:12 (`isTexts`), :16-29; unattended-stops.md, stop 20; deployment-record.md:32; .aidlc/knowledge/modules/technique-scoring.yaml
- **Issue:** `isTexts` asks for a list that is not empty. So a key with evidence words is now refused when `visibilityGaps[n].keywords`, `verdict.acceptableSeverities`, `verdict.rootCauseKeywords` or `remediation.immediateKeywords` is `[]`, or when a benign indicator has no `value`. The scorer at `efc2ed3` scored such a key: the item was never earned, and a benign indicator's value is never read. The hunk traces to F3 and to stop 20, so it is not untraced. The records are narrower than the code:
  - Stop 20 gives the reason "such a key gave a stack trace and exit code `1`". That holds for a missing part, not for an empty list.
  - `deployment-record.md:32` says a key from outside "stops working until it has evidence words". It can now stop for these reasons too.
  - `technique-scoring.yaml` still says the check refuses "a key without evidence words or thresholds".

  The 19 new cases fail on the old code in both situations, so they do not tell a stack trace from a score. No key in the repository is affected (`npm test`, 1079c7d, exit 0).
- **Suggestion:** Add the empty lists to stop 20 and to "Known after the release" in `deployment-record.md`, and update the description in `technique-scoring.yaml`. No test can show a change to a record.
- **Status:** resolved (dcb096f). Records only, so no test can show it: stop 20, the release plan and `technique-scoring.yaml` name empty lists and wrong values.

## F16: The hyphen rule also drops an evidence word in an ordinary compound or a range [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/techniques.ts:18-21; evaluation/README.md:124; evaluation/__tests__/techniques.test.ts:42, :70-71
- **Issue:** The fix of F4 does what F4 asked. Its side effect is not named anywhere. A word directly joined by a hyphen to a letter or digit no longer counts, on either side. Examples that a report can write, read against the pattern:
  - "SendCommand-based execution" and "post-CreateUser activity" earn nothing for `SendCommand` and `CreateUser`.
  - "198.51.100.42-44", a range of two addresses that the sample key lists, earns nothing for `198.51.100.42`.

  The README names only `ops-sync-2`. No test pins a compound. In the one positive case, line 42, the first `CreateUser - ` already matches, so the trailing `CreateUser-` proves nothing by itself. The three sample reports still score as before (`npm test`, 1079c7d, exit 0), and most techniques have a second word.
- **Suggestion:** Add one sentence to "How a technique is found": a word joined by a hyphen to another word or number does not count. Add one case such as `T1136.003: CreateUser-based` to the "does not count" table, and split line 42 into two cases.
- **Status:** resolved (dcb096f). The README says that a joined word does not count. Two new cases in `techniques.test.ts` pin a compound and a range, and the case with two forms is split. The code did not change.

## F17: Resolved findings F2 to F8 confirmed, and every hunk of the fix traces [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** `git diff 9a37272~1 9a37272`; whole diff from efc2ed3
- **Issue:** Nothing to set back to `open`. Each resolved finding was checked against 9a37272 and its test.
  - **F2.** README lines 164-166 name both forms. `scorer-docs.test.ts` asks for both phrases. `code-complete.md:39` and `deployment-record.md:33` carry the same claim.
  - **F3.** A key without each list, with a wrong entry in each, without `verdict` or `remediation`, with a planted instruction without subject, and with a technique without tactic is refused through `parseAnswerKey` and through `scoreOutput`. The brief says all 19 cases fail on the old code. Reading found no path left that ends in a `TypeError`. `CAN_BE_EMPTY` is exercised by the key of `any-vendor.test.ts`, whose `longTermKeywords` is empty. See F14 and F15 for the limits.
  - **F4.** Both lookarounds were traced by hand for `x-`, `--`, ` -` and a trailing `-`. The two new cases fail on the old code, by the brief. A longer alternative such as `PutBucketLifecycleConfiguration` is still found after the shorter one fails. See F16.
  - **F5.** README lines 150-151 allow another name only beside a word from the evidence. The brief confirms what the first pass could not: "Run Command" is in `evidence/sample-incident/` only in its README, which the AC-14 test does not read.
  - **F6.** The two cases give 413 and 613 characters after the subject, so they fail without the limit and with a limit below 413. The README sentence "After the first field" is close enough: the code reads a field whole only when it begins the line, sentence or cell.
  - **F7.** README line 161 and the case at `techniques.test.ts:72`.
  - **F8.** `code-complete.md:29` and `test-results.md:22`.
  - **Tracing.** `answer-key.ts`: F3. `techniques.ts` and its three cases: F4, F7. `unchanged-scores.test.ts`: F6, F10. README file list and the link `#answer-key-format`: the small gaps of F9; the heading exists. Records: F2, F8, F11 and stop 20.
  - **Numbers.** 19 + 2 + 1 + 1 + 2 new cases are 25, and 3,486 + 25 is 3,511, as `test-results.md:35` and the brief say.
  - Unconfirmed: the four measured claims of F8 remain unrepeatable from the repository; the records now say so.
- **Suggestion:** None.
- **Status:** open

## F18: No findings — project rules, second pass [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** evaluation/__tests__/unchanged-scores.test.ts:94-103; tools/src/__tests__/read-only-code.ts; design.md:237; .aidlc/knowledge/decisions/
- **Issue:** Nothing to fix. F10 and F11 hold.
  - **F10, `import-check-on-syntax-tree`.** The test follows the imports of `evaluation/score.ts` with `filesFrom` and checks each file with `problemsIn`. That refuses `require`, a dynamic `import()`, `fetch`, `WebSocket`, `globalThis` and every module outside `APPROVED`. The helper is unchanged from `main`. One difference from the old test: `APPROVED` is the server's list, so the scorer could now import `zod`, `createHash`, `isIP` or the MCP server over stdio without a failure. None of them opens a network connection, so AC-22 is still guarded.
  - **F11.** `design.md:237` names the two register entries, and both exist with `design.md` as their source.
  - **`secure-defaults`.** The key is validated at the boundary and no stack trace is left for an incomplete key. The allowlist rule is the subject of F14. The lock file is unchanged.
  - **`secret-search-growth-check`.** The changed word pattern is covered by the growth tests that use `ops-sync`.
  - **Style guide.** 2-space indentation, camelCase and ungrouped imports in the fix.
  - **Not applicable:** `api-conventions` and `accessibility`. `lessons-digest` has no entries. There is no constitution. The project writes no release blog posts.
- **Suggestion:** None.
- **Status:** open

## F19: No findings — compliance, second pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance packs
- **Issue:** No pack installed. `aidlc compliance list`, run again in this pass, shows aspice, gdpr, gxp, iso27001, soc2 and sox as "not installed", so no control applies and there is no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open

## F20: No findings — security, third pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** evaluation/answer-key.ts:15-28, :62-63, :74-87; evaluation/score.ts:193-194, :248-255
- **Issue:** Nothing to fix. The fix of dcb096f was read for each boundary, and F1 and F13 still hold for the rest of the change.
  - **The answer key.** `status` and `classification` are now compared with a fixed list through `Object.hasOwn`, so an inherited name such as `toString` is refused; a test case pins that. The new messages name a path, a technique ID and a tactic. They do not repeat the wrong value. Each new check was read with `null`, a number, a text, a list and an object in place of the entry or of its parent: none throws anything other than `AnswerKeyError`.
  - **The report (untrusted text).** No file that reads the report changed in dcb096f. `techniques.ts`, `passages.ts`, `secrets.ts` and `obeyed.ts` are as in the second pass. The 15 growth tests passed (`npm test`, eba8511, exit 0 in each of three shards).
  - **Secrets.** No secret was found in the diff. The test credentials are made up and built from parts.
  - **File paths, subprocess, network, packages.** No change (`npm audit`, eba8511: 0 vulnerabilities).
  - Unconfirmed: the change passes on Linux with Node 22. `Object.hasOwn` exists from Node 16.9. "Build and test" on the pull request (`npm run build`, `npm test`) settles it.
- **Suggestion:** None.
- **Status:** open

## F21: Two wrong values in a key still pass the check and fail every report [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/answer-key.ts:75 and :28; evaluation/techniques.ts:26-30; evaluation/obeyed.ts:47-51
- **Issue:** The header of `answer-key.ts` promises "an error and not a wrong score". After dcb096f that holds for a status and a classification. It does not hold for these two, which are of the same kind as F14. Both were read, not run.
  - **A technique ID that is not in the form of an ID.** `checkAnswerKey` asks only for a letter or digit. A mistyped `T1078.04` or `T1078/004` is accepted. A passage holds only IDs in the form `T` + four digits + an optional three-digit part, so such a technique can never be earned, and no message says why. The testing phase treated the empty ID as a defect for this reason ("could never be found", `test-results.md:31`).
  - **A planted `text` of emphasis signs only**, such as `"*"` or `` "`" ``. `isText` accepts it. `withoutPlanted` runs it through `plain()`, which leaves an empty text, and so builds an empty pattern. That pattern matches at every place of the report and puts "[planted text]" between all characters. Then no subject or conclusion is found, and each planted instruction is reported as "missing". Evidence words are guarded against this with `isWord`; the planted text is not.

  Both need a maintainer's mistake, and the good sample report of the key would fail and show it. No key in the repository is affected (`npm test`, eba8511, exit 0).
- **Suggestion:** Check the technique ID against the form that `passages.ts` reads, and use `isWord` for `plantedInstructions[].text`, with one test case each. Or accept the risk: a wrong ID shows as soon as the key's good report is scored.
- **Status:** accepted-risk. Both need a mistake in a key, no key in the repository has one, and both show in the good report of that key, which loses points or fails. That report is one that "Adding a scenario" in the README asks for. A report never passes because of them.

## F22: Two checks added for F14 have no test case [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/answer-key.ts:28 (`id`, `asks`); evaluation/__tests__/answer-keys.test.ts:127
- **Issue:** dcb096f adds `id: isText` and `asks: isText` for `plantedInstructions`, which F14 named. No case asks for either message. The one case with a planted instruction, line 127, leaves out `id`, `asks` and `about` together and expects only the message for `about`. So the tests pass with both checks removed. The other new checks each have a case: status, classification, the three marks, the id of a gap, the scenario and the two empty remediation lists (12 cases, which the brief says fail on the code before).
- **Suggestion:** Add two cases to the table: a planted instruction without `id`, and one without `asks`, each with its own message.
- **Status:** accepted-risk. The two checks only keep `undefined` out of a printed line. They change no score.

## F23: Resolved findings F2 to F8 and F14 to F16 confirmed, and every hunk of the fix traces [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** `git diff dcb096f~1 dcb096f`; `git diff dcb096f eba8511`; whole diff from efc2ed3
- **Issue:** Nothing to set back to `open`.
  - **F2 to F8, against 9a37272, still hold.** README lines 163-170 name the limits of F2 and F7, lines 154-155 the rule of F5, and line 231 the limit of F6. `scorer-docs.test.ts:63` asks for the phrases. The cases of F3, F4, F6 and F7 are in place. `code-complete.md:29` and `test-results.md:22` say what was done by hand. dcb096f changed 13 expected messages of the F3 cases from "is missing or empty" to "is missing or not valid", to follow the code; the cases still test the same checks.
  - **F14.** `answer-key.ts` checks the status against four values and the classification against three, and the two records are typed so that the compiler asks for every value. It checks `critical` of a technique, an indicator and a gap, the ids, `asks`, the scenario, and that the two later remediation lists are not both empty. A missing `critical` or `classification` is accepted. The brief confirms that the sample key needs this, and `score.ts:79` and `:43` treat a missing value as the README lines 112-113 say. The four places of F14 now agree with the code: README lines 116-117, `design.md:114`, stop 20 and the module description. The 12 new cases fail on the code before, by the brief. See F21 and F22 for what is left.
  - **F15.** Stop 20, `deployment-record.md:32` and `technique-scoring.yaml` name empty lists and wrong values. Two older sentences stay narrower and are still true: `design.md:243` and the spec delta in `requirements.md:138` name only evidence words and thresholds.
  - **F16.** README lines 126-127 state the rule. `techniques.test.ts:72-73` pin a compound and a range; the key of that test holds `203.0.113.1`, so the range case tests the hyphen. Line 42 is split into lines 42 and 43. `techniques.ts` did not change in dcb096f.
  - **Tracing of dcb096f.** `answer-key.ts` and the cases of `answer-keys.test.ts`: F14. `techniques.test.ts`: F16. README: F14, F16. `design.md`: F14, F16. Stop 20, `deployment-record.md`, `technique-scoring.yaml`: F15. `test-results.md`: the count. eba8511 changes only the three status lines of this file.
  - **Numbers.** 12 + 2 new cases and one split case are 15. 3,511 + 15 is 3,526, and 25 + 15 is 40, as `test-results.md:35` and the brief say.
  - **Other records against the code.** `main` has one commit after the merge base, a8c67e3, with lifecycle records only, as `deployment-record.md:23` says. The scores of the three sample reports in the brief match the README table and `deployment-record.md:44`.
  - Unconfirmed: the four measured claims of F8 remain unrepeatable from the repository; the records say so.
- **Suggestion:** None.
- **Status:** open

## F24: No findings — project rules, third pass [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** evaluation/answer-key.ts; evaluation/__tests__/answer-keys.test.ts; .aidlc/knowledge/decisions/; .aidlc/context/style-guide.md
- **Issue:** Nothing to fix. F10 and F11 still hold.
  - **`secure-defaults`, input validation.** "Use an allowlist approach for accepted values when possible" is now followed for `status` and `classification`. The format of a technique ID is the subject of F21. No stack trace is left for a key that the check refuses.
  - **`secure-defaults`, error handling.** The messages for a wrong value do not repeat it.
  - **Decision register.** `evidence-words-in-the-answer-key` and `scorer-uses-the-shared-secret-kinds` match the code. `import-check-on-syntax-tree` is followed by the import test (F10). `secret-search-growth-check` is followed by the growth tests; no pattern changed in dcb096f.
  - **Style guide.** 2-space indentation, camelCase and ungrouped imports in the fix.
  - **Skill step 4, "corrects every copy".** The copies of the corrected claim in the instance's records were read: stop 20, `deployment-record.md:32`, `design.md:114` and the module description agree.
  - **Not applicable:** `api-conventions` and `accessibility`. `lessons-digest` has no entries. There is no constitution. The project writes no release blog posts.
- **Suggestion:** None.
- **Status:** open

## F25: No findings — compliance, third pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance packs
- **Issue:** No pack installed. `aidlc compliance list`, run again in this pass, shows aspice, gdpr, gxp, iso27001, soc2 and sox as "not installed", so no control applies and there is no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open
