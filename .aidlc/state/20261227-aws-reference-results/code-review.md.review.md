---
reviewer: aidlc-reviewer
instance: 20261227-aws-reference-results
pass: re-review
base: main
head: ed77a1aca1c09df59422c2373c77301b686681a2
range: main...HEAD
first_pass_head: 97dd01622f7cbd2a64a1431f2fbed65093fba889
second_pass_head: de0519ba9e86ebb31b93f66c022a88c8e9ab03cd
---

# Code review findings: record reference results for the AWS evidence

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change (`git diff main...HEAD`)
- **Issue:** Nothing to report. Trust boundaries the diff touches:
  - **File paths:** `evaluation/reference-results.ts` and `evaluation/update-reference-results.ts` build paths only from the hard-coded query list (names limited to `[a-z0-9-]` by a test) and a results folder passed by code. The update command deletes only `.json` files under `<results>/<bundle>/`. No path comes from user input.
  - **Subprocess, query construction, authentication, network:** none added. The client and server are linked in memory, and a test confirms `reference-results.ts` imports neither the AWS backend nor `config.js`.
  - **Deserialization:** `JSON.parse` on the project's own tool output and committed files only.
  - **Secrets and machine data in the 179 generated files:** not read line by line. I listed all 179 (89 sample, 90 demo, matching the query list), read 12 in full or in part, and ran `git diff -G` over the folder. `/Users/`, `/home/`, the user name, `PRIVATE KEY`, `sessionToken` and `isError` have no match. Every `AKIA` and `ASIA` match is an `AKIAEXAMPLE…` or `ASIAEXAMPLE…` placeholder (no match for `AKIA[^E]` or `ASIA[^E]`). `secret` and `password` match only service names, event names, catalog text and a state attribute name. Every sampled file names its backend as the relative `local-bundle:evidence/<bundle>`.
  - **Provenance of the generated files:** `npm test` on a10b653 exited 0, and it includes the byte-for-byte comparison. So the stored files hold exactly what the unchanged tools produce from evidence and catalog already on `main`.
  - **Dependencies:** `package-lock.json` is unchanged from `main`. The two `npm audit` advisories (`vite` critical, `hono` low) are therefore not introduced here. The inbox item `.aidlc/roadmap/inbox/20261227-dependency-advisories.md` that the records cite exists on `main`.
- **Suggestion:** None.
- **Status:** open

## F2: Parts of the `list_findings` `contains` filter are not recorded [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/reference-queries.ts:78 (sample `contains: "Exfiltration"`) and the demo value `contains: "bitcoin"`
- **Issue:** `list_findings` matches `contains` against type, title and description (`tools/src/tools.ts:161`). Both stored queries match through the type alone:
  - The sample answer (`sample-incident/list_findings/contains.json`, count 1) is a finding whose type is `Exfiltration:S3/AnomalousBehavior`.
  - The demo answer (count 1) has type `CryptoCurrency:EC2/BitcoinTool.B!DNS`, and neither its title nor its description contains "bitcoin".

  If a later change dropped title or description from that match, no stored result would differ and `npm test` would still pass. This is the risk the roadmap item names as its main one ("missing a filter"). AC-3 and AC-4 are met as written, because the parameter is used and narrows.

  A related gap, from the query values only and not confirmed against every record: no query passes a value in a different letter case for `principal`, for `contains` on `evidence_search`, `dns_search` and `s3_access_search`, or for `type` and `resourceType`. Case-insensitive matching is exercised only by `bitcoin` against `BitcoinTool`.
- **Suggestion:** Add two demo `list_findings` queries: `contains: "queried"` matches a title only, and `contains: "pool.coinmine"` matches a description only. Add one query per case-insensitive filter with the case changed, for example `principal: "APP-BACKEND"`. Then regenerate.
- **Re-review:** Confirmed against 1823c51.
  - The commit adds the demo queries `contains-title` (`queried`) and `contains-description` (`pool.coinmine`). I read both stored answers: the one finding returned has "queried" only in its title and "pool.coinmine" only in its description.
  - It adds an `-other-case` query for `principal` and `contains` on both CloudTrail tools, for `type`, `resourceType` and `contains` on `list_findings`, and for `contains` on `dns_search` and `s3_access_search`: 20 new stored answers in all.
  - Two tests cite `code-review F2` ("contains matching on $field alone", "ignoring upper and lower case"). Both fail on the code before the fix: no query matched a title or description alone, and no pair of queries differed only by case.
  - `npm test` on de0519b exited 0 with 158 tests.
  - One leftover from the fix is F9: two of the sample `-other-case` queries do not change case.
- **Status:** resolved (1823c51)

## F3: The update command cannot remove every file the test reports as unexpected [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/update-reference-results.ts:27-33; evaluation/reference-results.ts (`compare`, the `readdirSync` loop)
- **Issue:** `compare` reports any `.json` file under the results folder that no query matches. `updateReferenceResults` removes leftovers only inside the folders of bundles still in the query list. Two cases stay "unexpected" after `npm run reference:update`, and the README offers no other remedy:
  - a `.json` file directly under `evaluation/reference-results/`;
  - every file of a bundle that was removed from the query list.

  The design states this limit ("in the two bundle folders"), so the code follows it. No test covers either case.
- **Suggestion:** Have the update command walk the whole results folder as `compare` does, or add one sentence to `evaluation/README.md` saying such files are deleted by hand.
- **Re-review:** Confirmed against ea8c6ba.
  - `updateReferenceResults` now removes exactly the files `compare` reports as `unexpected`, so the two cannot disagree about which files are leftovers.
  - The test "removes every file the comparison calls unexpected" cites `code-review F3` and plants both cases named above: a file at the top of the results folder and a file in a removed bundle's folder. On the code before the fix both stay, so the test fails there.
  - `design.md` (Components, 3) and entry 10 of `unattended-stops.md` record the change from the design.
  - `npm test` on de0519b exited 0; `npm run reference:update` on the same commit left the tree clean.
- **Status:** resolved (ea8c6ba)

## F4: `test-results.md` says every test names its criteria, and four do not [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261227-aws-reference-results/test-results.md, "Test plan"; evaluation/__tests__/reference-results.test.ts
- **Issue:** The record says "Each now names the criteria it checks." Four tests carry no criterion comment:
  - "have their own file each"
  - "reports a result that only lost its end"
  - "reports an error answer without stopping"
  - "are refused when the evidence folder is not there"

  They trace to behaviour in `design.md` ("Unusual answers", "Working folder") and to T3, so they are not untraced hunks. Only the sentence is wrong.

  The other claims I checked against the code and the diff hold:
  - 134 tests: 63 existing plus 71 in the new file, counted from the `it.each` tables.
  - 179 result files.
  - `git diff main...HEAD -- tools catalog evidence package-lock.json` is empty.
  - `.github/workflows/ci.yml` runs "Build and test" on Node 22 for pull requests and pushes to `main`.
  - The sample has 114 CloudTrail events and the demo 545, from the stored aggregates.
  - The live backend has no flow-log search, so `network_search` answers `available: false`.
  - `docs/ARCHITECTURE.md` says eight tools at lines 36 and 75.
- **Suggestion:** Change the sentence to "Each test of a criterion names it", or add the criterion comments (AC-8 for the truncated result, AC-7 for the error answer, AC-10 for the missing folder).
- **Re-review:** Confirmed against 7f1db27.
  - The commit adds a criterion comment to each of the four tests (AC-1, AC-7, AC-7, AC-10). I went through the test file at de0519b: all 22 `it` and `it.each` blocks now carry one, so the sentence in `test-results.md` is true.
  - No new test, and the reason is given on the status line: only comments and records changed. That is right; a comment cannot be shown by a test.
  - The same commit updates the counts in the other records. I checked them against the code: 199 queries (98 sample, 101 demo, counted from `reference-queries.ts` and matching the file list), 24 added tests (14 + 9 + 1, giving 158), and 25 tests not yet run on Linux (158 minus 133).
- **Status:** resolved (7f1db27) — no new test: only comments and records changed

## F5: No findings — adversarial, hunk tracing and test strength [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change
- **Issue:** Beyond F2 to F4, nothing to report.
  - **Check results cited:** `npm run build` exit 0 and `npm test` exit 0 (9 files, 134 tests), both on a10b653. Only instance state files changed after that commit.
  - **Hunk tracing:**

    | Hunk | Task |
    |---|---|
    | `reference-queries.ts`, `reference-results.ts`, `update-reference-results.ts`, the `package.json` script | T1 |
    | `evaluation/reference-results/` and the coverage tests | T2 |
    | the comparison, environment and update tests | T3 |
    | `evaluation/README.md` | T4 |
    | both `docs/ARCHITECTURE.md` hunks | T5 |
    | files under `.aidlc/state/` and `.aidlc/knowledge/` | lifecycle records; no behaviour |

    No hunk is untraced. `tools/`, `catalog/`, `evidence/`, the lock file, the workflow and the build configuration are untouched (AC-15).
  - **Tests that would pass with the code removed:** none found.
    - The comparison test fails on any changed answer.
    - The copy-based tests fail if `compare` or `describeDifferences` stop reporting.
    - The update tests fail if writing, leftover removal or the error stop is removed.
    - The coverage tests read the server's published schemas, so a new tool or parameter fails them.
    - The machine-path test checks only the paths of the machine running it. The byte comparison already catches a foreign absolute path, so this is not a gap.
  - **Query coverage:** the query list matches the design tables. The one deviation (demo S3 `errorsOnly` bucket) is recorded as entry 5 in `unattended-stops.md`. Both arms of the flow-log `sourceIP` filter are recorded: the sample value appears only as a destination and the demo value only as a source.
  - **Edge cases:** the first-difference loop in `compare` always ends, because two different texts differ at some line. Answers that are errors or an unexpected shape are compared as whole results and stop the update before any write.
- **Suggestion:** None.
- **Status:** open

## F6: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change
- **Issue:** Nothing to report. Checked against:
  - **`.aidlc/guidance/secure-defaults.md`:** no secret committed, lock file pinned and unchanged, no path from user input, no new error surface for users.
  - **`.aidlc/guidance/accessibility.md` and `api-conventions.md`:** not applicable; there is no user interface or REST API.
  - **`.aidlc/guidance/lessons-digest.md`:** it has no entries.
  - **`.aidlc/context/style-guide.md`:** 2-space indentation, camelCase names and ungrouped imports hold in the three new source files and the test file.
  - **Constitution and decision register:** neither `.aidlc/context/constitution.md` nor `.aidlc/decisions/decision-register.md` exists. The design's statement that no decision is project-wide holds under `.aidlc/resources/rules/decision-register.md`: no new dependency or service, nothing hard to undo. Its four decisions are recorded as knowledge entries, as that rule asks.
- **Suggestion:** None.
- **Status:** open

## F7: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief reports that `aidlc compliance list` shows none, so there is no compliance check result and no control to apply.
- **Suggestion:** None.
- **Status:** open

## F8: No findings — security, re-review [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change (`git diff main...HEAD` at de0519b)
- **Issue:** Nothing to report. I read the whole change again from the merge base, not only the fixes.
  - **File paths and deletion:** the one change at a trust boundary since the first pass is in `evaluation/update-reference-results.ts`. It now deletes every `.json` file under the results folder that no query matches, where before it looked only in the two bundle folders. The paths still come from `readdirSync` of that folder and from the hard-coded query list, never from user input, so nothing outside the results folder can be removed.
  - **Subprocess, query construction, authentication, network, deserialization:** unchanged from F1. `reference-results.ts` still imports only functions that read, and a test holds it to that.
  - **The 199 generated files:** not read line by line. How I checked them:
    - Listed all 199 with `git diff --name-status`: 98 sample and 101 demo, the numbers the query list gives when counted by hand, with the 20 new names all present.
    - Read 8 in full or in part, 6 of them from the 20 added by the fix.
    - Ran `git diff -G` over the folder, one pattern at a time. No match for `/Users/`, `/home/`, `/private/`, the user's first name or surname (ignoring case), `PRIVATE KEY`, `sessionToken`, `secretaccesskey` (ignoring case), `isError`, `AKIA[^E]`, `ASIA[^E]`, or a backend name that does not start with `local-bundle:e`.
    - `password` matches 13 files. In the two I read it is a request parameter name (`passwordResetRequired`) and a state attribute name (`password_last_used_before_export_window`), not a value.
    - Every file I read names its backend as the relative `local-bundle:evidence/<bundle>`.
  - **Provenance:** `npm test` on de0519b exited 0 (158 tests) and includes the byte-for-byte comparison, and `npm run reference:update` on the same commit left `git status` clean. So the stored files hold exactly what the unchanged tools answer from evidence already on `main`.
  - **Dependencies:** `git diff --stat main...HEAD -- tools catalog evidence package-lock.json .github vitest.config.ts tsconfig.json` is empty. The two `npm audit` advisories (`vite` critical, `hono` low) are on `main` and not introduced here.
- **Suggestion:** None.
- **Status:** open

## F9: Two sample `-other-case` queries do not change the letter case [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/reference-queries.ts, `inOtherCase` and its use for `v.cloudTrail.filters` (`contains`); evaluation/reference-results/sample-incident/evidence_search/contains-other-case.json and evaluation/reference-results/sample-incident/evidence_aggregate/contains-other-case.json; .aidlc/state/20261227-aws-reference-results/design.md:170
- **Issue:** The sample's CloudTrail `contains` value is `10.0.2.20`, which has no letters. `inOtherCase` turns it into the same string, so two of the 20 queries added for F2 are exact repeats:
  - `sample-incident/evidence_search/contains-other-case` has the same arguments as `sample-incident/evidence_search/contains`;
  - `sample-incident/evidence_aggregate/contains-other-case` has the same arguments as `sample-incident/evidence_aggregate/contains`.

  Their stored files are byte-for-byte copies of the `contains` files (`git diff --no-index` shows no difference), about 620 lines that record nothing new. The file names say they record matching in another letter case, and they do not.

  No test notices. "show evidence_search contains ignoring upper and lower case" and its `evidence_aggregate` twin look for pairs on any bundle and find them on the demo (`release-pipeline` and `RELEASE-PIPELINE`), so the sample pair is silently skipped.

  `design.md:170` says "On both bundles, `<filter>-other-case` repeats a text filter in the other letter case". That is wrong for these two.

  The effect on coverage is small: the sample's `contains: AccessKey` query already depends on letter case being ignored (it matches `CreateAccessKey`), and the demo records the other-case pair. F2 stays resolved. All other `-other-case` values on both bundles contain letters and do change.
- **Suggestion:** Either give the sample a value with letters for this query (for example reuse `app-backend` from `contains-principal`) and regenerate, or leave out an `-other-case` query when the value does not change, and correct `design.md:170`. Make the test ask for a pair on each bundle if both bundles are meant to record it. If it is left as it is, mark this `accepted-risk` and correct the sentence in `design.md`.
- **Re-review:** Confirmed against 2f52fad.
  - The sample's CloudTrail `contains` value is now `app-backend`, so its `-other-case` queries send `APP-BACKEND`. The IP address `10.0.2.20` stays recorded as the extra query `contains-source-ip`, which replaces `contains-principal`. Both fields are still matched alone on the sample.
  - Only one stored file changed, by rename: `contains-principal.json` became `contains-source-ip.json` with the same content. That is correct, not an omission. I read `sample-incident/evidence_search/contains.json` in full: its seven events are exactly those whose principal contains `app-backend`, and all seven come from `10.0.2.20`. So both values give the same answer. `npm test` exit 0 on ed77a1a includes the byte comparison and confirms it.
  - The test "ignoring upper and lower case" now cites `code-review F9` and asks for a case-differing pair on each bundle. The brief reports that with this test and the old query list it failed for `evidence_search` `contains` and `evidence_aggregate` `contains`, so it fails on the code before the fix.
  - `design.md:133`, `:135` and `:170` now match the query list. No other record repeats the old claim: `git diff -G "contains-principal"` over the hand-written files matches only this findings file.
  - The count stays at 199 stored answers and 158 tests, so no other record needed a new number.
- **Status:** resolved (2f52fad)

## F10: No further findings — adversarial, hunk tracing and test strength, re-review [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change
- **Issue:** Beyond F9, nothing new.
  - **Check results cited:** `npm run build` exit 0 and `npm test` exit 0 (9 files, 158 tests), both on de0519b with a clean tree. `npm run reference:update` on the same commit wrote 199 results and left `git status` clean (AC-11).
  - **Hunk tracing of the four commits since the first pass:**

    | Hunk | Traces to |
    |---|---|
    | `reference-queries.ts`: `inOtherCase`, `findings.extra`, the `-other-case` and two `list_findings` queries | F2 fix, under T2 |
    | the 20 new files in `evaluation/reference-results/` | F2 fix, under T2 |
    | test file: `CONTAINS_FIELDS`, `ANY_CASE` and their two tests | F2 fix, under T2 |
    | `update-reference-results.ts`: leftover removal through `compare` | F3 fix, under T1 |
    | test file: "removes every file the comparison calls unexpected", the `mkdirSync` import | F3 fix, under T3 |
    | test file: four criterion comments | F4 fix |
    | `.aidlc/state/` records and `.aidlc/knowledge/decisions/reference-results-verbatim.yaml` | lifecycle records; no behaviour |

    No hunk is untraced. The earlier table in F5 still holds for the rest. `tools/`, `catalog/`, `evidence/`, the lock file, the workflow and the build configuration are untouched (AC-15).
  - **Tests that would pass with the code removed:** none found. The two F2 tests read only the query list and the stored files, like the other coverage tests; the byte comparison ties those files to the code. The F3 test fails if leftover removal is taken out.
  - **Criteria:** I checked AC-1 to AC-15 again against the code. All are met. The field lists in `CONTAINS_FIELDS` and the filters in `ANY_CASE` match what `tools/src/tools.ts` and `tools/src/backends/local-bundle.ts` do today.
  - **Claims in the records, checked against the code:**
    - 199 stored answers, 98 sample and 101 demo: correct.
    - 20 queries and 24 tests added by the review: correct.
    - 158 tests, of which 133 ran on Linux: consistent with the check results and `code-complete.md`.
    - `docs/ARCHITECTURE.md` and `evaluation/README.md` match the code and the design.
    - The `Review: kept 2026-12-28` lines in `unattended-stops.md` are a day after the commit dates in local time (2026-12-27 22:37 -05:00). That is the same moment in UTC, so not an error.
  - **Unconfirmed claims:**
    - Unconfirmed: `test-results.md`, "After the review", says eight deliberate breakages each made the comparison fail. No check result shows it. Repeating one breakage in a scratch copy and running `npm test` settles it. From reading the code it is plausible.
    - Unconfirmed: sizes of 5.7 MB and 5.9 MB in `code-complete.md` and `design.md`. I cannot measure them; `du -sh evaluation/reference-results` settles it.
  - **An edge case, not a finding:** `compare` would report a folder whose own name ends in `.json` as unexpected, and the update command would then stop on it, because it removes files only. Unconfirmed; creating such a folder and running `npm run reference:update` settles it. Nothing creates such a folder.
- **Suggestion:** None.
- **Status:** open

## F11: No findings — project rules, re-review [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change
- **Issue:** Nothing to report. Checked again against:
  - **`.aidlc/guidance/secure-defaults.md`:** no secret committed; the lock file is pinned and unchanged; no path comes from user input; deletion stays inside the results folder; no new error surface for users.
  - **`.aidlc/guidance/accessibility.md` and `api-conventions.md`:** not applicable; there is no user interface or REST API.
  - **`.aidlc/guidance/lessons-digest.md`:** it has no entries.
  - **`.aidlc/context/style-guide.md`:** 2-space indentation, camelCase names and ungrouped imports hold in the code added since the first pass (`inOtherCase`, the two new tests and their tables, the changed update command).
  - **Constitution and decision register:** neither exists, as F6 says. The fixes add no dependency, service or constraint. The one departure from the design, the update command cleaning the whole results folder, is recorded as entry 10 in `unattended-stops.md` and in `design.md`.
  - **The review skill's own rules for fixes:** each resolved finding names its commit; F2 and F3 each have a test citing the finding; F4 gives its one-line reason for having none; the corrected counts were carried into `code-complete.md`, `test-results.md`, `deployment-record.md`, `design.md` and the knowledge entry in the same commit.
- **Suggestion:** None.
- **Status:** open

## F12: No findings — compliance, re-review [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief reports that `aidlc compliance list` shows none, so there is no compliance check result and no control to apply.
- **Suggestion:** None.
- **Status:** open

## F13: No findings — security, third pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change (`git diff main...HEAD` at ed77a1a)
- **Issue:** Nothing to report. I read every hand-written file of the change again from the merge base.
  - **What changed at a trust boundary since the last pass:** nothing. Commit 2f52fad swaps two hard-coded query values, tightens one test assertion and renames one stored file. Commit ed77a1a changes only this findings file.
  - **File paths, deletion, subprocess, query construction, authentication, network, deserialization:** as in F1 and F8. Paths come only from the hard-coded query list and from `readdirSync` of the results folder. The update command deletes only what `compare` reports under that folder. Nothing is spawned and no network call is made. `JSON.parse` reads only the project's own tool output and committed files.
  - **The 199 generated files:** not read line by line. How I checked them:
    - Listed all 199 with `git diff --name-status --no-renames`: 98 sample and 101 demo. I counted the query list by hand, tool by tool, and the names match.
    - Read in full: `sample-incident/evidence_search/contains.json` and `combined.json`, the three sample `evidence_aggregate` files for `contains`, `contains-other-case` and `principal`, `sample-incident/catalog_lookup/event.json`, `demo-incident/evidence_aggregate/contains-other-case.json` and `demo-incident/s3_access_search/errors-only.json`.
    - Read the start of `sample-incident/evidence_search/contains-source-ip.json` and `contains-other-case.json`, and of `demo-incident/list_findings/contains-title.json`.
    - Ran `git diff -G` over the folder, one pattern at a time. No match for `/Users/`, `/home/`, `/private/`, the user's first name or surname (ignoring case), `AKIA[^E]`, `ASIA[^E]`, `PRIVATE KEY`, `secretaccesskey` (ignoring case), `isError`, or a backend name that does not start with `local-bundle:e`.
    - `sessionToken`, this time ignoring case, matches four `catalog_lookup` files. In the one I read it is the public API name `sts:GetSessionToken` in catalog text, not a token.
    - `password`, ignoring case, matches the same 13 files as before. In `sample-incident/evidence_search/combined.json` it is the request parameter name `passwordResetRequired`.
    - Every key id I saw is an `AKIAEXAMPLE…` or `ASIAEXAMPLE…` placeholder, and both account ids are documentation values.
  - **Provenance:** `npm test` on ed77a1a exited 0 (9 files, 158 tests) and includes the byte-for-byte comparison. `npm run reference:update` on the same commit wrote 199 results and left `git status` clean. So the stored files hold exactly what the unchanged tools answer from evidence already on `main`.
  - **Dependencies:** `git diff --stat main...HEAD -- tools catalog evidence package-lock.json .github vitest.config.ts tsconfig.json adapters workflow` is empty. The two `npm audit` advisories (`vite` critical, `hono` low) are on `main` and are not introduced here.
- **Suggestion:** None.
- **Status:** open

## F14: No further findings — adversarial, hunk tracing and test strength, third pass [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change
- **Issue:** Nothing new. F9 is confirmed as resolved; see its block.
  - **Check results cited:** `npm run build` exit 0 and `npm test` exit 0 (9 files, 158 tests), both on ed77a1a with a clean tree. `npm run reference:update` on the same commit left `git status` clean (AC-11).
  - **F2, F3 and F4 still hold at ed77a1a:**
    - F2: the demo queries `contains-title` and `contains-description`, the `-other-case` queries and the two tests citing `code-review F2` are all present. `CONTAINS_FIELDS` and `ANY_CASE` still match `tools/src/tools.ts:155-163` and `matches` in `tools/src/backends/local-bundle.ts:123-130`.
    - F3: `updateReferenceResults` still removes exactly the files `compare` calls unexpected, and the test citing `code-review F3` is unchanged.
    - F4: all 22 `it` and `it.each` blocks carry a criterion comment, including the one the F9 fix edited.
  - **Hunk tracing of the two commits since the last pass:**

    | Hunk | Traces to |
    |---|---|
    | `reference-queries.ts`: sample `contains` value, and `contains-principal` replaced by `contains-source-ip` | F9 fix, under T2 |
    | `sample-incident/evidence_search/contains-principal.json` renamed to `contains-source-ip.json` | F9 fix, under T2 |
    | test file: the comment and the per-bundle assertion in "ignoring upper and lower case" | F9 fix, under T2 |
    | `design.md`: two rows of the values table | F9 fix; record |
    | `code-review.md.review.md` | lifecycle record; no behaviour |

    No hunk is untraced. The tables in F5 and F10 still hold for the rest. `tools/`, `catalog/`, `evidence/`, the lock file, the workflow and the build configuration are untouched (AC-15).
  - **Tests that would pass with the code removed:** none found. The changed test fails if either bundle loses its case-differing pair, which also catches a later value with no letters in it. The byte comparison ties the stored answers to the code.
  - **Coverage after the F9 fix, checked for loss:**
    - The same two values, `app-backend` and `10.0.2.20`, are still sent to `evidence_search` on the sample; only their names and limits changed.
    - `evidence_aggregate` on the sample now records `contains` through the principal only, as it already did on the demo. That loses nothing: `searchEvents` and `aggregateEvents` share the one `matches` function, and `evidence_search` records the IP match.
    - On the sample, five `evidence_search` files now hold the same seven events: `principal`, `principal-other-case`, `contains`, `contains-other-case` and `contains-source-ip`. Each has different arguments, and breaking any one of those matches empties its own file, so none is redundant.
  - **Criteria:** AC-1 to AC-15 checked again against the code. All are met.
  - **Claims in the records, checked against the code and the check results:**
    - 199 stored answers and 158 tests: unchanged by the F9 fix, and correct.
    - The two claims F10 left unconfirmed are now shown by the brief. The eight one-at-a-time breakages each made "finds no difference" fail, and the 199 files total 5,901,901 bytes, which is the 5.9 MB `design.md` and the knowledge entry give.
    - The breakages were run on the content of 1823c51, before the F9 fix. From reading the code, the fix only adds a case pair on the sample, so the result is not weaker at ed77a1a. Unconfirmed at this commit: repeating one breakage in a scratch copy of ed77a1a and running `npm test` settles it.
    - `docs/ARCHITECTURE.md` and `evaluation/README.md` still match the code.
  - **Two notes, not findings:**
    - `design.md`, "Checked while designing", says a throwaway script ran 179 queries "with these values". The table above it now holds the swapped sample values. The script used the same two values under other names, so the statement about what was checked stays true.
    - The edge case in F10, a folder whose name ends in `.json`, is unchanged and still not created by anything.
- **Suggestion:** None.
- **Status:** open

## F15: No findings — project rules, third pass [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change
- **Issue:** Nothing to report. Checked again against:
  - **`.aidlc/guidance/secure-defaults.md`:** no secret committed; the lock file is pinned and unchanged; no path comes from user input; deletion stays inside the results folder; no new error surface for users.
  - **`.aidlc/guidance/accessibility.md` and `api-conventions.md`:** not applicable; there is no user interface or REST API.
  - **`.aidlc/guidance/lessons-digest.md`:** it has no entries.
  - **`.aidlc/context/style-guide.md`:** 2-space indentation, camelCase names and ungrouped imports hold in the lines the F9 fix changed and in the rest of the four source and test files.
  - **Constitution and decision register:** neither exists, as F6 says. The F9 fix adds no dependency, service or constraint.
  - **The review skill's own rules for fixes:**
    - Every resolved finding names its commit.
    - F2, F3 and F9 each have a test citing the finding, and F4 gives its one-line reason for having none.
    - The F9 fix changes an existing test's assertion and adds no new one. The brief shows that the changed test fails on the code before the fix, which is what the rule is for.
    - The claim F9 corrected, `design.md:170`, has no other copy in the instance's records, and the project writes no blog post.
- **Suggestion:** None.
- **Status:** open

## F16: No findings — compliance, third pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief reports that `aidlc compliance list` shows none, so there is no compliance check result and no control to apply.
- **Suggestion:** None.
- **Status:** open
