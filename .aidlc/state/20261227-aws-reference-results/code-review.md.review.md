---
reviewer: aidlc-reviewer
instance: 20261227-aws-reference-results
pass: first
base: main
head: 97dd01622f7cbd2a64a1431f2fbed65093fba889
range: main...HEAD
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
