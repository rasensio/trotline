# Test results: tell people with an existing copy to rebuild it

Run on 2026-12-28, macOS with Node 24.15.0.

## Test plan

- The two tests from implementation check the new section of `README.md` (AC-1, AC-2).
- The existing live-AWS wording check covers the rest of `README.md` and the other guides (AC-4). Its name now cites AC-4; the check itself did not change.
- The whole build and test run (AC-3).
- The new tests and the AC-4 check were run against the code from before the change.
- The steps in the section were followed on a real old copy.

## Results

| Check | Result |
|---|---|
| `npm run clean`, `npm run build`, `npm test` | pass: 12 test files, 209 tests |
| `npm audit` | 0 vulnerabilities; no dependency changed |
| New guide tests against the `README.md` from before the change | both fail, as they should |
| AC-4 check against the `README.md` from before the change | passes |
| "Set SEC_BACKEND=aws for live AWS." added at the end of the new `README.md` | the AC-4 check fails, as it should |

No bug was found.

## A real old copy

A temporary clone was set to the code from before the removal (`085ae61^1`), installed and built, then updated. The server was started each time with `SEC_BACKEND=aws` and a region, an empty home folder, no AWS credentials, and no tool calls.

| State | Server |
|---|---|
| Old build | `ready (backend=aws, aws:us-east-1)` |
| After updating the source only | `ready (backend=aws, aws:us-east-1)` |
| After `npm ci`, `npm run clean`, `npm run build` | stops: "Live AWS access was removed." |

The source was updated with a fast-forward merge of this branch, which changes the files as `git pull` does. No request to an AWS account was tried.

## After the review fixes

The review changed the wording of the AWS warning and added assertions to the AC-2 test (6fef275). The results above are from before that. Repeated on the fixed code:

| Check | Result |
|---|---|
| `npm run clean`, `npm run build`, `npm test` | pass: 12 test files, 209 tests |
| New AC-2 test against the `README.md` from before the fix | fails, as it should |
| "In the MCP host, open the tool's entry." removed | the AC-2 test fails, as it should |
| "Keep anything that something else uses." removed | the AC-2 test fails, as it should |

The run on a real old copy was not repeated: the commands did not change.

## Coverage

```ac-coverage
AC-3: npm test passes, 12 files and 209 tests (see Results)
```

| Criterion | Evidence |
|---|---|
| AC-1 | `guides.test.ts`, "gives the commands in order and says when the old server stops"; the old-copy run |
| AC-2 | `guides.test.ts`, "says what to clean up after AWS access" |
| AC-3 | the build and test run |
| AC-4 | `guides.test.ts`, "does not describe live AWS" |

## Gaps

- Linux with Node 22 was not run. The change is text and tests only.
- The clean-up in the MCP host and in AWS was not carried out; it needs a real host setup and account.

No diagram applies: the instance drew none.
