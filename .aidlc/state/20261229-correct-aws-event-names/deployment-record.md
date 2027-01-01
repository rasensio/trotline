# Deployment record: give the AWS links the event names that CloudTrail records

CloudTrail is the AWS log of calls. The **pack** is `catalog/packs/aws.json`, which links recorded AWS events to attack techniques. The links come from the Threat Technique Catalog for AWS (TTC).

## Release plan

### What is released

- **Nine links have a corrected event name.** `catalog_lookup` now finds their techniques: `logs:DeleteLogGroup` gives `T1685.002`, where it gave no technique before. Two reasons that explained a wrong name are new.
- **A new page, `catalog/aws-event-names.md`,** compares all 130 names of the TTC with AWS pages: 58 are right, 9 were wrong, and 63 could not be confirmed. Those 63 stay as they were.
- **`npm test` refuses** an unknown service in the pack, and each of the nine wrong names.
- **`npm run catalog:suggest` writes the recorded names.** It no longer turns `logs` into `cloudwatch`, or `cognito-idp` into `cognito`.

The pack still has 138 links, now for 129 events. No tool, argument, matching rule or stored reference result changes. There is no new version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main` and run `npm run build`.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`, which has moved since the branch started, and run `npm test` again. A trial merge with `main` at `0d43caa` had no conflict, and all tests passed (`test-results.md`).
2. Open the pull request from `feat/20261229-correct-aws-event-names` to `main`.
3. Wait for "Build and test" on the pull request. It must pass. It is also the first run of this change on Linux.
4. Merge.
5. At the close-out, run `aidlc spec fold 20261229-correct-aws-event-names` and commit the result on `main`. It changes two requirements of `technique-catalog`.

### Known after the release

- **The nine old names give `noMapping`.** One of them, `s3:PutBucketLifecycleConfiguration`, is the real name of the API call. CloudTrail records it as `PutBucketLifecycle`, and `catalog/README.md` says so.
- **AWS does not fully confirm three corrected names:** `cognito-idp:SignUp`, `rds:CopyDBSnapshot` and `signin:SwitchRole`. The record says what is missing.
- **`signin:SwitchRole` now gives two techniques,** `T1199.A002` and `T1538`.

## Rollback

Revert the merge commit through a pull request, then run `npm run build`. The old names, and the lookups that fail because of them, are then back. If the spec was already folded, revert that commit too. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- "Build and test" passes on the merge commit.
- After `npm run build` on `main`, `npm run catalog:list -- --event logs:DeleteLogGroup` gives `T1685.002`.

There is nothing else to monitor: the server and the commands run only on the user's own machine.

## Checklist

| Check | State |
|---|---|
| Build and tests | passed on macOS with Node 24, `test-results.md`; see `code-review.md` for the final code |
| Linux with Node 22 | see `code-review.md`; "Build and test" on the pull request runs it |
| Dependencies pinned | done, by `package-lock.json`; unchanged here |
| Dependency audit | 0 vulnerabilities, `test-results.md` |
| Code review, security included | see `code-review.md` |
| Questions to a person | none open |
| Deferred tasks | none |

## Docs

- Updated during implementation: `catalog/README.md` and `catalog/aws-event-names.md` (new). No page in `docs/` needed a change: those that mention the pack say nothing about its event names.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
