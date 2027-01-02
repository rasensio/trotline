---
artifact: code-review.md
reviewer: aidlc-reviewer
---

Range reviewed: `git diff main...HEAD`, merge base `5580d798` to head `ed89fa62`, tests included. Model: claude-fable-5-2. First pass.

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** tools/src/shorten.ts:1
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`. No vulnerability and no secret in the diff. The diff touches two trust boundaries.
  1. Untrusted log values on their way to the agent: `shortenEvent`, and `json` in `tools/src/tools.ts:173`.
  2. Known secrets on their way to the model provider: `secretsInJson` in `tools/src/secrets/hide.ts:528`, and the counts in `hiddenSecrets`.

  What I checked at each:
  - The names in `shortened` are keys of the event. The shapes in `tools/src/backends/` write every key from their own tables, and none spreads a raw record.
  - `logValues` is still written after the data and beside it.
  - Secrets are found in the whole value before the cut. A marker that does not fit is left out whole, and its kind goes to `secretsNotShown`.
  - The shown part is searched again in the same form that the answer writes, so the last `hideInJson` finds nothing new there and the counts stay right.
  - A left-out scope ID names its kinds in `secretsNotShown` and adds nothing to `hiddenSecrets`.
  - No path, subprocess, query, sign-in, permission or deserialization of a new kind is added. `JSON.parse` in `shortenValue` reads only text that `JSON.stringify` wrote, plus markers.
  - `npm audit` on ed89fa62 reports 0 vulnerabilities, and the change adds no package.
- **Suggestion:** None.
- **Status:** open

## F2: A value of at most 170 characters can be written in more than 1,024 [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/shorten.ts:15
- **Issue:** Unconfirmed: read from the code, not run. A new case in `shorten.test.ts` and `npm test` settle it. `shortenValue` returns at line 75 for every value of at most 170 characters, because "no value of this length can be too long in the answer". That holds for escapes, but not for markers. In `passwd=['a','a',…]` with 40 entries (169 characters), each one-character string is a place of its own (`secretSettings`, `stringsOfList` in `hide.ts`). Each becomes `[hidden: password or secret]`, 28 characters, so the answer writes about 1,250 characters for this value and does not shorten it. The overshoot is small and bounded, and no criterion fails: AC-1 and AC-2 stay far below 50,000. But three statements are then not exact:
  - `design.md:59`: "the shortest secrets grow by less than that".
  - The comment at `shorten.ts:14`.
  - `docs/ocsf-aws-mapping.md:905`: a value is whole up to 1,024 characters, with "a secret takes the length of its marker".

  The check in `long-values.test.ts` that no text is above the limit uses no secrets, so it cannot see this.
- **Suggestion:** Lower `ALWAYS_WHOLE` to a length that is safe with markers, about 130 for this form: four characters become 31. Or skip the early return when the value holds `=`, `:` or `--`. Add a test with the value above. If the overshoot is accepted instead, correct the three statements.
- **Status:** resolved (b0d57832)

## F3: `recipientAccountId` shows the beginning of an ID that `scope.id` leaves out [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/shorten.ts:113
- **Issue:** AC-5 leaves a long scope ID out whole, because "a part of an ID could look like another ID". In a CloudTrail or OCSF call event, the same text is also the top-level field `recipientAccountId`, and the loop at lines 103 to 111 shortens it like any text. So the same event shows `[shortened] 111122223333…` beside `scope.id` as `[not listed: an ID of <n> characters]`. A log can pad a real-looking ID with blanks, so that the shown part looks like a short ID. `scopeStatus` still comes from the whole ID, and before this change both fields showed the whole value, so nothing got worse. `code-complete.md` notes it. No document and no tool description says it.
- **Suggestion:** Either leave the field out whole when its value equals a left-out `scope.id`, or say in `docs/ocsf-aws-mapping.md`, "What an event leaves out", that `recipientAccountId` shows a part and is no scope. If it stays, mark it `accepted-risk` with that reason.
- **Status:** resolved (b0d57832) — `docs/ocsf-aws-mapping.md` now says that the shown part is not an account ID; the behaviour stays, because AC-5 is about the scope

## F4: No test limits the time of shortening for hostile values [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/shorten.ts:62
- **Issue:** `withoutNewSecrets` searches the shown part again after every cut. Each round removes at least one piece, so one value can take up to about 1,000 searches of about 1,000 characters. An answer can hold 1,000 events with a dozen texts each. I found no value that needs more than two rounds, so this is not a shown fault. The non-functional requirement "a search stays within the times in `docs/ARCHITECTURE.md`" has no test for this step. `test-results.md` says so, and `code-complete.md` reports one timed run by hand. The project guards the same risk in `hide.ts` with `expectSteadySearch` (`tools/src/__tests__/search-growth.ts`).
- **Suggestion:** Add a test that shortens hostile values through `shortenEvent` under `expectSteadySearch`, or under a fixed count of rounds. Or give the loop a small limit of rounds, after which the value shows only the mark.
- **Status:** resolved (b0d57832) — tests only; they pass on the code before the fix too, because no fault was found

## F5: Every hunk traces to a task [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** .aidlc/state/20270101-very-long-values/tasks.md:5
- **Issue:** No untraced hunk.

  | Hunk | Task |
  |---|---|
  | `hide.ts`, `hide-json.test.ts` | T1 |
  | `shorten.ts`, `shortenList`, `sumOf`, `json` and `leftOutId` in `tools.ts`, `shorten.test.ts`, six table rows in `docs/ocsf-aws-mapping.md`, the fixture in `ocsf-mapping.test.ts` that those rows need | T2 |
  | `long-values.test.ts` | T3 |
  | `shorten-secrets.test.ts` | T4 |
  | `shorten-filters.test.ts` | T5 |
  | `SHORTENED`, `NOT_SHOWN`, first half of `compact-results-docs.test.ts` | T6 |
  | `README.md`, `docs/ARCHITECTURE.md`, the rule and the row in `docs/ocsf-aws-mapping.md`, second half of `compact-results-docs.test.ts` | T7 |

  The four files under `.aidlc/knowledge/` are lifecycle records of the design and implementation phases. They match the code.

  Criteria: I found none of AC-1 to AC-14 unmet in the code, and each has a test that names it. The tests for AC-4 to AC-9 fail without the new code. The tests for AC-12, and for order and groups in AC-13, pass without it; they guard behaviour that must not change. `reference-results.test.ts` is the real check for AC-12.

  Check results on ed89fa62: `npm run build` exit 0, `npm test` exit 0 with 5,695 tests. Linux with Node 22 was not run.
- **Suggestion:** None.
- **Status:** open

## F6: The adapter's README still gives the statement that `docs/ARCHITECTURE.md` corrected [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** adapters/claude-code/README.md:102
- **Issue:** Rule: `.aidlc/guidance/changing-or-removing-a-feature.md`, step 1: "When a statement about a feature is corrected, … look for every other file that repeats it." The change corrected "Events of another bundle can be longer. Then the agent asks again with a lower `limit`" in `docs/ARCHITECTURE.md`. "Large results" in `/Users/rodrigo/projects/trotline-20270101-very-long-values/adapters/claude-code/README.md` says the same in other words: "Longer events may not. The prompt tells the agent to ask again with a lower `limit`". It does not say that one value can no longer make an answer too long, or that `get_original` has no such limit, where a lower `limit` does not help. The requirements list no files for this statement; AC-10 names two documents, and the design adds `README.md`.
- **Suggestion:** Bring the note in line with "Compact results": many events that are each a little long may not fit, one long value is shortened, and the answer of `get_original` for a very long record can still be too long. No test can show a docs-only fix beyond a word search; say so on the status line.
- **Status:** resolved (b0d57832) — a docs-only fix, guarded by a word check in `compact-results-docs.test.ts`

## F7: The agent's prompt describes `secretsNotShown` only for fields that are not shown [minor] [accepted-risk]
- **Lens:** project rules
- **Severity:** minor
- **Section:** workflow/system-prompt.md, "Tools", the point about `secretsNotShown` (SG-018 in docs/workflow-safeguards.md:207)
- **Issue:** Rule: `.aidlc/guidance/changing-or-removing-a-feature.md`, step 1: "When only some features change, check the text they share with others: it may no longer be true for all of them." The prompt says: "`secretsNotShown` names the known kinds of secret in these fields", which means the fields in `notShown`. The field now also names kinds in the left-out part of a shortened value and in a left-out scope ID. An event can then have `secretsNotShown` without `notShown`. The prompt also does not say that only `shortened` proves a shortened value, as it says for `notProvided`, `notReadable` and `hiddenSecrets`. `requirements.md` puts a change of the prompt out of scope on purpose, because the tool descriptions carry it (AC-7), and they do. So this is a gap in the prompt, not a wrong answer of a tool.
- **Suggestion:** Either mark it `accepted-risk` with the reason from `requirements.md`, "Out of scope". Or add half a sentence to that point in `workflow/system-prompt.md`, then update SG-018 in `docs/workflow-safeguards.md` and run `adapters/claude-code/compose-prompt.sh`.
- **Status:** accepted-risk — `requirements.md`, "Out of scope", leaves the prompt as it is, and the tool descriptions say what `secretsNotShown` and `shortened` mean (AC-7)

## F8: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** .aidlc/state/20270101-very-long-values/
- **Issue:** No pack installed. `aidlc compliance list` shows none, so no control was applied and there is no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open
