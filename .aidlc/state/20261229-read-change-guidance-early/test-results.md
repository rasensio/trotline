# Test results: read the guidance on changing a feature at the start of each phase

All five acceptance criteria are met on macOS. Linux with Node 22 has not been run yet.

Tested on 2026-12-29 with Node 24.15.0.

## Test plan

| Criterion | How it was checked |
|---|---|
| AC-1 | "is in the index once, as a layer that every phase reads" in `tools/src/__tests__/guidance.test.ts` |
| AC-2 | The same test, run against the index of `main` and with `on_demand: true` put back |
| AC-3 | A search of `.aidlc/knowledge/` |
| AC-4 (unchanged) | The five wording tests of the page, and `git diff main` on the page |
| AC-5 (unchanged) | "keeps its file and name in the index, and leaves the diagrams page on-demand", and `git diff main` on the index |

This phase changed only the test file. It added the AC-5 test, which passes with the index of `main` and with the new one. The index reading moved out of the AC-1 test, so that both tests use it, and the check of the `mermaid-diagrams.md` entry moved to the AC-5 test. It also added the AC-4 reference to the names of the wording tests.

## Results

- **Build:** `npm run build` passes.
- **Tests:** 3,527 passed, 0 failed, in 101 files.
- **Dependencies:** `npm audit` reports no vulnerabilities. No package was added.

### The new tests can fail

`.aidlc/config.yaml` sets no `verify.baseline.command`, so this was done by hand. The index was restored afterwards.

| Index | Result in `guidance.test.ts` |
|---|---|
| As on `main` | The AC-1 test fails, the other 15 pass, AC-4 and AC-5 among them |
| `on_demand: true` put back on the new index | The AC-1 test fails, the other 15 pass |

### AC-3: the knowledge entries

A search for "on-demand", "on demand", "on_demand" and "always-read" finds only `guidance-read-on-entry.yaml`, which says that the entry has no `on_demand` field. `feature-removal-guidance.yaml` says that every phase reads the page on entry.

## Security

No trust boundary is touched: the change is one line of a guidance index, two knowledge entries and a test. So there are no negative security tests.

## Findings

No fault found. The tests show what the index says. They do not show that an agent reads the page or follows it, which the requirements list as a risk.

No system diagram changed.

## Not checked

- **Linux with Node 22.** The checks on the pull request will show it.

## Coverage

```ac-coverage
AC-1: guidance.test.ts, the index test
AC-2: guidance.test.ts, run against two broken indexes, table above
AC-3: search of .aidlc/knowledge/ above
AC-4: guidance.test.ts wording tests, and git diff main shows no change to the page
AC-5: guidance.test.ts, and the diff of the index removes one line
```
