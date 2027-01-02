# Code review: give the AWS links the event names that CloudTrail records

**Result:** the change is ready for a pull request. The review found nothing critical, one major point and six minor ones. The major point and five minor ones are fixed, and one minor point was rejected with a reason (F12). No question to a person is open.

- **Reviewed:** `git diff main...bcb34eb`, the whole change, tests, docs and records included. After it, only records of this instance changed. That includes one sentence in the spec delta (F14), which was added after the last pass.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, two passes. It reads and does not run the tests. The checks below were run for it.
- **AWS pages:** before the fixes, a separate agent downloaded all 67 linked pages and checked all 130 rows and 29 services of `catalog/aws-event-names.md`. It found no wrong correction. The second pass checked the rows that changed afterwards against the same copies.

## What the review changed

- **The texts no longer claim too much** (F2). Three of the nine new names are not fully confirmed by AWS: `cognito-idp:SignUp`, `rds:CopyDBSnapshot` and `signin:SwitchRole`. The pack, `catalog/README.md` and the record now say so, and a test guards it.
- **Two more names count as right:** `sts:GetFederationToken` and `sts:GetSessionToken`. The numbers are now 60 right, 9 wrong and 61 not confirmed (`unattended-stops.md`, entry 18).
- **The record explains itself better:** why `sso-directory:CreatePermissionSet` is wrong (F3), when a list of calls confirms a name (F4), and what AWS says about an account that leaves an organization.

No event name, technique or program code changed in the review.

## Checks on the final code

Run on `bcb34eb`, on macOS with Node 24.15. Only records of this instance changed after it.

| Check | Result |
|---|---|
| `npm run build` | exit 0 |
| `npx tsc --noEmit` | exit 0 |
| `npm test` | exit 0; 106 files, 3,724 of 3,724 tests pass |
| `npm audit` | exit 0; 0 vulnerabilities |
| Rewriting the stored reference results | no file changed |
| The tests for F2 with the texts from before the fix | 2 fail, as they should |
| `aidlc spec fold --dry-run`, after F14 | no conflict |

- **With the newer `main`:** the trial merge in `test-results.md` was made before the review and not repeated. `main` has not moved since.
- **Linux** was not run. "Build and test" on the pull request does it.
- **No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 2 |
| Adversarial | 0 | 1 resolved | 3 resolved, 1 rejected | 3 |
| Project rules | 0 | 0 | 2 resolved | 2 |
| Compliance | 0 | 0 | 0 | 2 (No pack installed) |

## Findings

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | No findings — security | security | info | info |
| F2 | Three corrected names are stated as recorded by CloudTrail, and the record says they are not confirmed | adversarial | major | resolved (bcb34eb) |
| F3 | `sso-directory:CreatePermissionSet` is "wrong" on the same evidence that leaves three other names "not confirmed" | adversarial | minor | resolved (bcb34eb) |
| F4 | The rule for "right" drops the exception the design gave | adversarial | minor | resolved (bcb34eb) |
| F5 | The header of `catalog-lookup.test.ts` does not list AC-9 | adversarial | minor | resolved (bcb34eb) |
| F6 | Hunks traced, and tests checked against removed code | adversarial | info | info |
| F7 | Two listed sources were searched and not read in full | project rules | minor | resolved (bcb34eb) |
| F8 | No other rule is broken | project rules | info | info |
| F9 | No findings — compliance | compliance | info | info |
| F10 | No findings — security, second pass | security | info | info |
| F11 | The five resolved findings are confirmed | adversarial | info | info |
| F12 | Two Bedrock names are "right" on a sentence with examples | adversarial | minor | rejected: the same page also has a complete list with both names |
| F13 | Hunks of the fix traced, and the deployment record checked | adversarial | info | info |
| F14 | The spec delta does not mention the three names that are not fully confirmed | project rules | minor | resolved (30b945a) |
| F15 | No other rule is broken, second pass | project rules | info | info |
| F16 | No findings — compliance, second pass | compliance | info | info |
