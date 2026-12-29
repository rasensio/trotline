# Test results: move event-to-technique links into mapping packs

All 21 criteria are covered and all tests pass, on macOS and on Linux with Node 22 without a network. Testing found no defect in the implementation.

## Test plan

| Test file | What it checks | Criteria |
|---|---|---|
| `tools/src/__tests__/mapping-packs.test.ts` | Every pack in `catalog/`, each fault of a made-up pack, the AWS pack against the stored copy, the checksum of `ttc.json`, the documents and `NOTICE` | AC-1, AC-4 to AC-6, AC-12 to AC-14, AC-16 |
| `tools/src/__tests__/mapping-packs-source.test.ts` | A made-up second source, registered by the one line in `packs.ts` | AC-2, AC-3, AC-15 |
| `tools/src/__tests__/mapping-packs-order.test.ts` | Added in review, after the results below: a made-up pack registered before the AWS pack | AC-3, AC-17, AC-18 |
| `tools/src/__tests__/catalog-lookup.test.ts` | Through an MCP client: every ID, event and tactic, "no mapping", the extension label, and hostile or malformed input | AC-7 to AC-11, AC-17, AC-18 |
| `tools/src/__tests__/catalog-list.test.ts` | `catalog:list` prints what the tool answers | AC-15 |
| `unchanged-behaviour.test.ts`, `reference-results.test.ts` | The same ten tools and arguments, and the stored results | AC-19 |
| `evaluation/__tests__/score.test.ts` | The sample reports score as before | AC-20 |

Added in this phase:

- **A negative test of the lookup.** A number, `null`, a list or an object as `event` is refused without a stack trace, and the refusal is not a "no mapping" answer.
- **References to AC-19 and AC-20** in the names of tests that already existed.

## Results

On 2026-12-29, at commit `75f5365`.

| Check | Result |
|---|---|
| `npm run build` and `npm test`, macOS, Node 24.15.0 | 3,108 passed in 92 files |
| The same, Linux container, Node 22.24.0, `--network none` | 3,107 passed, 1 skipped, in 92 files. A request to `example.com` failed, so the container was offline |
| `docker build --target demo` | Built. In it, without a network, `catalog:list` gave "no mapping" for `iam:AttachUserPolicy`, `T1685.002` with `idChanged` for `cloudtrail:StopLogging`, and the extension label for `T1496.A007` |
| A faulty pack left in `catalog/packs/` and not registered, then removed | `mapping-packs.test.ts` failed with `packs/zz-faulty.json, entry 1 (app:Bad): T1562.008 is revoked. Use T1685.002` |
| `git diff origin/main...HEAD` of the answer keys, samples, prompt and `workflow/guidance/` | Empty |
| `npm audit` | 0 vulnerabilities. `package.json` and the lock file are unchanged |

The skipped test is one that runs only on macOS.

## Coverage notes

```ac-coverage
AC-21: npm run build and npm test passed in a Linux container started with --network none, see Results
```

- The baseline check is not configured (`verify.baseline`), so no run showed that the new tests fail on the old code.
- The negative test added here passed without a change to the code.
- The tests see only that each link has a reason of its own. Whether a reason claims more than its source (AC-6) is for the review phase.
- System diagram: none applies. Design added no diagram.
