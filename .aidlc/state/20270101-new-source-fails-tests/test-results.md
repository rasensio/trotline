# Test results: let a new source be added without failing tests about older changes

All acceptance criteria are met. No fault in the implementation was found. Measured on 2027-01-01 by a session that did not write the code.

## Test plan

1. The suite, the type check, the build and the dependency audit on macOS.
2. The suite and the type check on Linux with Node.js 22, which implementation could not check.
3. Made-up and added sources in copies of the branch, with names that implementation did not use.
4. A sample of the faults of AC-3, AC-8 and AC-9, put into copies.

## Results

| Run | Result |
|---|---|
| `npm test`, macOS, Node.js 24 | 4,651 passed in 120 files, 36 seconds |
| `npx tsc --noEmit`, `npm run build` | Pass |
| `npm audit` | No known vulnerabilities. The branch changes no dependency |
| `npm test`, Docker image `node:22-bookworm` (Linux, Node.js 22.24.0) | 4,650 passed, 1 skipped (a test for macOS only), 41 seconds |
| `npx tsc --noEmit`, same image | Pass |

## Added sources

| Copy | Result |
|---|---|
| `zzprobeLog` registered, all test files except `new-source.test.ts` | 9 tests fail: 7 in `reference-results`, 1 in `bundle-manifest-docs`, 1 in `scope-docs`. The type check passes |
| One source already registered, then `new-source.test.ts` | 4 of 4 pass |
| Two sources already registered, then `new-source.test.ts` | 4 of 4 pass |

A copy needs a git repository, and since the review its files have to be added to it, because `new-source.test.ts` copies only files under `evidence/` that git has. Without a repository, a test in `catalog-data` and one in `catalog-update` fail, with or without a new source.

## Faults

The first six test files are those that implementation changed: 143 tests, all passing without a fault.

| Fault | Failed tests | Criteria |
|---|---|---|
| One record removed from the DNS log of `sample-incident` (`before-bundle-manifest` only) | 1 of 5 | AC-8 |
| The entry of `dns` is missing from `list_sources` | 74 of 143 | AC-8, AC-9 |
| An absent source is given as `empty` | 26 of 143 | AC-9 |
| The AWS guidance names `okta` too | 1 of 143 | AC-9 |
| The AWS guidance no longer names `dns` | 10 of 143 | AC-9 |
| A row is missing from the table of the document (`new-source.test.ts`) | 1 of 4 | AC-3 |
| A row is added to that table (`new-source.test.ts`) | 1 of 4 | AC-3 |

The faults with a secret and with a file that is not loaded were not repeated. `code-complete.md` records them.

## Coverage

`new-source.test.ts` names AC-3 to AC-6, and `guidance-for-sources.test.ts` names AC-9. This phase added the names of AC-1 and AC-8 to a test in `before-bundle-manifest.test.ts`.

```ac-coverage
AC-2: the three examples of an unknown source (bundle-manifest, bundle-manifest-docs and start-server tests) use noSuchSource
AC-7: a search of all TypeScript and Markdown files for the old wording finds it only in the table of what Okta had to change, which stays as a record
AC-10: git diff from 9e0a5c2 is empty for evidence/, evaluation/reference-results/, evaluation/before-*, catalog/, workflow/, adapters/ and bin/; in the server code, one comment line was added to sources.ts
```

## Noted, not changed

- If `npm test` is stopped at its limit or by hand, `new-source.test.ts` cannot remove its copies. They stay in the temporary folder of the system. They hold the files that git has and new ones that it does not ignore, but no `.env` file and no new file under `evidence/`. (Corrected in review. When this was tested, the copies also held files that git ignores.)
- The sentence in `evaluation/README.md` about when to run `npm run reference:update` did not name a new source. No criterion covers it. The review phase corrected it.

## Linux after the review fixes

Full runs of `npm test` in review, in the Docker image `node:22-bookworm`, one after another. Load averages of the laptop were between 13 and 47.

| Code | 12 processors, as root | 4 processors, not root |
|---|---|---|
| `e63d90b`: two workers for each inner run | **2 of 5 runs failed**, 38 to 75 seconds | 3 of 3 pass, 84 to 107 seconds |
| `e63d90b` without `new-source.test.ts` | 4 of 4 pass, 16 seconds | 3 of 3 pass, 41 to 64 seconds |
| After code-review F11: one worker each, low priority | 8 of 8 pass, 59 to 84 seconds | 3 of 3 pass, 68 to 113 seconds |

- **The two failures** were one test each, in `hide-json.test.ts` and `unchanged-scores.test.ts`. Both compare processor times: 410 and 330 ms where at most 320 ms were allowed. This branch changes neither file.
- **The new test probably caused them**, by the work it does beside the other tests. So its programs now run with a low priority and its test runs with one worker each.
- **This is not proof.** If two in five runs still failed, eight runs without a failure would be seen about once in 60 times.
- **Cost:** `npm test` takes about 50 seconds longer on 12 processors, and about 40 on four. The limit is seven minutes.

## System diagram

Not applicable: this instance drew no `architecture-diagram.md`.
