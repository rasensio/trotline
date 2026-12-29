# Test results: a vendor-neutral scorer that is harder to fool

All 22 criteria are covered. `npm run build` passes, and 3,486 tests in 101 files pass, also with outgoing connections blocked. Testing found one defect, which is fixed.

## Test plan

| Criteria | Tests in `evaluation/__tests__/` | What they check |
|---|---|---|
| AC-1 to AC-8, AC-15, AC-16 | `techniques.test.ts` | ID and evidence in one passage, for each kind of passage; ruled-out wording; the sample reports |
| AC-9, AC-10 | `any-vendor.test.ts` | no vendor name in the scorer; an invented vendor with only a new key |
| AC-11, AC-14, AC-20 | `answer-keys.test.ts` | incomplete and malformed keys, exit code 2; evidence words come from the evidence; nothing else changed in the keys |
| AC-12, AC-13, AC-19 | `report-secrets.test.ts`, `score.test.ts` | each kind of secret; words about a credential; no part of a secret in the result |
| AC-17, AC-18 | `scorer-docs.test.ts` | the README scores are those of the scorer; the rules are documented |
| AC-21, AC-22 | `unchanged-scores.test.ts` | other results as before; same result every time; time in step with length; no network import |

## Results

- **Build and tests:** pass, 3,486 tests in 101 files.
- **Without a network:** build and tests pass under `sandbox-exec` with outgoing connections blocked, except to this computer. `curl` failed under the same block.
- **The command:** both good sample reports get 100 and exit with `0`. The weak one gets 23 and exits with `1`.
- **Hostile input:** 22 further texts of about 1,000,000 characters each were scored, none in more than 0.4 seconds.
- **Done by hand:** the 22 texts and the run without a network. Their scripts are not in the repository.
- **Dependency audit:** `npm audit` reports 0 vulnerabilities. The change adds no package.

```ac-coverage
AC-22: the import test in unchanged-scores.test.ts, and build and tests run with outgoing connections blocked
```

## Found and fixed

- **A malformed technique in a key gave a stack trace.** A `null` entry in `expected.ttc`, or a technique without an ID, stopped the scorer with a `TypeError`; an empty ID was accepted and could never be found. Now the key is refused with `expected.ttc[n] has no technique ID` and exit code `2` (AC-11). Six new test cases failed before the fix.

## After the review

The review added 40 tests, so 3,526 tests in 101 files pass. They cover the other missing or wrong parts of a key (F3, F14), longer names and compounds with a hyphen (F4, F16), the limit of 500 characters (F6) and an abbreviation in a paragraph (F7).

## Coverage notes

- **AC-22** was tested only for "same result" before this phase. A test now checks the scorer and the files that it uses with the syntax check of the tool server, which allows only operations that read (changed in review, code-review F10).
- **For review:** a key with an empty `expected.ttc` list is still accepted. No criterion covers it.
- **Not tested:** Linux with Node 22, which "Build and test" on the pull request covers, and a report of a real agent run, because none is stored.
- **System diagram:** none applies. The template has a deployment phase.
