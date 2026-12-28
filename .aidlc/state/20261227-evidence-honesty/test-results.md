# Test results: originals, missing fields and unreadable records

Run on 2026-12-28 at commit `566264a`. No bug was found, so no code or test changed in this phase.

## Results

| Check | Result |
|---|---|
| `npm run build` and `npm test`, macOS, Node 24 | 37 files, 1242 tests, all passed |
| The same from a clean copy, Linux, Node 22.24.0 (Docker) | 1241 passed, 1 skipped. The skipped test runs on macOS only |
| `npm audit` | 0 vulnerabilities. `package.json` and `package-lock.json` are unchanged |
| `compare-answers.mjs` against `80a21ba` | 199 files, 4,409 events, 759 missing values, no other difference |
| `evidence/` compared with `main` | Unchanged |
| Scorer, good and weak sample reports (Linux run) | 100, passes. 23, fails |

## Do the tests fail when a behaviour breaks?

Each behaviour was broken on purpose, one at a time, in a copy of the repository outside the worktree, and the whole suite ran each time. **All 41 changes made a test fail.**

| Criteria | What was broken |
|---|---|
| AC-1, AC-2 | ID without the file name, equal records sharing an ID, an ID of 48 characters, an ID taken from the position |
| AC-3 | A log line, and a finding, written again instead of returned as it was |
| AC-4 | An unknown ID answered with a record, an ID matched by its start |
| AC-5 to AC-7 | `-` or `null` not treated as missing, a wrong place for a field, the list left out or kept when empty, an unreadable value called missing, an unreadable time replaced |
| AC-8, AC-9 | A gap and the same words in one group, a group not marked, and each of the nine places where the words find records |
| AC-10 to AC-14 | No `coverage`, `evidence_aggregate` without it, records not counted, the note changed, blank lines counted, `coverage` always present |
| AC-17 to AC-19 | A missing caller no longer `unknown`, a record without a time dropped, `raw` left empty, a broken `findings.json` or a normalizer fault ignored |
| AC-21, AC-23 | `get_original` not marked read-only, the README without the ninth tool |

Several of the AC-9 changes are caught by one test each.

## The built server over stdio

A script outside the repository started `dist/tools/src/index.js` as a host does.

- **Sample bundles:** every event from the five tools in both bundles, 2,120 in all, was looked up with `get_original`. Every lookup was found and parsed to the same value as `raw`. Neither bundle returns `coverage`.
- **Hostile input:** names such as `__proto__` and `constructor` were not read as fields. A large number came back with all its digits. The text of an unparsable line was in no search answer. A path given as an ID answered "not found".

## Size of the answers

The stored answers grew by 7%, from 5.90 to 6.29 million characters (`code-complete.md`). The largest answers at the current `limit` values were measured again, over neighbouring records of the two sample bundles:

| Tool | `limit` | Characters in the event list |
|---|---|---|
| `list_findings` | 5 | 42,800 |
| `evidence_search` | 12 | 39,569 |
| `s3_access_search` | 25 | 36,688 |
| `dns_search` | 30 | 47,277 |
| `network_search` | 40 | 35,903 |

All are under 50,000. The review lowered the `limit` of `dns_search` to 22 afterwards, because searches by a part of a name could be longer than runs of neighbouring records (`code-complete.md`). Forty flow records without traffic (`NODATA`) give 47,541 characters, and 50 give 59,421, which is why the limit is now 40.

## Behaviour to know about

When a record is added **before** an identical one in the same file, the new copy takes the first ID and the old one gets the second. Both IDs still return the same text, so nothing an analyst reads changes. AC-2 holds for records that differ.

## Coverage

The tests name most criteria through a helper that the gate cannot read, so each one is listed here.

```ac-coverage
AC-1: evidence-loading.test.ts, original-records.test.ts
AC-2: evidence-loading.test.ts, original-records.test.ts
AC-3: original-records.test.ts, evidence-loading.test.ts
AC-4: original-records.test.ts
AC-5: gaps.test.ts
AC-6: gaps.test.ts
AC-7: gaps.test.ts
AC-8: gap-groups.test.ts
AC-9: gap-groups.test.ts
AC-10: coverage.test.ts
AC-11: coverage.test.ts
AC-12: coverage.test.ts, evidence-loading.test.ts, fixtures/broken-bundle
AC-13: coverage.test.ts, evidence-loading.test.ts
AC-14: coverage.test.ts, evidence-honesty-docs.test.ts
AC-15: evaluation/__tests__/reference-results.test.ts loads both bundles; evidence/ has no difference from main
AC-16: compare-answers.mjs, run in this phase, no other difference
AC-17: gap-groups.test.ts, incomplete-records.test.ts, compare-answers.mjs
AC-18: gaps.test.ts, coverage.test.ts, original-records.test.ts
AC-19: coverage.test.ts, evidence-loading.test.ts, original-records.test.ts
AC-20: evaluation/__tests__/score.test.ts
AC-21: original-records.test.ts, no-live-aws.test.ts; package.json unchanged
AC-22: tools/src/__tests__/ocsf-mapping.test.ts checks the field rows. The list of differing answers is compared with compare-answers.mjs by hand; the review reads its wording
AC-23: evidence-honesty-docs.test.ts, generated-prompts.test.ts
AC-24: evaluation/__tests__/reference-results.test.ts; code-complete.md lists the number of files for each difference
```

## Not tested

- How a model uses `coverage` and the lists of gaps. The requirements leave that to a later stage.
- Memory use with large files, which belongs to `20261227-offline-safety-and-scale`.

No diagram changed, and this change adds no service, store or data flow.

## Still open for a person

The changed stored answers need approval before the merge: question 2 in `requirements-questions.md`, and entry 5 in `unattended-stops.md`.
