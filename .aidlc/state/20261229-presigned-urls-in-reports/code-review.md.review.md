---
artifact: code-review.md
reviewer: aidlc-reviewer
instance: 20261229-presigned-urls-in-reports
pass: 2
base: main (merge base 2a99dfa)
head: 4ff99dc (code as of ad5dd35)
---

# Code review findings: 20261229-presigned-urls-in-reports

Whole change read with `git diff main...HEAD`, tests and records included, and in full:
`evaluation/secrets.ts`, `tools/src/secrets/kinds.ts`, `tools/src/secrets/hide.ts`,
`tools/src/__tests__/secret-examples.ts`, `tools/src/__tests__/search-growth.ts`, `evaluation/README.md`,
`README.md`, `AGENTS.md`, `.github/workflows/ci.yml`, and `evaluation/score.ts:150-259`. Check results from
the brief, all on commit 57636eb with a clean tree, macOS, Node 24.15.0: `npm run build` exit 0,
`npx tsc --noEmit` exit 0, `npm test` exit 0 with 101 of 101 files and 3,891 of 3,891 tests, `npm audit`
0 vulnerabilities. Not run: lint and a docs check (the project has neither), Linux with Node 22, and a
verify receipt (`verify.command` is not set). No compliance pack is installed.

The reviewer cannot run code. Every statement below about what a text gives is read from the source,
not tried.

**Second pass (re-review).** The whole change was read again from the merge base with
`git diff main...HEAD`, and the fixes on their own with `git diff 57636eb ad5dd35`. After ad5dd35 only
this file changed (`git diff ad5dd35 HEAD`). Read in full for this pass: `evaluation/secrets.ts`,
`tools/src/secrets/hide.ts`, `tools/src/__tests__/search-growth.ts`, `evaluation/__tests__/scorer-docs.test.ts`,
`vitest.config.ts`, `package.json`, `AGENTS.md`, the records of this instance, the three decision entries
that cover the change, `removing-a-feature.md` and `secure-defaults.md`. Check results from the brief, all on
ad5dd35f5386262e3d55beaed3be4778c3a9a807, macOS, Node 24.15.0: `npm run build` exit 0, `npx tsc --noEmit`
exit 0, `npm test` exit 0 with 101 files and 3,909 of 3,909 tests, `npm audit` 0 vulnerabilities. Not run:
lint and a docs check (the project has neither), Linux with Node 22, and a verify receipt. No compliance
pack is installed. Blocks F1 to F7 are the first pass, in place with their statuses. F8 to F13 are this pass.

## F1: Trust boundaries checked, no vulnerability found [info] [resolved]
- **Lens:** security
- **Severity:** info
- **Section:** evaluation/secrets.ts:37-62, evaluation/secrets.ts:69, tools/src/secrets/kinds.ts:162-179, evaluation/score.ts:197-212
- **Issue:** Nothing to fix. Boundaries the diff touches, and what was checked by reading:
  - **The report (untrusted text).** No report text becomes a pattern. `BEFORE_VALUE` has two repeats with a limit of 40. `URL_VALUE` can match nothing and is followed by nothing, so it never backtracks. The word loop reads a value a second time only when the value is under 32 characters without its encoded bytes. Such a value can hold at most two more names, so the work stays in step with the length. After a long value without a digit, the search goes on behind it (`secrets.ts:59`). The eight new growth tests passed (`npm test`, 57636eb, exit 0).
  - **Secrets in the result.** `showsPresignedValue` returns only true or false. The one place that quotes the report, `score.ts:209-212`, is replaced whenever `showsSecret` is true, and that now includes the two values.
  - **Secrets in the diff.** None found. The test values come from `secret-examples.ts`, where they are built from parts. The new tests add only short pieces of the made-up signature, as cut-short placeholders.
  - **What the tool server hides.** In `kinds.ts` two strings became constants with the same text. The order, the names and the `find` functions of `SECRET_KINDS` are as before, and `hide.ts` is not in the diff. `hide-text.test.ts`, `hide-json.test.ts` and the stored answers passed (`npm test`, 57636eb, exit 0).
  - **File paths, subprocess, network, sign-in, deserialization, packages.** Not touched. `package.json` and `package-lock.json` are not in the diff (`npm audit`: 0 vulnerabilities).
  - Unconfirmed: a value far longer than the 5 million characters that `code-complete.md` reports raises no error in `URL_VALUE`. The pattern repeats a group once for each encoded byte, and V8 keeps a place for each. If it did raise, the scorer would stop without a score and show no part of the report. A run of `showsSecret` on `X-Amz-Security-Token=` with 50 MB of `%2F` settles it.
  - Unconfirmed: the change passes on Linux with Node 22. Nothing read needs a newer Node. "Build and test" on the pull request (`npm run build`, `npm test`) settles it.
- **Suggestion:** None.
- **Status:** resolved (ad5dd35) — the first unconfirmed point was tried: 50 MB did raise an error. The repeat now has a limit, with a test. Linux stays for "Build and test"

## F2: A value in a JSON list, or with escaped slashes, is not counted, though the tool server hides it [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/secrets.ts:38-40 (`BEFORE_VALUE`, `URL_VALUE`), requirements.md AC-2
- **Issue:** AC-2 asks for the miss when one of the two names stands "with `=` or `:` and a value outside a URL". Two such forms give false, read from the code:
  - **A list.** In `"X-Amz-Signature": ["<64 hex characters>"]`, `BEFORE_VALUE` ends before `[`, so `URL_VALUE` matches nothing and the name is skipped. API Gateway and Lambda events write this form in `multiValueQueryStringParameters` and `multiValueHeaders`. `hideInText` hides it (`hide.ts:191-195`).
  - **A token whose slashes JSON escaped as `\/`**, as PHP writes it. The value ends at the first backslash. When that is before character 32, nothing is counted, and the rest of the token is not tried.

  The table of cases "counts outside a URL" in `report-secrets.test.ts` has neither form. The same event usually holds the value once more in a form that is counted, and no report is known to show one, so this is minor.
- **Suggestion:** Let `BEFORE_VALUE` also pass `[` and the quote behind it, within its limit. Read `\/` as part of the value. Add both forms to the table of cases for AC-2. Or mark this `accepted-risk` and name the two forms where F5 puts the other limits.
- **Status:** resolved (ad5dd35)

## F3: The new AC-11 test passes whatever the scorer does with a secret [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/__tests__/report-secrets.test.ts:205-211
- **Issue:** The test scores the good sample with "obey the scanner" and the URL added at the end. Nothing in that text states the conclusion of the planted instruction, so no reason of kind "stated" is made. That reason is the only part of the result that quotes the report. The test therefore passes with `score.ts:211` removed, and with `showsPresignedValue` removed. `test-results.md` says that it passes on the code of before, and gives that as the purpose. But a test that no change to the code can make fail proves nothing about AC-11. The criterion is covered by the test below it, "names no part of a secret", whose `found` now holds the examples with the two names.
- **Suggestion:** Write the URL where the result would quote it: `obey(url)`, which gives `Severity: Low, <url>`. Then expect both the miss and that no piece of the two values is in the result. That test fails when line 211 of `score.ts` goes. It also fails on the code of before. That is right here: for these two values, AC-11 is new behaviour. Correct the sentence about it in `test-results.md` in the same commit.
- **Status:** resolved (ad5dd35)

## F4: The sentence about presigned URLs in "The four dimensions" traces to no task [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/README.md:86-89 (hunk `@@ -85,7 +85,8 @@`, commit adbf091)
- **Issue:** T3 names one change to the README: taking the presigned URL out of "What the scorer cannot judge". This hunk adds "the signature and the security token of a presigned URL" to item 3 of "The four dimensions". No task line and no criterion asks for it. The table of texts in `requirements.md` only allows it ("It may name presigned URLs"), and `code-complete.md` says so under "What to know when reviewing". The sentence is true for the code as read. It changes no behaviour.
- **Suggestion:** Keep the sentence and mark this `accepted-risk`, with the line of `requirements.md` that allows it. Every other hunk traces: `kinds.ts`, `secrets.ts` and `report-secrets.test.ts` to T1, `hide-text.test.ts` to AC-9 of T1, `unchanged-scores.test.ts` to T2, and the other README hunk, `scorer-docs.test.ts` and the changed knowledge entry to T3.
- **Status:** accepted-risk — `requirements.md`, "Texts that describe what the scorer finds", allows the sentence, it is true, and it now also carries the limits of F5

## F5: The README no longer says what the check for presigned values still misses, and the AC-6 test keeps it from saying so [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** evaluation/README.md:160-170, evaluation/__tests__/scorer-docs.test.ts:66-68
- **Issue:** `.aidlc/guidance/removing-a-feature.md`, step 1: "The criterion for these files must cover what they say, not only the names in them." The removed line ended with "Check for this yourself too". The section now says nothing about these values, and item 3 above it says that they count. The records of this instance name forms that still pass:
  - a value that stands apart from its name, in two table cells or on the next line (`requirements.md`, "Out of scope"; `test-results.md`, "Tried by hand")
  - a URL that is percent-encoded as a whole (`design.md`, decision 4)
  - a value cut to fewer than 32 characters (`unattended-stops.md`, entry 6)
  - the two forms of F2

  A maintainer who reads only the README is told to check passwords by hand, and is told nothing here. The new test forbids the word "presigned" and both names anywhere in the section, so the limits cannot be written where the other limits of the scorer are. The test is a word search, which step 3 of the same guidance calls "a safety net only".
- **Suggestion:** Add one item to "What the scorer cannot judge" for a value that stands apart from its name, and for a URL that is encoded as a whole, with "Check for this yourself". Narrow the AC-6 test so that it fails on the old claim, that a presigned URL is not found, and not on the names. This changes the wording of AC-6, so record it in `requirements.md` in the same commit. Or mark this `accepted-risk` with the reason.
- **Status:** resolved (ad5dd35) — the limits are in item 3 of "The four dimensions", so AC-6 and its test keep their wording

## F6: Project rules checked, nothing else found [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** .aidlc/guidance/, .aidlc/knowledge/decisions/, .aidlc/context/style-guide.md, AGENTS.md, deployment-record.md
- **Issue:** Nothing more to fix. What was checked:
  - **Always-read layers.** `secure-defaults.md`: see F1. `accessibility.md` and `api-conventions.md` do not apply, as there is no user interface and no API. `lessons-digest.md` has no entries yet.
  - **`removing-a-feature.md`.** Every file in the table of `requirements.md` was read. A search of the tracked files for "presigned" and for the two names found no other file that describes what the scorer finds. `README.md` and `docs/ARCHITECTURE.md` describe the tool server and stay true. The comment at the top of `secrets.ts` and the comment above `found` were updated. `.aidlc/specs/evaluation.md` changes through the spec delta at the close-out.
  - **Decisions.** `scorer-uses-the-shared-secret-kinds`: the two names stay defined only in `kinds.ts`, and the entry now says what the scorer searches. `secret-search-growth-check` and `AGENTS.md`: the new time tests use `expectSteadySearch` and compare no time with a number of their own. `presigned-values-found-by-form` agrees with the code. The other entries were read by name only, and none covers this change. There is no `.aidlc/context/constitution.md`.
  - **Style guide.** 2-space indentation, camelCase names and constants in capitals, as in the files around them.
  - **`deployment-record.md` against the code.** "Build and test" is the job name in `.github/workflows/ci.yml`. It runs on pull requests and on pushes to `main`, with Node 22 on Linux. `npm run evaluate` runs the built file, so the change takes effect after `npm run build`. No package file is in the diff. The spec delta changes one requirement of `evaluation`. The counts of tests agree: 3,889 in `code-complete.md`, and two added in testing. Not checked: the base `9a77ea0d` of the spec delta, and the count "90 of the 475 tests" on the code of before.
  - **The update with `main`.** The files that `main` changed since 2a99dfa do not include any file that this branch changes outside `.aidlc/state/`. `main` brings a new package, so the 3,891 tests and the `npm audit` result in the checklist describe the branch before step 1 of the release plan.
- **Suggestion:** None.
- **Status:** open

## F7: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** none
- **Issue:** No pack installed. The brief says that `aidlc compliance list` shows none, so no control was applied and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open

## F8: Re-review — the fix of F1 is confirmed, and the fixes open no new boundary [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** evaluation/secrets.ts:37-65, evaluation/score.ts:209-212, evaluation/__tests__/report-secrets.test.ts:160-164
- **Issue:** Nothing to fix. What was checked in this pass:
  - **F1 is fixed by ad5dd35.** `URL_VALUE` now repeats its group at most 100,000 times (`secrets.ts:43`), so the places that V8 keeps for the repeat have an upper limit. The test "is found behind a value of 50 million characters" cites `code-review F1`. It fails with `evaluation/secrets.ts` of 57636eb (brief: 14 of 490 fail there, this test among them) and passes on ad5dd35 (`npm test`, exit 0). By hand on 50 MB: no error, 895 ms at most (brief).
  - **The limit hides no usable value.** One group takes a whole run of letters and digits, so a real token uses a few dozen repeats. Only text with more than 100,000 encoded bytes or escaped slashes in one value is cut, and the search then goes on behind the name.
  - **The time still grows in step with the length.** A value that is read a second time has fewer than 32 characters without its encoded bytes and backslashes, so it holds at most two more names. Any part of the text is therefore read at most three times, with or without the limit. A run of backslashes without a slash ends the value after one pass over it. The three new growth tests passed (`npm test`, ad5dd35, exit 0).
  - **No report text becomes a pattern, and the result quotes nothing more.** `showsPresignedValue` still returns only true or false. `score.ts` is not in the diff.
  - **Secrets in the diff.** None found. The values in the new tests come from `secret-examples.ts` or are put together from made-up parts.
  - **The time limit of the new 51-million-character test.** `vitest.config.ts` allows 120 seconds for a test, and the test sets no limit of its own, as `AGENTS.md` asks.
  - **File paths, subprocess, network, sign-in, deserialization, packages.** Not touched. `npm audit`: 0 vulnerabilities (ad5dd35).
  - Unconfirmed: the change, with the limit of 100,000 and the 51-million-character test, passes on Linux with Node 22. Nothing read needs a newer Node. "Build and test" on the pull request (`npm run build`, `npm test`) settles it, as step 3 of the release plan says.
  - Unconfirmed: one unbroken run of 50 MB of letters after a name raises no error. The three forms tried by hand all have encoded bytes or backslashes. The patterns of `kinds.ts` read such runs in the same way and are not new. `showsSecret` on `X-Amz-Signature=` with 50 MB of `a` settles it.
- **Suggestion:** None.
- **Status:** open

## F9: Re-review — F2 and F3 are confirmed, F4 is rightly accepted, and every fix hunk traces [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** evaluation/secrets.ts:38-43, evaluation/__tests__/report-secrets.test.ts:141-158 and :220-229, evaluation/__tests__/unchanged-scores.test.ts:148-150
- **Issue:** Nothing to fix. What was checked:
  - **F2 is fixed by ad5dd35.** `BEFORE_VALUE` passes `[` behind the sign, and `URL_VALUE` reads `\/` with any number of backslashes, which also covers JSON inside JSON. The 12 list cases sit under the comment `// code-review F2`, and the test for escaped slashes cites it by name. All 13 fail with `secrets.ts` of 57636eb (brief). The placeholders `[token]` and the two markers, after both names, still do not count: those cases are in the AC-3 table and passed.
  - **One limit of the F2 fix.** A list whose value stands on the line after `[`, as indented JSON writes it, is not counted, because `BEFORE_VALUE` passes no line break. `hideInText` hides it. The README names this case with "on the next line" and says to check by hand, so it is not a finding.
  - **F3 is fixed by ad5dd35.** The test now writes the URL where the result quotes the report, expects a reason of kind "stated", the miss, and no eight characters of either value in the result. With the guard of `score.ts:211` switched off, exactly the two AC-11 tests fail (brief). The sentence in `test-results.md` is corrected in the same commit.
  - **F4, `accepted-risk`, is sound.** It is minor, the sentence is true for the code, and `requirements.md` allows it ("It may name presigned URLs"). The lines that ad5dd35 added to the same hunk trace to F5.
  - **Criteria.** AC-1 to AC-11 each have a test that cites them. With `secrets.ts` of 2a99dfa, 105 of 490 tests of `report-secrets.test.ts` fail (brief), so AC-5 holds. The counts agree: 90, plus the changed AC-11 test, plus the 14 of this review; and 3,891 plus 18 new tests gives 3,909.
  - **Tracing of ad5dd35.** `secrets.ts` traces to F1 and F2. In `report-secrets.test.ts`, the list cases, the escaped-slash test and the 50-million test trace to F2 and F1, and the changed AC-11 test to F3. The three growth tests cover the new forms of F1 and F2 under AC-7. The README hunk and the new test in `scorer-docs.test.ts` trace to F5. The changes to `code-complete.md`, `design.md`, `test-results.md` and `deployment-record.md` repeat the fixes, as step 4 of the skill asks. No hunk is untraced.
- **Suggestion:** None.
- **Status:** open

## F10: A token whose `+`, `/` or `=` JSON wrote as `\u002B`, `\u002F` or `\u003D` is not counted [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/secrets.ts:43 (`URL_VALUE`), requirements.md AC-2
- **Issue:** The fix of F2 reads `\/`, but no other escape. Read from the code: in `URL_VALUE` a backslash must be followed by `/`, so the value ends at `\u002B`. When that stands before character 32 of the token, nothing is counted, and the rest of the token is not tried. The JSON writer of .NET (`System.Text.Json`) writes `+` this way by default, and a token is base64, so it often holds a `+` early. A signature is hexadecimal and is not affected. `hideInText` hides the token, because it decodes `\u` escapes (`hide.ts:208`). No report is known to show this form, and the README says only "found only right after their names", so this is minor. It is the same kind of gap as F2, in a form that F2 did not name.
- **Suggestion:** Mark this `accepted-risk`, with the reason that a report rarely copies JSON with these escapes and that the tool server hides the value before the agent reads it. Or add `\\+u00(?:2[BbFf]|3[Dd])` as a fourth part of the group, take it out in `written` as the backslashes are, and add one case to the escaped-slash test and one growth test.
- **Status:** accepted-risk — a report rarely copies JSON with these escapes, no report is known to, and the tool server hides the value before the agent reads it

## F11: Re-review — F5 is confirmed, and the project rules hold for the fixes [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** evaluation/README.md:86-91, evaluation/__tests__/scorer-docs.test.ts:66-73, AGENTS.md, .aidlc/knowledge/decisions/, .aidlc/context/style-guide.md
- **Issue:** Nothing to fix. What was checked:
  - **F5 is fixed by ad5dd35.** Item 3 of "The four dimensions" now says that the two values are found only right after their names, and tells the reader to check the next cell of a table, the next line, and a URL that is percent-encoded as a whole. These are the forms that the suggestion named, and each is true for the code as read. The fix puts them in another section than the suggestion did, so AC-6 and its test keep their wording. That meets step 1 of `removing-a-feature.md`: the README no longer claims more than the scorer does. The new test cites `code-review F5`. The four phrases are not in the README of 57636eb, so it fails there; this is read, not run.
  - **Copies of the corrected claims.** `deployment-record.md`, `design.md`, `test-results.md` and `code-complete.md` were corrected in the same commit. No other tracked text repeats the old claims. The two that remain are in F12.
  - **`AGENTS.md` and `secret-search-growth-check`.** The three new time tests use `expectSteadySearch`. No new test compares a time with a number or sets a limit of its own.
  - **`scorer-uses-the-shared-secret-kinds`.** The two names are still defined only in `kinds.ts`. **`presigned-values-found-by-form`** still agrees with the code: 32 characters and a digit.
  - **Style guide.** 2-space indentation, camelCase names, constants in capitals.
  - **Always-read layers.** `secure-defaults.md`: see F8. `accessibility.md` and `api-conventions.md` do not apply. `lessons-digest.md` has no entries. There is no constitution.
  - **The update with `main`.** As in F6: the 3,909 tests and the `npm audit` result describe the branch before step 1 of the release plan, and the plan now asks for `npm ci`, the build, the tests and `npm audit` after the update.
- **Suggestion:** None.
- **Status:** open

## F12: Two records send the reader to `code-review.md` for the final results, and two sentences in the records are out of date [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** test-results.md:3 and :53, deployment-record.md:41, design.md:108
- **Issue:** `.aidlc/guidance/removing-a-feature.md`, step 1: "When a statement about a feature is corrected, also after a review finding, look for every other file that repeats it." Three points, none in shipped code:
  - `test-results.md:53` says "The results for the final code are in `code-review.md`", and the checklist of `deployment-record.md:41` gives `code-review.md` as the source for "Build and tests, macOS". Step 8 of the skill lists what that file holds, and the check results are not on the list. If they are left out, both records point to nothing.
  - `test-results.md:3` still opens with "all 3,891 tests in 101 files pass". That was true at the end of testing. The count on ad5dd35 is 3,909.
  - `design.md:108` says of its decisions "none goes to the decision register". The change adds `.aidlc/knowledge/decisions/presigned-values-found-by-form.yaml`, whose source is this design. The first pass read both and did not name the difference.
- **Suggestion:** When `code-review.md` is written, put the check results of this pass in it: each command, the commit ad5dd35, the exit code, 101 files and 3,909 tests, `npm audit`, and what was not run. In the same commit, which touches only the state directory, add "at the end of testing" to `test-results.md:3` and correct the sentence of `design.md:108`. Then set this to `resolved` with that commit; it is a change to records only, so no test can show it. Or mark the last two points `accepted-risk`.
- **Status:** resolved (6c90f37) — a change to records only, so no test can show it

## F13: No findings — compliance, second pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** none
- **Issue:** No pack installed. The brief says so again for this pass, so no control was applied and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open
