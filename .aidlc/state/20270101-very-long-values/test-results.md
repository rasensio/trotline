# Test results: shorten very long values in search results

Tested at `675996ae` on macOS with Node 24.15.0, unattended. Source: `requirements.md`.

## Test plan

Implementation wrote the tests with the code. This phase checked them against each criterion, ran them, and tried cases that they do not have.

| Criteria | Tests in `tools/src/__tests__/` |
|---|---|
| AC-1, AC-2, AC-3 | `long-values.test.ts`: every field of each kind of record, all fields at once, one odd event among 40 |
| AC-4, AC-5, AC-6, AC-11 | `shorten.test.ts`: the limit, the list, the scope ID, split characters, a log with the same words |
| AC-7, AC-10 | `compact-results-docs.test.ts`: tool descriptions and documents |
| AC-8, AC-9 | `shorten-secrets.test.ts`, `hide-json.test.ts`: secrets before, across and after the cut |
| AC-12, AC-13, AC-14 | `shorten-filters.test.ts`, `reference-results.test.ts`: filters, order, groups, originals, stored answers |

**Negative security tests** are those for secrets (AC-8, AC-9), for a log that imitates the mark (AC-6), and the hostile values of `long-values.test.ts`. The change adds no sign-in, permission, path or command.

## Results

- **Build and tests:** 5,695 tests in 133 files pass.
- **With `main`:** a trial merge of `896b7cd7` in a temporary worktree had no conflict. There the build passes, and 6,011 tests in 138 files pass. The branch itself was not changed.
- **Dependency audit:** `npm audit` found 0 vulnerabilities. The change adds no package.
- **Stored answers:** `evaluation/reference-results/` has no change.
- **Faults found:** none.

## Tried beside the tests

A temporary test, removed after the run, on each kind of record of `long-values.test.ts`, at `limit` 1:

- In each field in turn: a list of two texts of 200,000 characters, an object with such a key and value, and a list of 5,000 texts of 100 characters.
- A record with one more field whose name has 200,000 characters.
- Three records with long values, so that the answer has `part` and a cursor.
- A file with lines that cannot be read and hold 200,000 characters.

Every answer was shorter than 50,000 characters, and no text in the first event was longer than the limit. These cases are not permanent tests.

## Coverage notes

- All criteria, AC-1 to AC-14, have automated tests that name them. None needs a check by hand.
- **Linux with Node 22 was not run here.** `.github/workflows/ci.yml` runs on Ubuntu with Node 22.
- **Speed** (non-functional) got tests in the review phase: `shorten.test.ts` checks that the time of shortening grows in step with the text (code-review F4). Implementation had timed it once: about one second for seven values of 200,000 characters and 7,000 of 3,000 characters.
- **Measured in review on macOS** (code-review F11), by a script that is not kept: shortening 1,000 ordinary events takes 15 ms, and took 0.3 ms before the fix of F2. The slowest of 148,000 random hostile values of about 1,300 characters took 0.3 ms.
- **After the fix of the review**, at `b0d57832`: the build and all 5,719 tests in 133 files pass on macOS.
- `verify.baseline.command` is not set, so no check ran that the new tests fail on the old code.
- **System diagram:** none applies. The instance has a deployment phase and drew no diagram.
