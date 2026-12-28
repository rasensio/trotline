# Test results: find failed sign-ins with the errors-only filter

All tests pass, and no fault in the code was found. Testing added tests for what must not change and for records that could be mistaken for a failed sign-in.

## Test plan

- Run every test on macOS, and on Linux with the lowest supported Node version.
- Trace each criterion to a test, through the tools as an agent calls them where the tool's answer is at stake.
- Run the changed test files against the code from before the change (`80a21ba`), to see that the new behaviour is pinned and the unchanged behaviour passes on both.
- Try hostile input: record text that looks like a failed sign-in, and an `errorsOnly` that is no boolean.

## Results

| Check | Result |
|---|---|
| Build and tests, macOS, Node 24 | 1004 passed (999 before this phase) |
| Build and tests, Linux, Node 22.24.0, clean container from commit `55f3eca` | 1003 passed, 1 skipped. The skipped test in `start-server.test.ts` runs on macOS only |
| Changed test files against the code of `80a21ba` | 8 of 218 failed, all on the new behaviour or its document. The tests for AC-7 to AC-10 passed |
| `npm audit` | 0 vulnerabilities; no package was added |
| `npm run reference:update` | No further difference. Against `80a21ba`, only `demo-incident/evidence_aggregate/errors-only.json` differs, by `ConsoleLogin` with a count of 16 |
| `evidence/` against `80a21ba` | unchanged |

`verify.baseline` is not configured, so the run against the old code was done by hand in a temporary worktree.

## Tests added

All in `tools/src/__tests__/aws-answers.test.ts`:

- An event with an error code is still found by `errorsOnly`, whatever a sign-in response says (AC-7).
- Without `errorsOnly`, every event is returned, with the same fields (AC-8, AC-9).
- A look-alike event source, a malformed `responseElements` and the word `Failure` elsewhere in a record are not taken for a failed sign-in (AC-2).
- An `errorsOnly` that is no boolean is refused, without internals in the message.
- `s3_access_search` still filters by the HTTP error (AC-10).

## Coverage

| Criterion | Tests |
|---|---|
| AC-1 | `demo-incident.test.ts`: both tools, 21 events |
| AC-2 | `aws-answers.test.ts` |
| AC-3 | `reference-results.test.ts` and the checks above; the list of changed files goes in the deployment record |
| AC-4 | `aws-answers.test.ts`: the description in both tools |
| AC-5 | `ocsf-mapping.test.ts` |
| AC-6 | `aws-answers.test.ts`, `incomplete-records.test.ts` |
| AC-7 to AC-10 | `aws-answers.test.ts`, `demo-incident.test.ts`, `reference-results.test.ts` |

```ac-coverage
AC-3: npm run reference:update gave no further difference; git diff against 80a21ba shows one changed stored result, see Results
```

The deployment record must still list the changed file (AC-3).

## System diagram

Not changed here: the template has a deployment phase, and this item drew no diagram.
