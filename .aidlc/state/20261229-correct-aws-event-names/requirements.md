# Requirements: give the AWS links the event names that CloudTrail records

Source: `roadmap-item.md`.

The **pack** is `catalog/packs/aws.json`. It links recorded AWS events to attack techniques. An **event name** is the service and the call together, such as `logs:DeleteLogGroup`. The service is the first part of `eventSource` in the CloudTrail record, and the call is its `eventName`. The **TTC** is the Threat Technique Catalog for AWS, where the links come from.

## What happens today

Code was read in this branch at `2a99dfa`, which has every commit of `origin/main`.

- **Only the whole name matches, as the item says.** `eventKey` ignores letter case and blanks around the name, and nothing else (`catalog/load.ts:49`). A link with a wrong name is never found, and the answer is `noMapping` (`catalog/lookup.ts`, `lookUpEvent`).
- **The pack has 138 links for 130 events,** and the eight names of the item are in it.
- **There is a ninth wrong name,** which the item does not list: `s3:PutBucketLifecycleConfiguration`. CloudTrail records this call as `PutBucketLifecycle`. AWS says so, and the sample incident has two such records (`evidence/sample-incident/cloudtrail-mgmt.jsonl:44` and `:51`). So today the lookup fails for an event in our own sample.
- **The tests keep the wrong names.** `mapping-packs.test.ts` and `catalog-lookup.test.ts` in `tools/src/__tests__/` compare the pack and the answers with `fixtures/ttc-events.json`, a copy of the old links.

### The names checked so far

These nine were checked against AWS pages on 2027-01-01. The other 121 events have not been checked one by one. That is AC-1.

| In the pack | Correct | Source |
|---|---|---|
| `cloudwatch:DeleteLogGroup`, `cloudwatch:DeleteLogStream`, `cloudwatch:PutRetentionPolicy` | `logs:` with the same call | [CloudWatch Logs in CloudTrail][logs] lists the three calls, and its example record has `logs.amazonaws.com` |
| `cognito:ForgotPassword` | `cognito-idp:ForgotPassword` | [Cognito in CloudTrail][cognito] has a query for exactly this source and name |
| `cognito:SignUp` | `cognito-idp:SignUp` | The service is confirmed. The pages read name only `Signup_GET` and `Signup_POST`, for the hosted page. **Not confirmed:** that a direct call is recorded as `SignUp` |
| `sso-directory:CreatePermissionSet` | `sso:CreatePermissionSet` | [Identity Center in CloudTrail][sso] lists it under `sso.amazonaws.com` |
| `rds:CopySnapshot` | `rds:CopyDBSnapshot` | [RDS API][rds] has this call, and the guidance in `catalog/ttc.json` names it |
| `sts:SwitchRole` | `signin:SwitchRole` | The TTC itself uses this name for another technique. **Not confirmed by AWS:** the pages read do not name the event. A search found one third-party example of such a record |
| `s3:PutBucketLifecycleConfiguration` | `s3:PutBucketLifecycle` | [S3 in CloudTrail][s3]: "PutBucketLifecycleConfiguration is PutBucketLifecycle" |

[logs]: https://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/logging_cw_api_calls_cwl.html
[cognito]: https://docs.aws.amazon.com/cognito/latest/developerguide/amazon-cognito-info-in-cloudtrail.html
[sso]: https://docs.aws.amazon.com/singlesignon/latest/userguide/sso-info-in-cloudtrail.html
[rds]: https://docs.aws.amazon.com/AmazonRDS/latest/APIReference/API_CopyDBSnapshot.html
[s3]: https://docs.aws.amazon.com/AmazonS3/latest/userguide/cloudtrail-logging-s3-info.html

## User stories

- As an incident analyst, I want to look up an event as CloudTrail wrote it and get its technique, so that I do not read "no mapping" for an event that the pack covers.
- As a maintainer, I want a test that rejects the known wrong names and unknown services, so that a later copy of the TTC does not bring them back.

## Acceptance criteria

### The names

- AC-1: A committed record compares each of the 130 event names, service included, with AWS documentation. For each name it gives the source and one of three results: right, wrong (with the correct name), or not confirmed (with what was looked for). It counts each result. A name counts as right only when a source shows it as CloudTrail records it. That the API has such a call is not enough, as `s3:PutBucketLifecycleConfiguration` shows.
- AC-2: WHEN `catalog_lookup` gets the correct name of an event whose name was wrong, THE SYSTEM SHALL return the technique that the old name gave, with the same `idChanged`. This covers the nine names above and every other name that AC-1 finds wrong. For example, `logs:DeleteLogGroup` gives `T1685.002`.
- AC-3: `tools/src/__tests__/aws-pack-event-names.test.ts` fails when an event in the pack has a service that is not in a checked list, and when one of the corrected wrong names is in the pack again. The test shows both with made-up faulty entries.
- AC-4: The comparison in `mapping-packs.test.ts` still covers all 138 old links. It lists each corrected name by hand, old and new, and fails for any other difference. `fixtures/ttc-events.json` does not change.
- AC-6: The reason of each corrected link describes the event under its correct name. The reasons for `rds:CopyDBSnapshot` and for `signin:SwitchRole` with `T1199.A002` no longer explain a wrong name.

### The documents

- AC-5: `catalog/README.md` says that some event names differ from those of the TTC, why, and where the list of them is. It gives the right number of links and events. Its statements that the links are those of the snapshot, and that `reference` is the page that lists the event, are true for corrected links too. The `description` in the pack is also true.

### Unchanged behaviour

- AC-7: No link is added or removed: the pack still has 138, in the same order, each with the same technique, `formerTechnique` and `reference`.
- AC-8: Every event whose name was right or not confirmed gives the same techniques as before. The one exception is `signin:SwitchRole`, which now has two: `T1538` as before, and `T1199.A002` from the corrected link.
- AC-9: How events are matched, the tools and their arguments, `catalog/ttc.json`, the answer keys and the sample reports do not change. A stored reference result changes only where it lists an event whose name was corrected. None of the nine is in one.

AC-1 to AC-5 are those of the roadmap item. AC-6 is from its "Research", and AC-7 to AC-9 are its "Out of scope".

With the nine corrections the pack has 129 different events, because `sts:SwitchRole` becomes an event that is already there. AC-1 can change this number if it finds more.

These criteria replace part of `20261227-mapping-packs`: AC-4, AC-17 and AC-18 there ask for the old names, and AC-6 there for a page that lists the event. Its documents stay as they are, because they record what was true then.

## Decisions

Both are in `unattended-stops.md`, with how to switch.

- **The ninth name is in scope.** The item says "at least eight", and its success covers every event in the pack.
- **A name that cannot be confirmed stays, and the record says so.** It is changed only when there is a source for a better one. This also holds for an event that CloudTrail may not record at all, because removing links is not part of the item. `cognito-idp:SignUp` and `signin:SwitchRole` are corrected, because the old names are wrong in any case. The part that is not confirmed goes into the record.

## Texts that describe the names

`.aidlc/guidance/removing-a-feature.md` asks for this list.

| File | What happens to it |
|---|---|
| `catalog/packs/aws.json` | Changes: AC-2, AC-5, AC-6 |
| `catalog/README.md` | Changes: AC-5 |
| `tools/src/__tests__/mapping-packs.test.ts` | Changes: AC-4. It also checks 130 events |
| `tools/src/__tests__/catalog-lookup.test.ts` | Changes: it expects the old names |
| `tools/src/__tests__/catalog-list.test.ts` | Changes: it expects "138 links for 130 events" |
| `.aidlc/specs/technique-catalog.md` | Changes through the spec delta |
| `NOTICE`, `README.md`, `docs/ARCHITECTURE.md`, `docs/ocsf-aws-mapping.md`, `workflow/README.md` | Read in full in the implementation. What a search shows stays true: the links are from the TTC, and no wrong name is there |
| `workflow/guidance/aws.md` and the description of `catalog_lookup` in `tools/src/tools.ts` | Stay: they ask for the recorded event as `service:Call`, which works better after this change |
| `.aidlc/knowledge/` | No entry has a wrong name or a number of events. The implementation checks again |
| `catalog/ttc.json`, `evaluation/answer-keys/sample-incident.json`, `evaluation/samples/sample-incident-good.md` | Stay: AC-9. They mention `PutBucketLifecycleConfiguration`, which is the right name of the API call. The answer key accepts both names |
| `.aidlc/guidance/lessons.md`, finished instances and roadmap items | Stay: they record what was true at the time |

## Non-functional requirements

- **Security:** only data, tests and documents change. No permission, credential or input handling does.
- **Offline use:** the AWS pages are read once, by the person or agent who makes the record. Tests and the server make no network connection.
- **Dependencies:** no new package.
- **Accessibility:** not affected.

## Out of scope

- Linking more events, such as `Signup_POST` and `ForgotPassword_POST` of the hosted Cognito page.
- Deciding whether a link fits its technique.
- Changing how events are matched, or accepting two names for one event.
- Reporting the names to the authors of the TTC.

## Risks

- **A wrong name is replaced by another wrong one.** AC-1 asks for a source for each, and says what does not count as one.
- **A lookup by the name of the API call fails where CloudTrail uses another.** `s3:PutBucketLifecycleConfiguration` gives a technique today and will give `noMapping`, which says that this does not mean harmless. The tool asks for the recorded event. `catalog/README.md` names the difference (AC-5).
- **The pack differs from the page it refers to.** AC-5 explains it, and AC-3 stops a later copy from bringing the known names back.
- **`20261227-sigma-import` also changes `catalog/` and is not merged.** Whichever is merged second has to run the tests on the merged code.

## Open decisions

Nothing open.

## Spec delta

### MODIFIED technique-catalog: Link events to techniques in mapping packs
Base: 86db6de5

The links from events to techniques are in mapping packs in `catalog/`. A source has one pack, and can have a second one for its links from Sigma rules. Each entry has a source, an event match, a technique, a reason and a reference. An event is matched by its whole name, without regard to letter case. A new pack needs at most one line that registers it. The AWS pack holds the links of the Threat Technique Catalog for AWS, with current technique IDs. Where that catalog names an event differently from CloudTrail, the pack has the name that CloudTrail records. For three of these names, AWS does not fully confirm the new one, and the list of names says so. Names that could not be confirmed are listed as such. An entry from a Sigma rule also has the rule's ID, title, author and licence, and no lookup uses it until it is marked as reviewed.

### MODIFIED technique-catalog: Check every mapping pack
Base: 51182e76

`npm test` fails when an entry of any pack in `catalog/` names an unknown, revoked or deprecated technique, lacks a part, or repeats a link of its own or another pack. Only an entry from a Sigma rule that is not reviewed may lack its reason. The tests also fail when an entry from a Sigma rule states no licence, or `NOTICE` does not name its pack under the Detection Rule License 1.1. They also fail when an event of the AWS pack has a service that is not in the checked list, or a name that is known to be wrong. The checks of entries name the pack, the entry and the problem.

## Note on the spec delta, 2027-01-01

`20261227-sigma-import` changed both requirements after this document was written. The delta was brought up to their new text and revisions in the implementation (T1). The review added the sentence about the three names that AWS does not fully confirm. No criterion changed.
