# continuous-checks

What the system does today for `continuous-checks`. Changed only by folding a finished
instance's spec delta (`aidlc spec fold`).

## Requirements

### Requirement: Build and test every change
The system runs `npm ci`, `npm run build` and `npm test`, in that order, on Linux with Node 22, for every pull request and every push to `main`. The result shows as a check. The check fails when any of the commands fails or when no test files are found.

_Last changed by 20261227-automated-checks, 2026-12-28._

### Requirement: Run checks with least privilege
The check can only read repository contents and uses no secrets. Pull requests run through the `pull_request` event, and every action from another repository is pinned to a full commit SHA.

_Last changed by 20261227-automated-checks, 2026-12-28._

### Requirement: Fail for the code, not for the load
`npm test` gives the same result on a busy computer as on an idle one: its time limits leave room for other work that uses the processor. It fails when a test or its setup has a shorter limit than the common one in `vitest.config.ts`, written as a number or as a constant from the same file, and names the file and line. A test that never ends still fails the run within 8 minutes, whether it waits or loops, and no process is left behind. The tests of the search for secrets fail when its time grows with the square of the length of the text.

_Last changed by 20261229-no-short-test-limits, 2026-12-29._

### Requirement: Fail when a spec delta is out of date
`npm test` fails when a piece of work that is not finished plans to modify or remove a requirement of a spec, and the text of that requirement is no longer the one the plan was written against. It names the piece of work, the requirement and both revisions. It also fails when the requirement is gone or the plan names no revision. It needs no `aidlc` command. A pull request is not tested again when `main` changes after its last run, so such a case shows only after the next merge of `main` or on `main` itself.

_Last changed by 20270101-outdated-spec-deltas, 2027-01-02._
