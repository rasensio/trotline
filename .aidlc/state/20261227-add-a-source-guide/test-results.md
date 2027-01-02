# Test results: a guide for adding a source

All tests passed at the end of the testing phase (`c61248a`), on macOS with Node.js 24 and on Linux with Node.js 22. The last section has the runs of the code after the review. Testing found one fault in the change, which is fixed: `npm test` failed when the test output had colors, as on Linux in a container. Nobody has done the trial by a person (AC-12) yet.

## Test plan

| What | How | Criteria |
|---|---|---|
| What the guide names, its parts, its order and the links to it | `adding-a-source-guide.test.ts` | AC-1, AC-2, AC-4, AC-5, AC-6, AC-7 |
| The steps of the guide and the example, in a temporary copy | `adding-a-source-example.test.ts`, `registered-example.ts` | AC-1, AC-5, AC-8, AC-10, AC-11 |
| Hostile records, for the example and for the code that the guide shows | added to `registered-example.ts` | AC-5 |
| The tests that one more source makes fail | `new-source.test.ts`, which reads the table of the guide | AC-4 |
| The real server does not know the example | `adding-a-source-example.test.ts`, and `git diff` against `origin/main` | AC-13 |
| The commands of the guide in a fresh clone | by hand, on Linux | AC-3 |
| No network, no new package | by hand | AC-14 |

## Results

| Run | Result |
|---|---|
| `npm run build` | Exit 0 |
| `npm test`, macOS, Node.js 24 | 124 files, 4,869 tests passed |
| `npm test`, macOS, with colors and without the variables of an agent session | 124 files, 4,869 tests passed |
| `npm test`, Linux (`node:22` image, Node.js 22.24.0), fresh clone | 124 files, 4,858 passed, 11 skipped. `main` at `710c12d` also skips 11 there |
| Build and tests on macOS in a sandbox that blocks the network | Exit 0, 124 files passed. `curl` to github.com and to 1.1.1.1 failed inside it |
| `npm audit` | 0 vulnerabilities. No package was added |

No verified mode and no baseline command are set in `.aidlc/config.yaml`, so no receipt was written.

## Faults found

**Colors broke a test (fixed, `c61248a`).** `adding-a-source-example.test.ts` looks for the summary line of an inner test run. With colors, codes split that line, so the test failed although all 49 inner tests passed. On Linux, `new-source.test.ts` failed too (3 failed tests in all), and `main` passed in the same container. The earlier runs ran in an agent session, where Vitest prints no colors, so they did not see it. The output is now stripped of color codes. On macOS, the old test fails and the new one passes with `FORCE_COLOR=1` and without `CLAUDECODE`, `CLAUDE_CODE_ENTRYPOINT` and `AI_AGENT`.

**A very long value is returned whole (not changed).** A user name of 200,000 characters comes back whole in `evidence_search`. A CloudTrail record with such a user agent does the same (an answer of 201,472 characters), so this is how the server already works. An answer is limited by its number of records, not by the length of a value. It is outside this item.

## Security tests

The new block in `registered-example.ts` gives both sources of the copy: text that is not JSON, other JSON values, unknown types (also `__proto__` and `constructor`), unusable times, values of the wrong type, a text in place of an address, and a 200,000-character value. No reason quotes the record, no event holds the rejected values, and the tools answer without an error text.

Two faults were planted in the example to see that these tests can fail: a reason that quotes the event type, and an address that is not checked. Each made one test fail.

## The commands of the guide in a fresh clone (AC-3)

Run on Linux with Node.js 22.24.0 at `c61248a`, cloned from a bundle of the branch, because the branch is not on GitHub. `git clone` from the address in the guide was therefore not part of it; `code-complete.md` records that the address answers. A script wrote the files and lines of the guide with the names `exampleWiki`.

| Step | Command | Result |
|---|---|---|
| Before you start | `npm install`, `npm run build`, `npm test` | Exit 0. 124 files passed |
| 2 | `node -e …`, which checks each line | Line 6 is `NOT VALID`, as intended, and the others are `valid` |
| 3 | `npm run build` | Exit 0 |
| 5 | `npm run build`, `SEC_BUNDLE=… npm start` | Exit 0, and the server prints `ready` |
| 6 | `npm run build`, `npm run catalog:list` alone, with `--event` and with `--id` | Exit 0. `--event session.start` names T1078.004 |
| 8 | `npm test -- tools/src/__tests__/example-wiki.test.ts` | 7 tests passed |
| 9 | `npm run reference:update` | Exit 0. Only the two files `list_sources/all.json` differ, by 4 lines each |
| 9 | `npm run build`, `npm test` | Exit 0. 125 files, 4,868 passed, 11 skipped |

As in the implementation phase, the script made only the edits of step 9 that tests ask for, and did not write the document of step 7.

## Time added to `npm test`

The two new test files take 1.2 seconds when run alone. The whole suite took 64.9 seconds without them and 65.6 seconds with them, in two single runs, so the difference is within the noise. `new-source.test.ts` also runs the example test in its copy.

## Coverage

```ac-coverage
AC-3: run by hand on Linux from a fresh clone, see the table of commands above
AC-9: trial-record.md has what each agent was given, each gap and its fix
AC-12: the check by hand is entry 5 in unattended-stops.md. Its steps were written against the finished guide, which testing did not change. No result is written
AC-14: build and tests pass with the network blocked; git diff against origin/main is empty for package.json, package-lock.json and the tools outside the tests, except one comment
```

The other criteria are named in the test files.

## Open

- **The trial by a person** (AC-12, entry 5). The pull request waits for it.
- **The last fixes of the trial by agents** were not tried by another agent, as `trial-record.md` says.

No system diagram was changed here: the template has a deployment phase.

## After the merge of `main` and the review

`main` at `de3dad6` was merged in the review phase, and the guide was changed to fit it (entries 15 and 16 in `unattended-stops.md`). The first table is for `2767183`, the code after the last fix. `npm test` ran in three parts at the same time.

| Run | Result |
|---|---|
| `npm run build`, macOS, Node.js 24 | Exit 0 |
| `npm test`, macOS, Node.js 24 | 124 files, 4,886 tests passed |
| `npm run build` and `npm test`, Linux (`node:22` image, Node.js 22.24.0), fresh clone | 124 files, 4,875 passed, 11 skipped, as on `main` |
| `npm audit` | 0 vulnerabilities |

**The commands of the guide (AC-3)** ran again on macOS at `91cd741`. After that, only one sentence of the guide with its link and one test changed. `git clone` used the address in the guide, without a sign-in, and gave `main`. The commit of the branch was then fetched from this computer, because the branch is not on GitHub yet. A script did the edits that tests ask for, with the names `exampleWiki`.

| Step | Command | Result |
|---|---|---|
| Before you start | `git clone`, `npm install`, `npm run build` | Exit 0 |
| 2 | `node -e …` | Line 6 is `NOT VALID`, as intended, and the others are `valid` |
| 3, 5 | `npm run build`, `SEC_BUNDLE=… npm start` | Exit 0, and the server prints `ready` |
| 6 | `npm run catalog:list` alone, with `--id T1485`, with `--event session.start` and with `--event "Example Wiki:session.start"` | Exit 0. Both events give T1078.004 |
| 8 | `npm test -- tools/src/__tests__/example-wiki.test.ts` | 7 tests passed |
| 9 | `npm run reference:update`, `npm run build`, `npm test` | Exit 0. 125 files, 4,895 tests passed. Only the two files `list_sources/all.json` differ, by 4 lines each |

- **The first full run after the merge failed in the clone,** at `a7c88f9`: one test in `okta-pack.test.ts` did not expect another source to link T1078.004. It is corrected, and the test of the guide now finds this fault: with the old test, it fails.
- **A wrong service in the new line of the guide** makes three tests fail in the copy.
- **Two sources with an event of the same name:** with the earlier check, which wanted only one technique, the test of the example fails.
