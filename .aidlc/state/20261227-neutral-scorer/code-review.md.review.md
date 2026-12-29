---
artifact: code-review.md
reviewer: aidlc-reviewer
instance: 20261227-neutral-scorer
pass: 1
base: main (merge base efc2ed3)
head: 326b531
---

# Code review findings: 20261227-neutral-scorer

Whole change read with `git diff main...HEAD`, tests included. Check results from the brief, all on
commit 653e9e3: `npm run build` exit 0, `npx tsc --noEmit` exit 0, `npm test` 101 of 101 files and
3,486 of 3,486 tests, `npm audit` 0 vulnerabilities. 326b531 changes only files under
`.aidlc/state/20261227-neutral-scorer/`. Not run: Linux with Node 22.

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
