# Test results: give the AWS links the event names that CloudTrail records

All tests pass, on this branch and on a trial merge with the newer `main`. All nine criteria are covered. No bug was found.

## Test plan

Each criterion of `requirements.md` is traced to a test below. The implementation wrote most of these tests. This phase added two, for behaviour that must not change (AC-7 and AC-8), and named AC-9 in an existing one.

| Criterion | What checks it |
|---|---|
| AC-1 | `aws-pack-event-names.test.ts`, "the record of the comparison": all 130 names once, one of three results, the counts, a source for each. The pages themselves: see "Not covered" |
| AC-2 | `catalog-lookup.test.ts`: each of the nine corrected names gives the technique and `idChanged` of the old name through the server, and the old name gives `noMapping` |
| AC-3 | `aws-pack-event-names.test.ts`: the pack passes, and made-up unknown services and each old name are refused, also in other letter case |
| AC-4 | `mapping-packs.test.ts`: all 138 old links, through the hand-written list `corrected-events.ts` |
| AC-5 | `mapping-packs.test.ts`, "the documents": numbers in the README, the link to the record, why names differ, and the `description` |
| AC-6 | `aws-pack-event-names.test.ts`: the two new reasons, and no reason explains a wrong name |
| AC-7 | `mapping-packs.test.ts`: number, order, technique, `formerTechnique` and `reference` of the links, without the event names (new) |
| AC-8 | `catalog-lookup.test.ts`: the 120 events whose name was not corrected and did not gain a link give the same techniques (new), and `signin:SwitchRole` gives `T1199.A002` and `T1538` |
| AC-9 | `catalog-lookup.test.ts`: letter case and blanks. The unchanged files: see below |

## Results

On 2027-01-01, on macOS.

| Check | Result |
|---|---|
| `npm run build` and `npm test` on this branch | 3,723 passed in 106 files, none failed |
| The same on a trial merge with `origin/main` at `0d43caa`, which has `20261227-bundle-manifest` | No conflict. 4,059 passed in 115 files. `npm run reference:update` changed nothing. Nothing was committed, and the temporary worktree was removed |
| New and changed tests against the code before the change (`7d8614c`), in a temporary worktree | The tests for AC-2, AC-4, AC-5 and the corrected names fail there. The tests for unchanged behaviour (AC-7, AC-8, AC-9) pass there, as they should |
| `npm audit` | No vulnerabilities. No dependency changed |
| `aidlc spec fold --dry-run` | No conflict |

`verify.baseline` is not set in `.aidlc/config.yaml`, so the check against the old code was run by hand and there is no `baseline.json`.

## The unchanged parts (AC-9)

Compared with `7d8614c`, there is no difference in `catalog/load.ts`, `catalog/lookup.ts`, `catalog/ttc.json`, `evaluation/`, `tools/src/` outside the tests, or the test fixtures. The tool arguments are in `tools/src/`. No stored reference result lists one of the old names, and `npm run reference:update` changed nothing.

```ac-coverage
AC-9: git diff 7d8614c..HEAD is empty for load.ts, lookup.ts, ttc.json, evaluation/, tools/src outside __tests__ and the fixtures; reference:update changed nothing; catalog-lookup.test.ts covers the matching
```

## Security

No input handling, permission or credential changes. `catalog/suggest.ts` only lost its table of other names, so no new negative security test applies.

## Not covered

- **No test opens the AWS pages.** A separate agent checked them in the implementation (T3), and `code-complete.md` says that its last wording changes to the record were not checked again. The design leaves a second check to the review phase.
- **Three corrected names are not fully confirmed by AWS:** `cognito-idp:SignUp`, `rds:CopyDBSnapshot` and `signin:SwitchRole`. No test can show what CloudTrail records. The record says what is missing.

No system diagram was changed: the instance drew none.
