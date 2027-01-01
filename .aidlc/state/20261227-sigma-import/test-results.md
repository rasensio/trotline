# Test results: suggest mapping pack entries from Sigma rules

All tests pass. Testing found two faults, and both are fixed with a test that failed before the fix.

## Test plan

- Each criterion of `requirements.md` against the tests of the implementation phase.
- Hostile input: files that cannot be opened or resolved, very long texts and names.
- The whole suite without a network, the documented command, the stored reference results and the dependency audit.

## Results

On 2026-12-29, on macOS with Node 24.15.0.

| Check | Result |
|---|---|
| `npm run build` and `npm test` | 3,263 passed in 97 files |
| The same in a `sandbox-exec` sandbox that refuses every connection except to this computer | 3,263 passed in 97 files. `curl` and Node were refused there before the run |
| `npm run catalog:suggest` on the made-up rules of the tests | 10 rules read, 4 entries, 5 rules skipped, 2 links already there |
| `npm run reference:update` | No file changed (AC-26) |
| `npm audit` | No vulnerabilities |

## Faults found and fixed

1. **One file could stop the whole command** (AC-13). In a folder that can be listed but not entered, the command ended with the error of `lstat`. Now it lists the file and reads the others (`catalog/sigma-files.ts`).
2. **A long event name gave a very large file** (AC-15). One rule with a name of 200,000 characters and many tags wrote 45 MB. A rule with an event name above 1,000 characters is now skipped (`catalog/suggest.ts`). The README already says that rules far larger than usual are skipped.

## Coverage

The tests name AC-1 to AC-26. AC-27 is a property of the whole run:

```ac-coverage
AC-27: `npm run build` and `npm test` passed in a sandbox that refuses connections to other computers, see Results
```

## Not covered

- Linux and Node 22: "Build and test" on the pull request shows it.
- The Docker image was not built. No criterion asks for it.
- The public SigmaHQ rules were read in the implementation phase (`code-complete.md`), before the two fixes. They were not read again.

No diagram of the system was changed: the template has a deployment phase, which does that.
