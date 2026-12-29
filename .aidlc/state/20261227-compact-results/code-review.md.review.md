---
artifact: code-review.md
reviewer: aidlc-reviewer
---

Whole-change review, first pass. Range: `git diff main...HEAD`, HEAD `bda3d57` (code identical to `62b2f3e`). Read in full: every hunk outside `evaluation/reference-results/`, the requirements, design, tasks, code-complete, test-results, deployment-record and unattended-stops of the instance, the guidance layers, the style guide, and the three decisions this change adds. The stored results were sampled, not read in full: the `--stat` of all 159 files, plus `demo-incident/evidence_search/next-part.json` and `sample-incident/list_findings/last-part.json`.

Re-review, last pass. Range: `git diff main...HEAD`, HEAD `19e0fee` (code identical to `833a345`). The whole change was read again from the merge base, tests included, and the fix commit separately with `git diff 833a345~1 833a345`. F1 to F10 are kept as they were; F11 to F14 are new. One new `minor` finding, F12; no new `critical` or `major`. The stored results were sampled again, one file per search tool: `demo-incident/evidence_search/errors-only.json`, `demo-incident/list_findings/last-part.json`, `sample-incident/dns_search/last-part.json`, `sample-incident/network_search/last-part.json` and `demo-incident/data_access_search/last-part.json`. Compliance: still no pack installed, so F10 stands and no compliance file is written.

## F1: Names in `notShown` can take several times 600 characters once secrets are hidden [minor] [resolved]
- **Lens:** security
- **Severity:** minor
- **Section:** tools/src/backends/not-shown.ts:75-88 (`listNames`); tools/src/tools.ts `json()`; docs/ocsf-aws-mapping.md, "What an event leaves out"
- **Issue:** `listNames` measures each name as written (`JSON.stringify(name).length`), but the names leave through `json()`, where `hideInJson` can make them longer. Read from `secretSettings` in `tools/src/secrets/hide.ts`: a field named `passwd=a` (10 characters in JSON) becomes `passwd=[hidden: password or secret]` (37). About 57 such names fit the 600 budget, shortest first, and come out as about 2,100 characters per event, or over 80,000 for a default answer of 40 events. So the limit AC-3 asks for can be passed by anyone who can write field names to a log, and "It takes at most 600 characters" in the mapping document is not true. No test covers it: the only test with a secret in a name uses a token, which gets shorter. This was read from the code, not run. Returned values such as `userAgent` have no length limit either, so this adds no new way to make an answer long; it breaks the one bound the change states.
- **Suggestion:** Measure each name as the answer will write it, for example by running the name through `hideInJson` before counting, or by counting the longer of the name and its marker. Add a test with 60 names of the form `passwd=<x>` that checks the written length of `notShown` in the answer text.
- **Status:** resolved (833a345): the length is counted after secrets are hidden. The test "are counted as the answer writes them" names code-review F1 and failed before the fix.

## F2: Trust boundaries checked — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** tools/src/paging.ts, tools/src/backends/not-shown.ts, tools/src/tools.ts, tools/src/backends/local-bundle.ts, demo/tour.mjs
- **Issue:** Nothing else to report. Boundaries the diff touches, and what was checked:
  - **Client input, `cursor`:** matched by an anchored pattern in linear time and compared with a recomputed digest before any search, so an error carries no events. The error text is fixed and repeats nothing. The schema gives it no maximum length; the pattern refuses long input, and a 100,000-character test exists. `evidence_aggregate` refuses it as an unknown argument.
  - **Unkeyed digest:** a forged cursor only moves the offset inside the same search and evidence. It matches the recorded decision `cursor-without-key`.
  - **Evidence content, field names:** names over 64 characters are counted and never cut, documented names come first, and `__proto__` and `constructor` are handled as data. The walk is iterative, with a fallback when a record is too deep to write again.
  - **Secrets:** the answer still leaves only through `json()`. `secretsNotShown` carries kind names only. A cursor holds digits, `a` to `f` and one dot.
  - **Deserialization:** `written()` builds text from `JSON.stringify` output only. The answer stays valid JSON.
  - **Not touched:** subprocesses, file paths, network and authentication. No new package; `npm audit` at `62b2f3e` exits 0 with 0 vulnerabilities. No secret in the diff.
- **Suggestion:** None.
- **Status:** open

## F3: A record that writes `false` as its account is taken as shown when the scope is unknown [minor] [rejected]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/backends/not-shown.ts:117 (`isShown`)
- **Issue:** `const value = name === "scope" ? returned.scope !== "unknown" && returned.scope.id : returned[name];` gives the boolean `false` when the scope is unknown. The next line refuses only `undefined` and `null`, so `String(false) === written` holds for a record whose `account_id`, `account-id`, `accountId` or `AccountId` is `false` or `"false"`. That field is then not named in `notShown`, although the event shows `scope: "unknown"` and not the value (AC-2). The independent rule in `not-shown.test.ts` reads `event.scope.id`, which would expect the name, but no record of the three bundles has such a value. Read from the code, not run.
- **Suggestion:** Use `returned.scope === "unknown" ? undefined : returned.scope.id`, and add a case to `not-shown.test.ts` with `account_id: "false"` in a DNS record.
- **Status:** rejected: it cannot happen. `text()` in `tools/src/aws/fields.ts` turns `false` into the text "false", so the account becomes the scope ID "false", which the event shows. The scope is `unknown` only when no account field can be read as text. A test with `account_id: false` showed this.

## F4: A value under a repeated field name is neither shown nor named, and its secret is not reported [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/backends/not-shown.ts:94 and :134; tools/src/backends/aws-records.ts:220
- **Issue:** `notShownBy` and `secretsIn` read `record.raw`, which is `JSON.parse(original)`. When a record writes a name twice, `JSON.parse` keeps the last value. For `{"eventTime":"…","requestParameters":{"password":"…"},"requestParameters":null}` the event has no `notShown` entry and no `secretsNotShown`, while `get_original` returns the first value, with the secret hidden and counted. So the original holds a value that the event neither shows nor names (AC-2, AC-5). The project knows about repeated names: see the comment on `itemTexts` in `aws-records.ts`. Before this change `raw` did not show the first value either, so nothing that was reported is lost; what is new is that an event without `notShown` now reads as "nothing more in the original". Read from the code, not run.
- **Suggestion:** When the text of a record has a repeated name, name that field in `notShown` and run `secretsIn` on `record.original`, as the fallback for deep records already does. Add a test with a repeated top-level name and with a repeated nested one. If this is judged out of scope, say so in "What an event leaves out".
- **Status:** resolved (833a345): a field in which a name is written twice is named, and the secrets of the whole record are reported. The test "names a field in which a name is written twice" names code-review F4 and failed before the fix.

## F5: Three tests pass the default 5-second limit on a busy machine, so `npm test` failed on the reviewed code [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/answer-size.test.ts:85; evaluation/__tests__/large-bundle.test.ts, "gives every search the expected count"; evaluation/__tests__/reference-results.test.ts, "show 'evidence_search' 'classes' undefined keeping some records and dropping others"
- **Issue:** `npm test` at `62b2f3e`, macOS, Node 24.15.0, load 27 to 34 on 12 cores: exit 1, 2328 of 2331 passed, 3 failed with "Test timed out in 5000ms". The same three files with `--maxWorkers=3`: exit 1, 138 of 141. With `--maxWorkers=3 --testTimeout=30000`: exit 0, 141 of 141, 8 seconds in total. Linux `node:22-bookworm`, 4 CPUs, `vitest run --maxWorkers=4`: exit 0, 2330 passed, 1 skipped. So nothing is wrong with the answers, but the only macOS run of the final code handed to this review is red. This change added work to two of the three tests: each `answer-size` case starts four more servers for the default answer, and the small generated bundle now runs 29 more calls for the cut results. Neither sets a timeout; `paging.test.ts` in the same change sets 60,000. `test-results.md` and the release plan record the effect and say "No limit was raised".
- **Suggestion:** Give these three tests an explicit timeout, as `paging.test.ts` has, or have `answer-size.test.ts` reuse one server per bundle and policy. Then record one green macOS `npm test` on the final commit.
- **Status:** resolved (833a345): the three tests have 30 seconds. No test can show it, because it depends on the load of the machine; `npm test` on macOS then passed with 2333 of 2333.

## F6: The size test that AC-12 places in `tools/src/__tests__/` is in `evaluation/__tests__/` [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/__tests__/before-compact-results.test.ts:95; requirements.md, AC-12
- **Issue:** AC-12 says "A test in `tools/src/__tests__/` compares the size of the default form with the Stage 0 reference results". The test is in `evaluation/__tests__/before-compact-results.test.ts`, where the design put it. It does what the criterion asks, and `npm test` runs both folders; only the stated place differs.
- **Suggestion:** Correct the path in AC-12 in `requirements.md`, or accept the difference with one line.
- **Status:** accepted-risk: only the folder differs. The test does what AC-12 asks, `npm test` runs it, and it sits beside the stored results that it reads. Entry 14 in `unattended-stops.md` logs it.

## F7: Tracing and tests checked — adversarial [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole diff
- **Issue:** Nothing else to report.
  - **Tracing:** every hunk outside `.aidlc/` traces to a task. `SIGN_IN` exported in `aws/cloudtrail.ts` is T2. `ask.ts` and `originals.ts` are helpers that the tests of T3 and T5 need. `limit: 1000` on the stored query `action-reject` and 100 findings in the small generated bundle follow from the new default (T6, T9). The changed sentence on 10 MB in `docs/ARCHITECTURE.md` is T8, and `code-complete.md` names it.
  - **Frozen answers:** `evaluation/before-compact-results/answers.json` was committed once, in `6e5e300`, before any feature commit, and no later commit touches it. Its test was only extended afterwards.
  - **Tests that would pass with the code removed:** none found. `not-shown.test.ts` works out the expected names from its own table. `paging.test.ts` compares the joined parts with one uncut backend search. `answer-size.test.ts` asserts the count and that a cursor is present.
  - **Criteria:** AC-1 to AC-20 each have a test that names them, apart from the points in F1, F3, F4 and F6. AC-20 rests on three benchmark runs from implementation, recorded in `docs/ARCHITECTURE.md`; no file under `tools/src/` or `evaluation/large-bundle.ts` changed after `67076b2`. The count of 70 searches there agrees with `generateBundle`.
  - **Release plan:** step 1 of `deployment-record.md` says `main` was three commits ahead at `75f52db`. It is now four ahead, at `120addb`; all four change only files under `.aidlc/`. The other claims agree with the code and with the check results.
- **Suggestion:** None.
- **Status:** open

## F8: `docs/ARCHITECTURE.md` still says the benchmark times include hiding secrets [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** docs/ARCHITECTURE.md:306-307, "Every tenth CloudTrail event holds two invented secrets, so the times include hiding them."
- **Issue:** The invented secrets are in `exampleRequest` (`evaluation/large-bundle.ts:72-74`), which a compact event leaves out. Nothing is hidden in those answers any more, and this change replaced the benchmark's check on `hiddenSecrets` with one on `secretsNotShown` (`problemWith`). The sentence only fits answers that still held `raw`. Rule: `.aidlc/guidance/removing-a-feature.md`, step 2, "Look for steps, choices and warnings that make sense only if the feature still exists". The word search in `guides.test.ts` and `compact-results-docs.test.ts` cannot find it, because it does not name `raw`.
- **Suggestion:** Say that the times include finding these secrets in the fields that the events leave out. No test can show a docs-only fix; say so on the status line.
- **Status:** resolved (833a345): the sentence says that the times include finding the secrets. No test can show it, because only a document changed.

## F9: Other project rules checked — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole diff
- **Issue:** Nothing else to report.
  - **Style guide:** 2-space indentation and camelCase hold in the new files.
  - **Lessons digest:** no entries yet.
  - **API conventions:** the layer is about REST endpoints; the new fields follow the camelCase of the existing tool answers.
  - **Removing a feature:** AC-14 to AC-17 list the files that describe `raw`, and the generated prompt was built again from its sources. Apart from F8, no file under `README.md`, `docs/`, `workflow/`, `adapters/` or `demo/` still describes `raw` as returned. The only other mentions are "one raw JSON record per line" in `README.md`, `raw_data` in the mapping document, and `docs/product/prd.md`, which states the requirement. No file states a default of 100.
  - **Decisions:** `cursor-without-key`, `cursor-is-position-and-digest` and `left-out-fields-named-by-top-level` agree with `paging.ts` and `not-shown.ts`. The first two record the same decision twice.
  - **Constitution:** there is none.
- **Suggestion:** None.
- **Status:** open

## F10: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** none
- **Issue:** No pack installed. The brief reports that `aidlc compliance list` shows no installed pack, so no control applies and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open

## F11: Re-review: the new code of 833a345 read against hostile input — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** tools/src/backends/not-shown.ts:74-78 (`lengthInAnswer`), :95-125 (`repeatedIn`), :127-138 (`secretsIn`), :172-175
- **Issue:** Nothing to report. What was checked, all read from the code, not run:
  - **`repeatedIn` only ever gets valid JSON.** Its inner loop, `for (i++; json[i] !== '"'; i++)`, would not end on an unclosed string. It is safe because `record.original` is the exact text that `StoredRecord.open()` has just passed to `JSON.parse` (`aws-records.ts:219-220`), for lines and for the items of `findings.json` alike, and every source here is JSON. The comment says "The text must be valid JSON". A later source whose original is not JSON would have to keep away from this function.
  - **No wrong state on valid JSON.** `nameIsNext` stays true after an empty object closes, but valid JSON puts a comma before the next string, and the comma sets it again from the innermost open container. So `open.at(-1)!` is always a set when a name is read. Strings are skipped whole, with their escapes, so brackets, commas and names inside a value are not read; the third assertion of the F4 test covers that.
  - **Names are compared decoded.** Each name goes through `JSON.parse`, so `"b"` and `"\u0062"` are one name, and `__proto__` and `constructor` are only members of a `Set`.
  - **Time and memory are linear** in the length of the record: one pass, one slice per name, one `Set` per open object. A very deep record costs one small object per level, as `walk` in `hide.ts` already does. Only the records of the returned part are read; `npm run benchmark` on `833a345` exits 0 with the slowest search at 0.30 seconds.
  - **`lengthInAnswer` counts what the answer writes.** A name hidden alone gets the same result as in the answer: `walk` searches each string by itself, the levels are the same, and the field name `notShown` that the answer adds triggers neither `hideByName` nor the `authorization` rule in `kinds.ts`. The loop stops at 600 characters, so at most about 300 names are measured per event.
  - **A repeated name can only add to what is reported.** The field is named even when nothing is lost, and `secretsNotShown` is then taken from the whole record, so it can name a kind that the event shows. Only kind names leave. The mapping document says both.
  - No secret in the diff of `833a345`. `npm audit`: exit 0, 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F12: A number that parsing changes is shown changed, and its field is not named [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/backends/not-shown.ts:154-158 (`isShown`) and :167; tools/src/backends/aws-records.ts:220; docs/ocsf-aws-mapping.md, "What an event leaves out"
- **Issue:** This is the same kind of gap as F4, for numbers. `holdsMore` compares `String(value)` of the parsed record with the returned value, and both come from `JSON.parse(original)`. A number that JSON cannot hold exactly is already changed there. Example: a finding with `"Id": 12345678901234567890` returns `id: "12345678901234567000"`, and a flow record with `"bytes": 9007199254740993` returns `9007199254740992`. The comparison holds, so the event has no `notShown` entry, while `get_original` returns the digits as written. So the original holds a value that the event neither shows nor names (AC-2). The project knows that parsing does this: the comment on `itemTexts` says "Writing a parsed item again would change large numbers". Before this change `raw` showed the same rounded number, so nothing that was reported is lost. No test covers it, and no record of the three bundles has such a number. Read from the code, not run.
- **Suggestion:** Either name the top-level field when a number in the text is not written as `JSON.parse` writes it back, in the same pass as `repeatedIn`, with a test that cites this finding; or accept it and say in "What an event leaves out" that numbers are compared as parsed, so a number of more than about 15 digits can differ from the original.
- **Status:** accepted-risk: such a number was rounded in every answer before this change too, `raw` included, and `get_original` returns its digits as written. No record of the three bundles has one, and AWS writes its IDs as text.

## F13: Re-review: resolved findings, F3, F6, tracing and tests — adversarial [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole diff; commit 833a345
- **Issue:** Nothing else to report beyond F12.
  - **F1, resolved, confirmed.** `listNames` adds `lengthInAnswer(name)` in 833a345. The test "are counted as the answer writes them" plants 60 names of the form `passwd=<n>`, reads the event through the server, and measures the hidden names. It cites code-review F1; the brief reports that it gave 2035 characters against 600 on the code before the fix. The mapping document now says "with the markers for secrets counted".
  - **F4, resolved, confirmed.** `repeatedIn` names the top-level field, and `secretsIn` reads the whole original when any name is repeated. The test cites code-review F4 and covers a repeated top-level name, a repeated nested name written with an escape, and three cases that must not count. The brief reports that it gave no `notShown` before the fix. The mapping document has the new rule.
  - **F5, resolved, confirmed.** The three tests have `30_000`, each with a comment citing the finding, and the status line says why no test can show it. `npm test` on `833a345`, macOS, load about 17: exit 0, 2333 of 2333. Linux, `vitest run --maxWorkers=4` on a clean archive of `833a345`: exit 0, 2332 passed, 1 skipped.
  - **F3, rejected, holds.** Read again: the scope is `unknown` only when `text()` or `logText()` gives nothing for every account field (`dns.ts:99`, `flow-logs.ts:100`, `guardduty.ts:27`), or when the ID is only white space (`isStated` in `normalizer.ts`). In neither case can the text at that place be `false`. `false` and `"false"` become the scope ID `false`, which the event shows; the brief's test result agrees.
  - **F6, accepted-risk, holds.** It is `minor`, the reason is given, and entry 14 of `unattended-stops.md` records it as a deviation. `before-compact-results.test.ts` makes the comparison that AC-12 asks for, and `npm test` runs it.
  - **Tracing.** Every hunk of 833a345 traces to F1, F4, F5 or F8. `19e0fee` changes four files, all in the state directory of this instance. Nothing else outside `.aidlc/` changed since the first pass, so the tracing in F7 stands.
  - **Tests that would pass with the code removed:** none found among the new ones. The last assertion of the F4 test would, but the two before it would not.
  - **Build:** `npm run build` on `833a345`: exit 0.
  - **Release plan.** The claims of `deployment-record.md` agree with the brief and the code: 30 seconds for three tests, one benchmark run on the final code with 5.8 and 0.30 seconds, `main` ahead only under `.aidlc/` with no conflict, and the two documents changed in review. `test-results.md` still gives 2,331 tests; that was the count in its phase, and it points to F5.
  - **Not a finding:** the comment in `answer-size.test.ts` cites "code-review F5" without the instance, in a file that also cites findings of other instances. The other two comments name the instance.
- **Suggestion:** None.
- **Status:** open

## F14: Re-review: project rules — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** commit 833a345; docs/ARCHITECTURE.md; docs/ocsf-aws-mapping.md
- **Issue:** Nothing to report.
  - **F8, resolved, confirmed.** The sentence now reads "two invented secrets in a field that the events leave out, so the times include finding them", which agrees with `problemWith` in `evaluation/large-bundle.ts`. The status line says why no test can show it.
  - **Corrected claims and their copies.** `design.md` says the list takes at most 600 characters "as written", which is still true. No other record of the instance repeats the sentence on the benchmark.
  - **Style guide:** the new code in `not-shown.ts` keeps 2-space indentation and camelCase.
  - **Removing a feature:** the diff from the merge base was read again in full for `README.md`, `docs/`, `workflow/`, `adapters/` and `demo/`. No file describes `raw` as returned, and none states a default of 100.
  - **Decisions:** `left-out-fields-named-by-top-level` still holds with the fix: a repeated name is reported under its top-level field.
  - **Secure defaults:** no new input, package or error text in 833a345.
  - No lint command and no `verify.command` exist, so no result for either was given.
- **Suggestion:** None.
- **Status:** open
