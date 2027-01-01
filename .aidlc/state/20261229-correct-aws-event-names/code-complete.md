# Code complete: give the AWS links the event names that CloudTrail records

Nine AWS links have a corrected event name, so `catalog_lookup` finds their techniques: `logs:DeleteLogGroup` gives `T1685.002`. All 130 names were compared with AWS pages. **60 are right, 9 were wrong, and 61 could not be confirmed.** Those 61 stay as they were.

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | Merge of `origin/main` at `7d8614c`, and the spec delta in `requirements.md` | None |
| T2, T3 | `catalog/aws-event-names.md` (new) | AC-1 |
| T4 | `catalog/packs/aws.json`, `catalog/suggest.ts`, `corrected-events.ts` (new), `mapping-packs.test.ts`, `catalog-lookup.test.ts`, `catalog-list.test.ts`, `sigma-suggest.test.ts` | AC-2, AC-4, AC-6, AC-7, AC-8 |
| T5 | `aws-pack-event-names.test.ts` (new) | AC-1, AC-3, AC-6 |
| T6 | `catalog/README.md`, a test for it in `mapping-packs.test.ts`, one knowledge entry | AC-5 |
| T7 | No file: a check | AC-9 |

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. A separate agent checked the sources (T3). No separate agent reviewed the code.

## Checks

On 2027-01-01, on macOS.

- **All tests:** 3,721 passed in 106 files, after the last change to code and documents.
- **Sources of the record (T3):** a fresh agent opened every linked page, and checked all right and wrong rows and the services. It found no wrong correction. It found rows that claimed too much or left something out, and these were changed:
  - `sts:SwitchRole`: the new name is now called probable, not recorded.
  - `organizations:LeaveOrganization`: AWS describes an event `AccountDepartedOrganization` for the management account. The row now says so.
  - `route53domains:RegisterDomain` went from right to not confirmed, because its page only says that calls are recorded.
  - The wording of six more rows, and the rules at the top. These last changes were not checked by another agent.
- **Unchanged parts (T7):** compared with `7d8614c`, there is no difference in `catalog/load.ts`, `catalog/lookup.ts`, `tools/src/` outside the tests, `catalog/ttc.json`, `ttc-events.json` and `evaluation/`. `npm run reference:update` changed nothing.
- **The pack:** 138 links before and after, in the same order, with the same technique, `formerTechnique` and `reference`. Nine events and two reasons differ.
- **Spec delta:** `aidlc spec fold --dry-run` reports no conflict.
- **Documents read in full:** `NOTICE`, `README.md`, `docs/ARCHITECTURE.md` and `workflow/README.md`. In the review phase, `docs/ocsf-aws-mapping.md` was read in full too, and so was each knowledge entry that mentions events, the catalog or CloudTrail. Nothing in them became untrue.
- **Changed in the review:** `sts:GetFederationToken` and `sts:GetSessionToken` went from not confirmed to right, because AWS lists both in a table of how CloudTrail records these calls. The numbers above include this.

## What to know when reviewing

- **Three corrected names are not fully confirmed by AWS:** `cognito-idp:SignUp`, `rds:CopyDBSnapshot` and `signin:SwitchRole`. The old names were wrong in any case. Their rows say what is missing.
- **Most names of EC2, RDS, GuardDuty, API Gateway and ECS that are not confirmed are probably right.** AWS says that all calls of these services are recorded, but the pages read do not show the names. About 16,900 pages were searched.
- **Looking up `s3:PutBucketLifecycleConfiguration` now gives `noMapping`.** That is the name of the API call, and `catalog/README.md` explains it.
- **`main` moved on during this work.** `20261227-bundle-manifest` was merged after T1. A trial merge showed no conflict. The tests did not run on that combination.

## Differences from the design

None changes a criterion.

- A name also counts as wrong when the service has no such call. `sts:SwitchRole` and `rds:CopySnapshot` need this.
- A list of recorded calls confirms a name. A sentence that gives a call as an example does not.

- The `description` of the pack and the comment in `corrected-events.ts` also say that AWS does not fully confirm three of the new names (code-review F2).

## Cross-check

`aidlc cross-check` printed one gap: `tasks.md T1 → requirements.md: cites no criterion`. T1 only prepares the branch, so nothing was changed.
