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
