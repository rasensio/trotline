---
artifact: code-review.md
reviewer: aidlc-reviewer
---

Reviewed: `git diff main...HEAD` (merge base 2021d83, head 2bd8d31), first pass. The reviewer cannot run code. F2 and F3 come from tracing `tools/src/secrets/hide.ts` by hand, and each names the test that settles it. `V` stands for a made-up value.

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

## F5: The required check may fail more often on Linux, and the release plan answers with a second run [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** test-results.md "Linux timing tests fail now and then"; deployment-record.md "Steps, in order", step 3
- **Issue:** Unconfirmed: no Linux result exists for this phase, and `npm test` exit 0 on 54a43d4 is macOS with Node 24. The command that settles it is `npm test` on Linux with Node 22, run a dozen times on the branch with `main` merged and on `main`. `test-results.md` reports a failed run in 4 of 11 on the branch against 1 of 12 on `main`, each a limit of `expectSteadySearch`. It says the branch adds "about 60 searches". The diff adds 85: 17 pieces in three arrangements in `hide-text.test.ts` and in two in `hide-json.test.ts`, each searched at three lengths. The plan is to run the job again when only such a limit fails. That makes a failing required check normal, and a real slow search would look the same on its first failure.
- **Suggestion:** Keep the count of new searches low: drop pieces that never reach the new code (F4) and those that repeat the same path, or run the two timing files on their own so that other test files do not take the processor. Correct "about 60" in `test-results.md`. Then record the Linux runs for the final code in `code-review.md`.
- **Status:** resolved (e5e74a5) — 72 new searches in place of 85, and the count is corrected. Linux runs of the final code go in `code-review.md`. No test can show this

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
