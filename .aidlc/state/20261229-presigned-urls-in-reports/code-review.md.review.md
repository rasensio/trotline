---
artifact: code-review.md
reviewer: aidlc-reviewer
instance: 20261229-presigned-urls-in-reports
pass: 1
base: main (merge base 2a99dfa)
head: 57636eb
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
