---
artifact: code-review.md
reviewer: aidlc-reviewer
---

Whole-change review, first pass. Range: `git diff main...HEAD`, HEAD `bda3d57` (code identical to `62b2f3e`). Read in full: every hunk outside `evaluation/reference-results/`, the requirements, design, tasks, code-complete, test-results, deployment-record and unattended-stops of the instance, the guidance layers, the style guide, and the three decisions this change adds. The stored results were sampled, not read in full: the `--stat` of all 159 files, plus `demo-incident/evidence_search/next-part.json` and `sample-incident/list_findings/last-part.json`.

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
