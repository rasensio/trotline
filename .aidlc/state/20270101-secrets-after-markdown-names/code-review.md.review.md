---
artifact: code-review.md
reviewer: aidlc-reviewer
---

Reviewed: `git diff main...HEAD` (merge base 2021d83, head 2bd8d31), first pass. The reviewer cannot run code. F2 and F3 come from tracing `tools/src/secrets/hide.ts` by hand, and each names the test that settles it. `V` stands for a made-up value.

Re-review: `git diff main...HEAD` again from the merge base 2021d83, head 1cc88cd. The code is that of e5e74a5; 1cc88cd changes only this file. F10 to F14 are new. F5 is set back to `open`. F11 comes from tracing `hide.ts` by hand, on this branch and on `main`.

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** tools/src/secrets/hide.ts, whole diff
- **Issue:** Nothing to report as a vulnerability. Trust boundaries the diff touches: untrusted log text read by new patterns, and secrets, which this code hides. It touches no file path, subprocess, query, sign-in, permission or new deserialization; `JSON.parse` in `isObjectOrList` is unchanged. Checked:
  - **Time on hostile text.** Every new repeat has a limit (`TO_SIGN`, `TO_VALUE`, `JOINED`, `OPENING`) or uses up the text it read (`MARKS`, `CODE`, which stops at the next backtick or line end). `closingMarks` reads the marks once, left to right, and its inner loop runs at most once per sign character. Reading a value again always moves forward, because `start` lies behind the name, and it is limited to 200 characters. `npm test` exit 0 on 54a43d4 includes the timing tests.
  - **Secrets in the diff.** None. Test values are put together from parts in `tools/src/__tests__/secret-examples.ts`, and the ARNs use the documentation account.
  - **Logging and errors.** The new code logs nothing and throws nothing.
  - **Dependencies.** `package.json` and `package-lock.json` are unchanged; `npm audit` exit 0 on 54a43d4.
  - Two places where the protection misses a value are F2 and F3. They are misses of a filter that an attacker gains nothing from, so they are under the adversarial lens and not rated as vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F2: A value that main hides becomes readable inside backticks that begin with an ARN [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/secrets/hide.ts:281-288 (`code`, `isReadAgain`); code-complete.md "What to know when reviewing"; test-results.md "Left as it is"
- **Issue:** After a marked name, a value in backticks that is not hidden is never searched for names. In `` **password:** `arn:aws:iam::111122223333:user/bob,password=V` next ``, `codeAt` returns the whole text in backticks, `NOT_A_SECRET` takes it for an ARN because of its `\S+`, nothing is yielded, and `isReadAgain` is false because `code` is set and not joined. The search goes on behind the value, so `V` stays readable. The same happens with `&` in place of the comma. On `main`, the value of the first name is `**`, the search goes on word by word, and `password=V` is hidden. So this is a regression against `main`, which design step 5 and the roadmap item's AC-2 were meant to prevent. `code-complete.md` says an ARN "stays after a plain name too", but after a plain name `wordAt` ends the ARN at `,` or `&` before the next setting, and `V` is hidden. Stop 14 accepted such differences as "scrambled texts", and a watcher kept that, not a person. The form is unlikely, but the fix is one condition.
- **Suggestion:** Read the value again whenever it was not hidden, also for a value in backticks of at most `MOST_READ_AGAIN` characters. Add a test citing `code-review F2` with the comma and the `&` form that expects no `V` in the result. Correct the sentence in `code-complete.md` and the matching one in `test-results.md` in the same commit.
- **Status:** resolved (e5e74a5)

## F3: A phrase in bold is missed when `_`, a full stop or a bracket stands directly before the opening sign [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/secrets/hide.ts:80 (`BEFORE_CLOSING`) and 167-173 (`isOpening`); requirements.md AC-3
- **Issue:** A run that does not touch the name counts as closing when the character before it is a letter, a digit or one of `_.!?)]}%`. So in `_**Admin password:**_ V`, which is bold and italic together, and in `1.**Admin password:** V`, the `**` before "Admin" is not open, the `**` behind `:` is not skipped, and `V` stays readable. In the first text a marker replaces `**_`, so the answer counts a hidden secret while the secret is still there. AC-3 asks for the value to be hidden when the name is the last word of a phrase in bold. `main` leaves both texts readable too, so this is no regression, and italic alone is out of scope. The tests try a phrase only at the start of the text, after `- ` and after `, `.
- **Suggestion:** Decide whether a sign is open by what follows it as well: a run with no blank behind it and a blank, the start of the line or one of `_*(` before it opens. At least take `_` out of the closing characters when one single `_` stands there. Add `_**Admin N:**_ ` and `1.**Admin N:** ` to `PHRASES`, or name both under "Gaps" in `test-results.md` and "Known after the release" if they stay.
- **Status:** accepted-risk — no regression against `main`; bold and italic together needs support for italic, which the requirements leave out, and `1.**` without a blank is no list in Markdown. Named under "Gaps" in `test-results.md` and "Known after the release" in `deployment-record.md` (e5e74a5)

## F4: The timing tests for "the signs alone" never reach the new code [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/secret-examples.ts:113 (`"**", "***", "__", "`", "**a "`); tools/src/secrets/hide.ts:237; tools/src/__tests__/hide-text.test.ts:123
- **Issue:** AC-6 asks for steady time on text that repeats "the signs alone". The five pieces for it hold no `=`, `:` or `--`, so `secretSettings` returns at line 237 before `closingMarks` is created, in all three arrangements of `hide-text.test.ts` and both of `hide-json.test.ts`. These ten tests would pass with `closingMarks` removed. Reading the code gives no reason to expect a slow search; the point is that no test shows it for a long run of signs in front of a name. The changed title in `hide-text.test.ts` also puts this instance's AC-6 on every older piece of `NEAR` and `SHARED`, which it does not cover.
- **Suggestion:** Add arrangements that end in a name, such as `piece.repeat(n) + "password: x"` and `"**a ".repeat(n) + "**password:** x"`, so that a million marks are read by `closingMarks`. Cite the new AC-6 only on the `MARKDOWN_PIECES` rows.
- **Status:** resolved (e5e74a5)

## F5: The required check may fail more often on Linux, and the release plan answers with a second run [minor] [open]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** test-results.md "Linux timing tests fail now and then"; deployment-record.md "Steps, in order", step 3
- **Issue:** Unconfirmed: no Linux result exists for this phase, and `npm test` exit 0 on 54a43d4 is macOS with Node 24. The command that settles it is `npm test` on Linux with Node 22, run a dozen times on the branch with `main` merged and on `main`. `test-results.md` reports a failed run in 4 of 11 on the branch against 1 of 12 on `main`, each a limit of `expectSteadySearch`. It says the branch adds "about 60 searches". The diff adds 85: 17 pieces in three arrangements in `hide-text.test.ts` and in two in `hide-json.test.ts`, each searched at three lengths. The plan is to run the job again when only such a limit fails. That makes a failing required check normal, and a real slow search would look the same on its first failure.
- **Suggestion:** Keep the count of new searches low: drop pieces that never reach the new code (F4) and those that repeat the same path, or run the two timing files on their own so that other test files do not take the processor. Correct "about 60" in `test-results.md`. Then record the Linux runs for the final code in `code-review.md`.
- **Status:** open — set back in the re-review. e5e74a5 does two of the three things: the count is 72 (12 pieces in five arrangements, 6 signs in two), and `test-results.md` gives 85 and 72. The third is missing: the brief has no Linux result for e5e74a5 ("running now, no result yet"), so how often the required check fails is as unconfirmed as in the first pass, and step 3 of the release plan is unchanged. The new F4 tests read a million marks each, so 72 against 85 does not show fewer failures. Settle it with the Linux runs: then `resolved` with the figures in `code-review.md`, or `accepted-risk` with them as the reason

## F6: Every hunk traces to a task, and one file to the design phase only [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole diff outside `.aidlc/state/20270101-secrets-after-markdown-names/`
- **Issue:** Traced:
  - `tools/src/secrets/hide.ts`, `hide-markdown-names.test.ts` and the `HARMLESS` lines: T1. The change of f5985db (`JOINED`, `codeAt` with `isJoined`) is the testing phase's fix for AC-4 under T1, recorded in stops 10 and 13.
  - `MARKDOWN_PIECES` and the hunks in `hide-text.test.ts` and `hide-json.test.ts`: T2.
  - `evaluation/__tests__/report-secrets.test.ts`: T3. `evaluation/reference-results/` has no change (AC-11).
  - `docs/ARCHITECTURE.md`: T4. The new sentence is true for names with `=` or `:`, and the README section "Hidden secrets" stays true.
  - `.aidlc/knowledge/decisions/closing-signs-need-an-opening-one.yaml` (a35fd59) is named by no task. It is the record of design decision 1, which `design.md` names, and it changes no behaviour. Its description matches the code and `evaluation/secrets.ts:38`.
  - No new option, export or abstraction beyond what T1 names. `kinds.ts` is unchanged.
  - Record claims checked against the code and found true: 119 tests in `hide-markdown-names.test.ts`; each row of the design's table "When a sign is open"; `**password: ** V` and `**Admin password (old):** V` stay readable; `` `--password` V `` stays readable. `design.md` "Interfaces" still shows the `CODE` pattern and the `codeAt` signature from before stops 10 and 13, which those stops record.
- **Suggestion:** None.
- **Status:** open

## F7: The list of texts that describe hiding leaves out the agent's prompt and two guides [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** requirements.md "Texts that describe what is hidden"
- **Issue:** `.aidlc/guidance/removing-a-feature.md`, step 1, asks for "every file that describes the feature", and for each generated file its sources. The table does not list `workflow/system-prompt.md` ("The tools hide known kinds of secret"), `adapters/claude-code/prompt.md`, which is built from it, `docs/ocsf-aws-mapping.md` or `docs/workflow-safeguards.md`. The guidance exists because a list once missed `workflow/system-prompt.md`. The reviewer read the text that f956e1e added to these files: it names no form of a name, so it stays true. Their current text was not read in full, and `docs/product/manual.html` was not read.
- **Suggestion:** Add the four files to the table with "Stays: it names no form" after reading each from start to end, and check `docs/product/manual.html` the same way. No test can show this; it is a record.
- **Status:** resolved (e5e74a5) — a record, which no test can show

## F8: No other findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole diff
- **Issue:** Apart from F7, nothing to report. Checked:
  - **Style guide:** 2-space indentation, camelCase names, constants in capitals as the file already writes them, ungrouped imports.
  - **`secure-defaults`:** F1.
  - **`accessibility` and `api-conventions`:** no user interface and no REST API in the diff.
  - **`lessons-digest`:** it has no entries.
  - **`removing-a-feature`:** the spec delta in `requirements.md` covers the one requirement that changes.
  - `.aidlc/context/constitution.md` does not exist. `design.md` says no decision of this change is project-wide and ADR-0001 is not touched; the diff changes no file of a decision register.
- **Suggestion:** None.
- **Status:** open

## F9: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** none
- **Issue:** No pack installed, as the brief's result of `aidlc compliance list` says. There is no control to apply and no compliance file.
- **Suggestion:** None.
- **Status:** open

## F10: No findings — security, re-review [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** tools/src/secrets/hide.ts:285-290 (e5e74a5), and the whole diff again
- **Issue:** Nothing to report as a vulnerability. The trust boundaries are those of F1: untrusted log text, and secrets. Checked for the fix commit and for the whole change:
  - **Time on hostile text.** e5e74a5 adds one case of reading again: a value in backticks that stays. It is limited to 200 characters like the others, and the search still moves forward, because `start` lies behind `afterSign`, which lies behind the name. Names still reach `closingMarks` in rising order. `CODE` can scan to the line end without a match only once per line, because a later backtick on the line would close it. `npm test` exit 0 on e5e74a5, 4,623 of 4,623, includes the timing tests. The brief's run with a quadratic `closingMarks` in a copy fails 26 of them, so they do watch this code.
  - **Secrets in the diff.** None in e5e74a5 or elsewhere. The new test builds its value from `PASSWORD` in `secret-examples.ts` and uses the documentation account in its ARN.
  - **Logging, errors, dependencies.** The fix logs nothing and throws nothing. No package file changes; `npm audit` reports 0 vulnerabilities on e5e74a5.
  - F11 is one more miss of the filter, of the same kind as F2. An attacker gains nothing from it, so it is under the adversarial lens.
- **Suggestion:** None.
- **Status:** open

## F11: The same regression as F2 remains for a value in quotes, and for a value of more than 200 characters [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/secrets/hide.ts:289 (`isReadAgain`, `!quoted`) and :86 (`MOST_READ_AGAIN`); code-complete.md "What to know when reviewing"; test-results.md "Left as it is"
- **Issue:** Unconfirmed: no test or run shows it. The command that settles it is `hideInText` on the two texts below, on e5e74a5 and on 2021d83.
  - **In quotes.** In `**password:** "arn:aws:iam::111122223333:user/bob,password=V" next`, `closingMarks` skips the `**`, `quotedAt` returns the text in quotes, `NOT_A_SECRET` takes it for an ARN because of its `\S+`, and `isReadAgain` is false because the value is quoted. The search goes on behind the closing quote, so `V` stays readable. The same holds with `&`, and for the forms `` `password`: `` and `**password**:`. On `main` the value of the first name is `**`, or the name is not read at all, the search goes on word by word, and `password=V` is hidden.
  - **More than 200 characters.** The fix of F2 stops at `MOST_READ_AGAIN`. An ARN of more than 200 characters in backticks with `,password=V` behind it stays readable, and `main` hides `V`.
  - **The records.** After a plain name in quotes, `V` stays readable on `main` too, so the sentence in `test-results.md`, "stays after a plain name too", is true for this form. The sentence that e5e74a5 wrote in `code-complete.md`, that a setting behind a comma or `&` "is hidden, in backticks too", is not true in quotes or beyond 200 characters. `test-results.md` says of the 78 texts that "those looked at are of the kinds above" and does not say how many were looked at. The first pass found F2 in such a rest.
  - The form is as unlikely as that of F2, and no criterion names it. It is rated minor for that reason.
- **Suggestion:** Read a value in quotes again too when it was not hidden and a marked name stands before it: `isMarked && (quoted ? !isHidden : !code || code.isJoined || !isHidden)`, with the same limit. Add the quoted form to the F2 test. Or accept the risk, and then say in `code-complete.md` and `test-results.md` that a value in quotes and a value of more than 200 characters are not read again, and how many of the 78 texts were looked at.
- **Status:** resolved (81390e4) — for a value in quotes. The limit of 200 characters stays, to keep the time of a search steady, and is named in `code-complete.md`, `test-results.md` ("Gaps") and `deployment-record.md` ("Known after the release")

## F12: What the re-review confirmed — adversarial [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** commit e5e74a5; whole diff from 2021d83
- **Issue:** Checked each earlier finding against its commit, and the whole change again:
  - **F2, resolved: confirmed.** `isReadAgain` now also holds for a value in backticks that was not hidden. Traced for `**N:** ` and `` `N`: `` with `,` and `&`: the ARN stays, the second name is read, and `V` is hidden together with the closing backtick, so the text still ends in ` next`. The test "in backticks does not keep a secret after it readable (code-review F2, …)" cites the finding and covers four forms and four separators. The brief says it failed before the change to `hide.ts` and passes after it. The values that stay in backticks (`null`, `****`, a marker, an ARN) hold no name with `=` or `:`, so reading them again hides nothing more; the tests for AC-9 pass in `npm test` exit 0 on e5e74a5. What remains is F11.
  - **F3, accepted-risk: rightly accepted.** Traced on `main`: both texts are readable there too, with the same marker in place of `**_`, so nothing gets worse. The finding is minor, both texts are under "Gaps" in `test-results.md` and "Known after the release" in `deployment-record.md`, and `1. **Admin password:** V` with a blank is hidden.
  - **F4, resolved: confirmed.** `MARKDOWN_SIGNS` is repeated before ` password: ` in `hide-text.test.ts` and `hide-json.test.ts`, so `closingMarks` is created and reads the signs; both tests cite `code-review F4` and expect exactly one hidden value. A run of one sign alone is one mark, so only `**a ` and `` `a `` give many marks; the brief's run with a quadratic copy fails exactly these. The title with AC-6 is now only on the `MARKDOWN_PIECES` and `MARKDOWN_SIGNS` rows.
  - **F5, resolved: not confirmed, set back to `open`.** The reason is on its status line.
  - **Counts.** 4,620 tests before the fix, plus 1 for F2 and 12 for F4, less 10 for the five pieces taken out of two files, is 4,623, as the brief reports. 72 searches is right.
  - **Hunks of e5e74a5.** The hunk in `hide.ts` traces to F2; the hunks in the three test files and `secret-examples.ts` to F2, F4 and F5; the hunks in `code-complete.md`, `test-results.md`, `deployment-record.md` and `requirements.md` to F2, F3, F5 and F7. No new option, export or abstraction. The rest of the diff is as F6 traced it.
  - **Records.** `deployment-record.md` and `docs/ARCHITECTURE.md` match the code. `test-results.md` matches it but for the sentence F11 names; its figure of 78 in 30 million matches the brief. `design.md`, steps 3 and 5 and "Interfaces", describes the code of before stops 10 and 13 and before F2; the stops and this file record the differences. The figures 4,611 and 4,620 in `code-complete.md` and `test-results.md` are those of their phases; the final 4,623 belongs in `code-review.md`.
- **Suggestion:** None.
- **Status:** open

## F13: What the re-review confirmed — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** requirements.md "Texts that describe what is hidden"; commit e5e74a5
- **Issue:** Nothing new to report.
  - **F7, resolved: confirmed for the record, in part by reading.** The table now lists the seven files and `docs/product/`, and no test can show a record, as its status line says. The reviewer read `workflow/system-prompt.md` and `docs/workflow-safeguards.md` from start to end: both speak of known kinds of secret and of markers, and name no form of a name. `adapters/claude-code/prompt.md`, `docs/ocsf-aws-mapping.md`, the two READMEs, `tools/src/tools.ts` and `docs/product/` were not read in this pass.
  - **`removing-a-feature`, "when a statement is corrected":** the corrected count of searches and the corrected ARN sentence have no other copy in the instance's records. The project writes no blog post.
  - **Style guide:** the fix keeps 2-space indentation, camelCase and the file's way of writing constants.
  - **`secure-defaults`:** F10. **`accessibility`, `api-conventions`:** no user interface and no REST API. **`lessons-digest`:** not changed by the diff. No constitution exists, and the diff changes no file of a decision register.
- **Suggestion:** None.
- **Status:** open

## F14: No findings — compliance, re-review [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** none
- **Issue:** No pack installed, as the brief says. There is no control to apply and no compliance file.
- **Suggestion:** None.
- **Status:** open
