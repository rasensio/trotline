# Design: today's answers for incomplete AWS records

Source: `requirements.md`.

## Summary

One new folder of made-up evidence, `tools/src/__tests__/fixtures/incomplete-bundle/`, and one new test file, `tools/src/__tests__/incomplete-records.test.ts`. No tool, sample bundle, stored result or document changes.

## Existing files this builds on

| What exists | What happens to it |
|---|---|
| `tools/src/backends/local-bundle.ts`, `tools/src/tools.ts`, `tools/src/time-window.ts` | Unchanged. They give the answers that the tests record. |
| `tools/src/__tests__/fixtures/mini-bundle/` | Unchanged. The new folder follows its layout. Its records are not extended, because `local-bundle.test.ts` counts them. |
| `connect` in `evaluation/reference-results.ts` | Unchanged. It is the model for calling the tools through a client in the same process. It accepts only the two bundles under `evidence/`, so the new test has its own short version. |
| `evaluation/__tests__/reference-results.test.ts` | Unchanged. It already checks the stored results (AC-14). |
| `vitest.config.ts` | Unchanged. It already includes the new test file. |

## Components

### 1. The fixture (AC-1, AC-2)

New. Five files: `cloudtrail-mgmt.jsonl`, `flow-logs.jsonl`, `s3-access.jsonl`, `dns-queries.jsonl` and `findings.json`.

Each record has an ID that says what is unusual about it, so a failing test names the kind of record. Records of one source have the same values except for the ID, the gap and what the tables below give.

**CloudTrail**, `eventID`. Every event has its own event name, so that grouping by name shows which events were counted. The caller is `user/alex`, the address `198.51.100.10`, the region `us-east-1`.

| ID | Event | `readOnly` | Unusual |
|---|---|---|---|
| `complete-read` | `iam` `ListUsers` | true | Nothing |
| `complete-failed-change` | `iam` `CreateAccessKey` | false | Nothing. It has the error code `AccessDenied`, so `errorsOnly` has something to find. |
| `no-caller` | `s3` `ListBuckets` | true | No `userIdentity` |
| `no-name-region-service-address` | none | false | No `eventName`, `awsRegion`, `eventSource` or `sourceIPAddress`. The caller is `user/robin`, so one text can find this event alone. |
| `no-readonly` | `ec2` `DescribeInstances` | none | No `readOnly` |
| `failed-signin-no-error-code` | `signin` `CheckMfa` | false | An `errorMessage` and `"CheckMfa": "Failure"` in `responseElements`, but no `errorCode` |
| `iam-change-marked-readonly` | `iam` `AttachUserPolicy` | true | A change marked as a read |
| `unreadable-time` | `cloudtrail` `StopLogging` | false | `eventTime` is `not-a-time` |

**Flow logs**, `interface-id`. From `192.0.2.10` to `203.0.113.20`.

| ID | Destination port | Unusual |
|---|---|---|
| `eni-complete` | 443 | Nothing |
| `eni-nodata`, `eni-skipdata` | `-` | The status `NODATA` or `SKIPDATA`. AWS then writes `-` for the addresses, ports, protocol, packets, bytes and action, so these count as one gap. |
| `eni-unreadable-time` | 22 | `start` is `not-a-time` |

**S3 access**, `request_id`. Bucket `examplebucket`, key `report.csv`. Neither has a hyphen, so `contains: "-"` can find only a missing value.

| ID | Unusual |
|---|---|
| `complete` | Nothing |
| `no-address` | `remote_ip` is `-` |
| `no-key` | `key` is `-`, as in a request to list a bucket (`REST.GET.BUCKET`). `object_size` is `-` for the same reason. |
| `unreadable-time` | `time` is `not-a-time` |

**DNS**, `srcids.instance`: `i-complete`; `i-no-name`, without `query_name`; `i-unreadable-time`, with `query_timestamp` `not-a-time`.

**Findings**, `Id`, in this file order. Within each level the lower score comes first, so sorting by level alone would give another answer.

| ID | Score | Unusual |
|---|---|---|
| `medium-lower`, `medium-higher` | 4.5, 6.5 | Nothing |
| `high-lower`, `high-higher` | 7.2, 8.5 | Nothing |
| `no-created` | 3 | No `CreatedAt`, but an `UpdatedAt` |
| `no-created-no-updated` | 2 | Neither time |
| `no-title` | 1 | No `Title` |

`no-key` and `no-title` are not in the list in AC-1, which says "at least". AC-9 needs them: `s3_access_search` does not search the address, and nothing else in a finding shows a text that spans a missing value.

**Fictional values.** Only the documentation address ranges, `example.com`, the account `111122223333`, and `AKIAEXAMPLE` as access key ID, which is too short to be a real one. There is no secret.

### 2. The test file (AC-1 to AC-13)

New. The note at its top says that it records today's answers, not the right ones, and when an answer may be changed: when `docs/ocsf-aws-mapping.md` lists the difference with its reason.

```ts
type Args = Record<string, unknown>;

/** Call a tool as a client does and return the parsed answer. An error fails the test. */
function call(tool: string, args: Args): Promise<any>;

/** The IDs of the returned records, in the order of the answer. */
function ids(tool: string, args: Args): Promise<string[]>;

/** evidence_aggregate as { key: count }. */
function groups(mode: string, args?: Args): Promise<Record<string, number>>;
```

- **One place knows where the IDs are.** `ids` reads them from `raw` in the answer. If the conversion moves them, only this function changes, and the expected answers stay.
- **Whole answers are compared.** A test names every record it expects, not only the unusual one. A filter that returns too much then fails too.
- **Both CloudTrail tools are tested with one table.** For each filter, `evidence_search` must return the expected events, and `evidence_aggregate` with mode `eventName` must count exactly their names.
- **Test names** hold `20261228-incomplete-record-answers/AC-<n>`, the tool and the filter or grouping mode.

The fixture is checked too:

- **AC-1:** the list of IDs in each file is as above. For each record, the fields that are absent or `-` are compared with those of the complete record of its source, and the difference must be exactly the gap given above. An unreadable time must fail `Date.parse`; every other time must be readable.
- **AC-2:** every IPv4 address is in a documentation range, every 12-digit number is `111122223333`, every domain outside `amazonaws.com` is `example.com`, and the only access key ID is `AKIAEXAMPLE`.

## Interfaces and data flow

1. The test starts the MCP server and a client in the same process, with a `LocalBundleBackend` on the fixture folder. There is no network and no other process.
2. A call goes through the input check, the tool in `tools.ts` and the backend.
3. The test reads the JSON text of the answer and compares it with the expected IDs or counts.

Nothing is stored and no public interface changes.

## Today's answers

Run against the current code while designing, with a trial version of this fixture in a temporary copy.

| Criterion | Call | Answer |
|---|---|---|
| AC-3 | `principal` or `contains` `unknown` | `no-caller` |
| AC-3 | group by `principal` | alex 6, robin 1, `unknown` 1 |
| AC-4 | group by `eventName`, `region`, `eventSource`, `sourceIP` | the empty key has 1 in each |
| AC-5, AC-7 | `mutatingOnly: true` | `complete-failed-change`, `no-name-region-service-address`, `no-readonly`, `failed-signin-no-error-code`, `unreadable-time` |
| AC-5, AC-7 | `mutatingOnly: false` | `complete-read`, `no-caller`, `no-readonly`, `iam-change-marked-readonly` |
| AC-6 | `errorsOnly: true` | `complete-failed-change` |
| AC-8 | `sourceIP: "-"` | flow: `eni-nodata`, `eni-skipdata`; S3: `no-address` |
| AC-9 | `contains: "-"` | flow: `eni-nodata`, `eni-skipdata`; S3: `no-key` |
| AC-9 | `network_search`, `contains: "null"` | `eni-nodata`, `eni-skipdata` |
| AC-9 | `not provided by source` as `contains` in six tools, and as `principal` | nothing |
| AC-10 | `network_search`, `contains: "44"` | `eni-complete` |
| AC-11 | `list_findings` | all seven; `createdAt` is `null` for `no-created` and `no-created-no-updated` only |
| AC-12 | `limit: 1`; `limit: 3` | `high-higher`; then also `high-lower`, `medium-higher` |
| AC-12 | `minSeverity: 5.5`; `minSeverity: 8` | `high-higher`, `high-lower`, `medium-higher`; `high-higher` |
| AC-13 | no time filter; `since: 2026-08-01`; `until: 2026-08-31` | every record; every record except the one with an unreadable time, for both |
| AC-9 | `dns_search`, `contains: "example.com"` | `i-complete`, `i-unreadable-time`; `i-no-name` has `queryName` `""` |

Events built by the test file itself, in a temporary folder (added in testing and review). The differences table lists none of these answers:

| Event | Answer of `evidence_search` |
|---|---|
| The caller has only `userName`, a session issuer with `arn` or `userName`, `principalId`, or `type` | `principal` is that value |
| No `eventTime`; no `userAgent` | an empty text |
| No `eventCategory` | `Management` |

Text that spans two values (AC-9):

| Tool | Across present values | Across a missing value |
|---|---|---|
| `evidence_search`, `evidence_aggregate` | `listusers arn:aws` finds `complete-read` | `listbuckets unknown example-agent` finds `no-caller`. ` arn:aws:iam::111122223333:user/robin`, with a space first, finds `no-name-region-service-address`; this shows only that the separator stays. The caller's ARN, two spaces and `198.51.100.10` find an event without a user agent, so the missing value is empty. |
| `list_findings` | `portscan example title` finds all but `no-title` | `portscan  example`, with two spaces, finds `no-title` |
| `network_search` | `203.0.113.20 443` finds `eni-complete` | `- - null` finds `eni-nodata`, `eni-skipdata` |
| `s3_access_search` | `examplebucket report.csv rest` finds all but `no-key` | `examplebucket - rest` finds `no-key` |

## Design decisions

- **Call the tools through a client, not the backend directly.** Sorting and cutting findings happens in `tools.ts`, and the conversion may move other work there. Calling the backend, as `local-bundle.test.ts` does, would miss that.
- **Write the expected answers in the test, not in stored result files.** Each one stands beside the filter it belongs to and shows its reason. Stored files, as in `evaluation/reference-results/`, suit large bundles; here they would hide which part of an answer matters.
- **Keep a separate bundle.** Adding records to `mini-bundle` would change the counts in existing tests.
- **Use telling IDs instead of realistic ones.** A failure then says `no-caller` instead of a random ID. The backend does not read the form of an ID.

No decision here is project-wide, so none goes to a decision register.

## Non-functional requirements

- **Clear failures:** the IDs name the record, and the test name names the tool and filter.
- **Tests that can fail:** the testing phase changes one thing at a time in a temporary copy and expects a failure. The changes: each fallback in `principalOf` and `normalize`; both `mutatingOnly` lines; `errorsOnly`; the text joined for `contains` in each of the five tools that search several values; the `-` in the addresses and key; the `null` port; the port as text; the order, `limit`, `minSeverity` and `createdAt` of findings; and `inWindow` with and without a time filter.
- **Security:** no credential, sign-in, network use or infrastructure, so no security confirmation is needed. The fixture text contains no instructions.
- **Accessibility:** there is no user interface.
- **Compatibility:** paths are built from the test file's own location, and no dependency is added. It works on Linux and macOS.

## Risks

- **A test passes because of a second gap.** The AC-1 test compares the gaps of every record with the table above.
- **An odd answer is taken for a required one.** The note at the top of the test file says otherwise.
- **The conversion reports the records with an unreadable time differently and these tests fail.** That is their purpose. The differences table already lists the case, so that item updates the tests on purpose.

AC-14 is checked in two ways: `npm test` compares the stored results, and the last task confirms with `git diff` that only the new fixture and test file differ outside `.aidlc/`.

No architecture diagram: no service, store, data flow or boundary changes.

Nothing open.
