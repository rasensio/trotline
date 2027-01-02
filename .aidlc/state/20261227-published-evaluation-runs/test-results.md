# Test results: published results of real runs

**All tests pass: 130 files, 5,099 tests, with no network.** No product code changed in this phase, and no model was called. The Stage 4 gate for runs is still not met. That is the result of the runs, not a test failure (`unattended-stops.md`, entry 17).

## Test plan

| Test file | What it checks | Criteria |
|---|---|---|
| `evaluation/__tests__/runs.test.ts` | How a session's output becomes a report, a record, an outcome and a table row, and what counts as personal data | AC-1, AC-6, AC-8, AC-11, AC-15 |
| `evaluation/__tests__/record-run.test.ts` | The command with a stand-in for Claude Code: options, clean environment, each refusal, broken runs, credentials, `--check` | AC-2, AC-4 to AC-9, AC-15 |
| `evaluation/__tests__/published-runs.test.ts` | Scores each stored report again, compares table, counts and cost, looks for personal data | AC-1, AC-3, AC-8, AC-10 to AC-12, AC-15, AC-16 |
| `evaluation/__tests__/published-runs-docs.test.ts` (new) | What the pages say, against the reports and scores: every quotation is in a report, missed techniques and earned gaps match the scorer, the limits are stated, old statements are gone | AC-13, AC-14, AC-17, AC-19 |

The new test cannot tell whether the reader's judgement is right, for example whether a gap is named in other words. No person has checked that reading, and `evaluation/runs/README.md` says so.

## Results

| Check | Result |
|---|---|
| `npm run build` | Exit 0 |
| `npm test` under `sandbox-exec`, connections allowed to this computer only. `curl` to an outside name and to an outside address failed under the same profile | 130 files, 5,099 tests passed |
| `npm audit` | 0 vulnerabilities |
| Search of `evaluation/runs/` and `evaluation/README.md` for the runner's name, mail address and home folder, which the tests cannot know | Nothing |
| `git diff origin/main HEAD` for the files of AC-20 | Nothing |
| `git diff` from the commit of the copy (`f6a7ce7`) to the last run (`9814aaa`), for the files of AC-5 | Nothing |
| `git log` of the branch | The command and rules are committed before the first run, and each run has its own commit (AC-3, AC-9) |

The first offline run of this phase used a profile that did not block outside connections. It was not counted.

## Coverage of criteria without a test

```ac-coverage
AC-18: unattended-stops.md entry 17 is an open-question that asks whether later stages may start; the gate counts it follows from are tested in published-runs.test.ts
AC-20: git diff between origin/main and HEAD for the prompt, start.sh, tools, catalog, evidence, answer keys, scorer, sample reports and stored answers shows nothing
AC-21: npm run build and npm test pass with outside connections blocked; the tests use a stand-in for Claude Code and call no model
```

AC-20 and AC-21 have no test of their own: a test that froze those files would fail on the next intended change.

## Findings

No new defect. What implementation found and did not change is listed in `code-complete.md`.

## System diagram

Not updated here: the template has a deployment phase.
