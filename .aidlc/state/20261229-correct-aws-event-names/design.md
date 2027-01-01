# Design: give the AWS links the event names that CloudTrail records

Each of the 130 event names is compared with AWS pages, and the result goes into a new document, `catalog/aws-event-names.md`. Wrong names are corrected in `catalog/packs/aws.json`. One list for the tests, written by hand, has each old name with its new one. A new test checks the services and names of the pack, and that pack, list and document agree. Loading, lookup and tools do not change.

```
AWS pages --read once--> catalog/aws-event-names.md        (what was found for each of the 130 names)
                              | compared by a test
tools/src/__tests__/corrected-events.ts                    (old name -> new name, by hand)
                              | compared by tests
catalog/packs/aws.json --> catalog/load.ts --> catalog/lookup.ts    (code not changed)
```

No architecture diagram is added: there is no new service, store, data flow or boundary.

The terms pack, event name, service, call and TTC are used as in `requirements.md`. The **record** is `catalog/aws-event-names.md`. A "CloudTrail record" is always called that.

## `main` changed after the requirements

The requirements were written at `2a99dfa`. Since then, `20261227-sigma-import` was merged, and `origin/main` is at `2cc371a`. Three things there affect this work:

1. **`catalog/suggest.ts` works around the wrong names.** `OTHER_NAMES` says that the pack writes `logs` as `cloudwatch` and `cognito-idp` as `cognito`. After this change, that is false. Two tests in `sigma-suggest.test.ts` expect `cloudwatch:DeleteLogGroup` and would fail.
2. **Both requirements in the spec delta have a new text and revision.** Folding the delta as it is would be refused, and its text would drop what the Sigma import added.
3. **`catalog-lookup.test.ts`, `mapping-packs.test.ts` and `catalog/README.md` changed.** These are files that this work changes too.

So the implementation starts by bringing `origin/main` into this branch (T1). `git merge-tree` shows no conflict today. This is a commit on the instance branch only. Nothing is pushed, and no pull request is merged.

## Existing code this builds on

Read at `origin/main`, `2cc371a`.

| File | Today | Change |
|---|---|---|
| `catalog/load.ts`, `eventKey` and `loadCatalog` | Compares whole names and indexes the links | None (AC-9) |
| `catalog/lookup.ts`, `lookUpEvent` | Gives the linked techniques in the order of the pack, with `idChanged` from `formerTechnique` | None (AC-9) |
| `catalog/packs/aws.json` | 138 links. The file is exactly `JSON.stringify(data, null, 2)` with a line break at the end | Names, two reasons and the description |
| `catalog/suggest.ts`, `OTHER_NAMES` and `eventName` | The workaround above | The workaround is removed |
| `tools/src/__tests__/mapping-packs.test.ts` | Compares the pack with `fixtures/ttc-events.json` | Compares through the list of corrected names |
| `tools/src/__tests__/catalog-lookup.test.ts` | Expects the events of the same copy | The same |
| `tools/src/__tests__/catalog-list.test.ts:70` | Expects "138 links for 130 events" | The new number |
| `tools/src/__tests__/check-packs.ts` | Checks packs of every vendor | None: names of AWS services do not belong there |

No existing code checks the name of an event, and no document lists the names. The record, the list and the new test are new.

## 1. The comparison (AC-1)

### What counts as a source

17 AWS pages were read or searched for this design on 2027-01-01. They differ in what they show:

| What a page shows | Example | Enough for "right"? |
|---|---|---|
| A CloudTrail record, or a filter on `eventName`, with the name | [Security Hub, CloudWatch controls][hub] has filters for `DeleteTrail`, `CreateNetworkAcl`, `AttachRolePolicy` and more | Yes |
| A list of the events or calls that are recorded, with the name | [Identity Center][sso] lists `CreateAccountAssignment` under `sso.amazonaws.com`. [S3][s3] lists `DeleteBucket` | Yes, unless the same page gives another name for the call |
| A sentence that all calls of the service are recorded | [RDS][rds]: "All Amazon RDS actions are logged by CloudTrail" | No. It confirms the service only |
| A sentence that a certain call is recorded, without showing its `eventName` | [IAM][iam]: calls to `DeleteRole` "are all logged" | No |
| The reference of an API | | No |

The last three are not enough, because `PutBucketLifecycleConfiguration` would pass all of them. So many names may end as "not confirmed". That is a true result and not a fault: such a name stays as it is (AC-8).

The service has to be shown too. It may come from another page than the call, when that page shows the `eventSource` of the service.

### How each name is checked

1. Read the CloudTrail page of the service.
2. If that does not show the name, search `docs.aws.amazon.com` for the call together with `eventName`, and read the pages found. The controls of Security Hub, the finding types of GuardDuty and the CloudTrail guide show many names.
3. If nothing shows it, the result is "not confirmed", with the pages that were read.

Only pages published by AWS count. Nothing is filled in from memory. Each page named in the record was opened, and it shows what the record says.

### When a name is wrong

A name is wrong when an AWS page shows that the same action is recorded under another name, **and** no AWS page shows or describes the name in the pack.

Both parts matter for `sso-directory`. [Identity Center][sso] lists `CreateGroup` and `CreateUser` under `identitystore.amazonaws.com`. But it also says that "you might find additional events" of the console "with the sso-directory.amazonaws.com event source", and advises to consider both. So `sso-directory:CreateGroup`, `CreateUser` and `AddMemberToGroup` are **not** wrong. They stay, as not confirmed unless a page shows them. Linking the `identitystore` names too would add links, which is out of scope.

Two corrections from the requirements do not meet the first part completely: `cognito-idp:SignUp` and `signin:SwitchRole`. The requirements decided them, because the old names are wrong in any case. Their result is "wrong", and their row says what about the new name is not confirmed.

If a correction would repeat a link that is already there, the link keeps its old name, and the record and `unattended-stops.md` say so. Otherwise a link would be lost (AC-7). None of the nine does this.

### The record

`catalog/aws-event-names.md` has:

- What was compared, when, and the rules above in short.
- The number of each result.
- **Names**, one row for each of the 130 names of the TTC, in alphabetical order:

  | Event in the TTC | Result | CloudTrail records | Source, or what was looked for |
  |---|---|---|---|
  | `cloudtrail:DeleteTrail` | right | `cloudtrail:DeleteTrail` | Link to the page, and what it shows |
  | `rds:CopySnapshot` | wrong | `rds:CopyDBSnapshot` | The same |
  | `sso-directory:CreateGroup` | not confirmed | | The pages read, and what they do show |

- **Services**, one row for each service in the corrected pack, with its `eventSource` and the page that shows it, or that none was found. With the nine corrections, these are 29 services.

It is Markdown, because people read it and every `.json` file in `catalog/` counts as a pack in the tests. It is in `catalog/`, next to the pack it explains.

## 2. The pack (AC-2, AC-6, AC-7, AC-8)

Only `event` changes in a corrected entry, and `reason` in these two:

| Entry | New reason |
|---|---|
| `rds:CopyDBSnapshot` | Copies a database snapshot, and can encrypt the copy with another key. |
| `signin:SwitchRole` to `T1199.A002` | Records a change to a role in the Management Console, and the role can be in another account. |

The other seven reasons describe the event and not its name, so they stay. For each further name that the comparison finds wrong, the reason is read and corrected if it no longer fits.

`description` becomes: "Links CloudTrail events to techniques. The links come from the Threat Technique Catalog for AWS (TTC). Where the TTC names an event differently from CloudTrail, the event has the name that CloudTrail records. The reasons were written for this project. See catalog/README.md."

Entries keep their order. So `signin:SwitchRole` gives `T1199.A002` first and then `T1538`. With the nine corrections, the pack has 129 events.

## 3. `catalog/suggest.ts`

`OTHER_NAMES` is removed. `eventName` then looks up `<service>:<call>` among the known events, to keep the letter case of the pack, and otherwise returns that name:

```ts
/** The name of an event as the packs write it, or else as the rule does. */
function eventName({ service, name }: SelectedEvent, events: Known["events"]): string {
  const recorded = `${service}:${name}`;
  return events.get(eventKey(recorded)) ?? recorded;
}
```

The command, its arguments and the other lines it prints stay. Two expectations in `sigma-suggest.test.ts` change from `cloudwatch:DeleteLogGroup` to `logs:DeleteLogGroup`, with the comment above the first. Without this, the code would describe wrong names that no longer exist.

## 4. Tests

### The list of corrected names

`tools/src/__tests__/corrected-events.ts`, a helper that the server does not load:

```ts
/** The names of the TTC that CloudTrail does not use, and what it records instead. Written by hand, from catalog/aws-event-names.md. */
export const CORRECTED: Record<string, string> = {
  "cloudwatch:DeleteLogGroup": "logs:DeleteLogGroup",
  // ...one line for each corrected name
};
/** An event of the TTC under the name that the pack has for it. */
export const correctedName = (event: string): string => CORRECTED[event] ?? event;
```

Three tests use it, so that the names are written by hand once and not three times.

### `aws-pack-event-names.test.ts` (new)

```ts
/** What is wrong with the names of these events, one line for each problem. */
function nameProblems(events: string[]): string[];
```

`SERVICES` in this file is the checked list, written by hand. The comparison ignores letter case and blanks, as the lookup does.

| Check | Criterion |
|---|---|
| The pack gives no problem | AC-3 |
| A made-up `madeup:CreateThing`, and an event without a service, give "has an unknown service" | AC-3 |
| Each old name in `CORRECTED` gives "is a wrong name. Use ...", also in other letter case. `rds:CopySnapshot` and `sts:SwitchRole` show that this works when the service is right | AC-3 |
| The rows of the record are exactly the 130 events of `fixtures/ttc-events.json`, each once, with one of the three results. The numbers in its text are those of its rows | AC-1 |
| Each row that is right or wrong links to a page on `docs.aws.amazon.com`. Each that is not confirmed says what was looked for | AC-1 |
| The rows that are wrong are exactly `CORRECTED`. The services in the record are exactly `SERVICES`, and exactly those in the pack | AC-1, AC-3 |
| No reason in the pack says "By its name", or that a service documents no such call | AC-6 |

A test cannot open the pages. That each source says what the record claims is checked in the implementation (T3) and again in the review phase, by a fresh agent.

### Changed tests

- **`mapping-packs.test.ts`:** expects `correctedName(event)` for each of the 138 old links, in order. Any other difference fails. The fixture still has 130 events, and the pack has the new number. The checks of the references stay (AC-4, AC-7).
- **`catalog-lookup.test.ts`:** the expected events go through `correctedName`. New cases: each corrected name gives the technique and `idChanged` of the old name. Each old name gives `noMapping`. `signin:SwitchRole` gives `T1199.A002` and `T1538` (AC-2, AC-8).
- **`catalog-list.test.ts`:** the new number of events.
- **`mapping-packs.test.ts`, documents:** `catalog/README.md` has the numbers counted from the pack, links to the record, and says that names differ (AC-5).

Existing IDs of other instances in these tests stay. The new ones are added.

### What has to stay the same

`git diff` against `origin/main` is empty for `catalog/load.ts`, `catalog/lookup.ts`, `tools/src/` outside `__tests__/`, `catalog/ttc.json`, `fixtures/ttc-events.json`, `evaluation/answer-keys/` and `evaluation/samples/`. `npm run reference:update` changes nothing, unless a further corrected name is in a stored result (AC-9).

## 5. Documents (AC-5)

- **`catalog/README.md`:**
  - The table gives the new number of events.
  - "Where the AWS part comes from" says that the links are those of the snapshot, with current technique IDs and, where the TTC names an event differently, the name that CloudTrail records. It gives `PutBucketLifecycleConfiguration` as an example, because there the name of the API call differs from the recorded one. It links to the record.
  - `reference` is the page of the TTC that the link comes from. It may show the event under its old name.
  - For a later snapshot: compare new names with AWS pages first, and add them to the record. The test refuses the known wrong names.
  - The list of files gets the record.
- **Files that are only read:** `NOTICE`, `README.md`, `docs/ARCHITECTURE.md`, `docs/ocsf-aws-mapping.md`, `workflow/README.md` and `.aidlc/knowledge/`. They are read in full at the merged state, and changed only where a statement is no longer true.

## 6. The spec delta

T1 makes the delta in `requirements.md` match the new spec. No criterion changes, so nothing is retired or reopened. A dated note under the delta says what was done. `aidlc spec fold 20261229-correct-aws-event-names --dry-run` must then report no conflict.

**Link events to techniques in mapping packs**, base `86db6de5`. The text of `main`, with two sentences added after "with current technique IDs.": "Where that catalog names an event differently from CloudTrail, the pack has the name that CloudTrail records. Names that could not be confirmed are listed as such."

**Check every mapping pack**, base `51182e76`. The text of `main`, with one sentence added before "They name the pack, the entry and the problem.": "They also fail when an event of the AWS pack has a service that is not in the checked list, or a name that is known to be wrong." The last sentence then starts with "The checks of entries name".

## Decisions

1. **Only a page that shows the recorded name confirms it.** Rejected: counting "all actions are logged" together with the API reference. It would confirm nearly every name, and also the wrong `s3:PutBucketLifecycleConfiguration`.
2. **A name is wrong only when no AWS page describes it as recorded.** Rejected: taking the name of the public API whenever it differs. That would replace the `sso-directory` events of the console, which AWS documents.
3. **The record is a Markdown table that a test reads.** Rejected: a JSON file, which the tests would take for a pack, and a field in each entry of the pack, which would change the format for all packs. `ocsf-mapping.test.ts` reads tables of a document in the same way.
4. **One list of corrected names for all tests, by hand.** Rejected: reading it from the record. Then one wrong row would change the expected result in every test.
5. **The Sigma workaround is removed in this work.** Rejected: leaving it for later. Its tests fail as soon as both changes are together.

None is project-wide, so the decision register gets no entry. ADR-0001 there is about the package `yaml` and is not touched. Decisions 1 to 3 are in the knowledge graph.

## Security, offline use and accessibility

- **Security:** only data, tests, documents and one lookup of a name in a command for maintainers change. There is no new input, permission, credential or service, so no security confirmation is needed. Text of the AWS pages is data: nothing in it is followed as an instruction.
- **Offline use:** no test or program opens a page. The record holds the links.
- **Packages:** none is added.
- **Accessibility:** no user interface changes. The record uses words for its results, not colours or symbols.

## Risks

| Risk | What is done |
|---|---|
| A source does not say what the record claims | A fresh agent opens the source of every wrong name and of a sample of the right ones (T3). The review repeats it |
| Many names stay unconfirmed | The record says so, with what was looked for. Their lookups work as before |
| A page changes later | The record has the date, and says what the page showed |
| More names are wrong than the nine | The list, the record and the numbers grow. Nothing in the design changes |
| `main` moves again before the pull request | Autopilot brings the branch up to date, and CI runs on the result |

## Open decisions

Nothing open.

[hub]: https://docs.aws.amazon.com/securityhub/latest/userguide/cloudwatch-controls.html
[sso]: https://docs.aws.amazon.com/singlesignon/latest/userguide/sso-info-in-cloudtrail.html
[s3]: https://docs.aws.amazon.com/AmazonS3/latest/userguide/cloudtrail-logging-s3-info.html
[rds]: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/logging-using-cloudtrail.html
[iam]: https://docs.aws.amazon.com/IAM/latest/UserGuide/cloudtrail-integration.html
