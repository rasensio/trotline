# Test results: build the technique catalog from official ATT&CK data

All 26 criteria are covered and all tests pass, on macOS and on Linux with Node 22. Testing found no defect in the implementation.

## Test plan

| Test file | What it checks | Criteria |
|---|---|---|
| `tools/src/__tests__/catalog-update.test.ts` | The build command with a made-up source: each error leaves the catalog as it was, two runs write identical files | AC-1 to AC-4, AC-7, AC-22 |
| `tools/src/__tests__/catalog-data.test.ts` | Numbers, fields, size, licence, `NOTICE`, documents, checksum of `ttc.json` | AC-1, AC-5 to AC-7, AC-19 to AC-21, AC-24 |
| `tools/src/__tests__/catalog-lookup.test.ts` | Through an MCP client: every ID, event and tactic, and hostile or malformed input | AC-8 to AC-17, AC-24 |
| `tools/src/__tests__/catalog-list.test.ts` | `catalog:list` prints what the tool answers | AC-18 |
| `tools/src/__tests__/ocsf-isolation.test.ts` | The server cannot reach the download | AC-23 |
| `evaluation/__tests__/score.test.ts` | The three sample reports score as before | AC-25 |
| `unchanged-behaviour.test.ts`, `evaluation/__tests__/reference-results.test.ts` | The same ten tools and arguments, and the stored results | AC-26 |

Added in this phase:

- **Negative tests of the lookup.** IDs, events and tactics such as `__proto__`, `../../../etc/passwd` and a text of 10,000 characters find nothing. An empty value asks for one argument. A number, `null`, a list or an object is refused without a stack trace.
- **References to AC-25 and AC-26** in the names of tests that already existed.

## Results

On 2026-12-29, at commit `43f008c`.

| Check | Result |
|---|---|
| `npm test`, macOS, Node 24.15.0 | 3,056 passed in 90 files |
| `npm test`, Linux container, Node 22.24.0, network disconnected | 3,049 passed, 7 skipped, in 90 files |
| `npm run catalog:update` in that container | Exit 1, "The download failed", catalog unchanged |
| `npm run catalog:update`, real download | Wrote `attack.json` (469,473 bytes), identical to the committed file |
| `npm run catalog:list -- --id t1562.008` | `T1685.002`, with the change named and the AWS events |
| `git diff main -- evaluation/answer-keys evaluation/samples` | Empty (AC-25) |
| `npm audit` | 0 vulnerabilities. No new package |

The 7 skipped tests are in `describe-source.test.ts`, `describe-snapshot.test.ts` and `start-server.test.ts`. None belongs to this change.

A first run in the container failed 5 tests of `run-tests.test.ts`. The container's first process did not collect ended processes. With `docker run --init` all of them passed.

## Coverage notes

- The baseline check is not configured (`verify.baseline`), so no run showed that the new tests fail on the old code.
- The negative tests added here passed without a change to the code.
- A lookup repeats the given value in `query`, however long it is. This is as before this change.
- AC-25 says the answer keys and sample reports are not changed. The `git diff` above checks that, and no test pins it, because `20261227-current-tactics` will change the keys.
- System diagram: none applies. Design added no diagram.
