# Requirements: today's answers for incomplete AWS records

Source: `roadmap-item.md`.

The next item, `20261227-aws-normalizers`, converts the AWS evidence to OCSF (Open Cybersecurity Schema Framework, a vendor-neutral format for security events). It proves that nothing changed by comparing answers with stored ones, but the sample evidence holds almost no incomplete records. This change adds a small **fixture**, a folder of made-up evidence that only tests read, and tests that state what the tools answer for it today. It changes no tool.

"The differences table" below is the table in `docs/ocsf-aws-mapping.md`, "Where results would differ from today" (`:542`).

## What happens today

Read in this branch at `551c714`, and confirmed by running the backend on made-up records, except for `errorsOnly` and findings, which were only read in the code:

- **No caller:** the principal is the text `unknown` (`tools/src/backends/local-bundle.ts:60`).
- **No name, region, service or source address:** each becomes an empty text (`normalize`, same file), and `evidence_aggregate` counts the event under an empty key.
- **No `readOnly`:** the event is returned for `mutatingOnly` `true` and `false` (`matches`, same file).
- **`errorsOnly` reads only the error code**, so a failure that is stated elsewhere in the event is not found.
- **`NODATA` and `SKIPDATA` flow records and S3 records without an address** keep the `-` from the log, and `sourceIP: "-"` finds them.
- **A flow record without a port** is searched as the text `null`, so `contains: "null"` finds it. The differences table does not say this.
- **An unreadable time:** the record is returned when no time filter is set, and left out when `since` or `until` is set (`tools/src/time-window.ts`, `inWindow`).
- **Findings** are sorted by score and then cut to `limit` in `tools/src/tools.ts`, not in the backend. A finding without a creation time has `createdAt: null`.

The item says that the sample bundles hold none of the incomplete CloudTrail and flow records. A count over both bundles confirms it. One record in the item's list does occur there: 135 of the 167 S3 records in `sample-incident` have no address. No stored query searches for them with `-`, so the stored results still do not protect that answer.

## User stories

- As a maintainer who builds the AWS normalizers, I want today's answers for incomplete records written as tests, so that the conversion cannot change one without a failure.
- As an incident analyst, I want an answer about an incomplete record to change only on purpose, so that I can rely on what the tool tells me.

## Acceptance criteria

### Fixture

- AC-1: A fixture bundle under `tools/src/__tests__/fixtures/` holds at least one of each record below. Apart from its gap, each record is complete, so that a test shows the effect of that gap alone.
  - CloudTrail: an event without a caller; one without a name, region, service and source address; one without `readOnly`; a failed `signin.amazonaws.com` event other than `ConsoleLogin`, without an error code; an IAM change marked `readOnly: true`.
  - Flow logs: a record with `NODATA`, one with `SKIPDATA`, and a complete one to port 443.
  - S3 access: a record without an address.
  - DNS: a record without a query name.
  - An unreadable time: one record in each of CloudTrail, DNS, flow and S3 access logs.
  - Findings: one without a creation time but with an update time; one with neither; and two pairs with different scores inside one GuardDuty level, one pair in Medium (4.0 to 6.9) and one in High (7.0 to 8.9).
- AC-2: The fixture holds fictional identifiers only: documentation address ranges, example domains and account IDs, and no credential.

### Today's answers

`tools/src/__tests__/incomplete-records.test.ts` states each answer below, as the tools return it.

- AC-3: WHEN `evidence_search` or `evidence_aggregate` runs with `principal` or `contains` set to `unknown`, THE SYSTEM SHALL find the event without a caller. WHEN `evidence_aggregate` groups by `principal`, THE SYSTEM SHALL count it under `unknown`.
- AC-4: WHEN `evidence_aggregate` groups by `eventName`, `region`, `eventSource` or `sourceIP`, THE SYSTEM SHALL count the event without those values under an empty key.
- AC-5: WHEN `evidence_search` or `evidence_aggregate` runs with `mutatingOnly` `true`, and again with `false`, THE SYSTEM SHALL include the event without `readOnly` both times.
- AC-6: WHEN `evidence_search` or `evidence_aggregate` runs with `errorsOnly: true`, THE SYSTEM SHALL leave out the failed sign-in event that has no error code.
- AC-7: WHEN `evidence_search` or `evidence_aggregate` runs with `mutatingOnly: true`, THE SYSTEM SHALL leave out the IAM change marked `readOnly: true`. With `false`, it includes it.
- AC-8: WHEN `network_search` or `s3_access_search` runs with `sourceIP: "-"`, THE SYSTEM SHALL return the records without an address: `NODATA` and `SKIPDATA` flow records, and the S3 record.
- AC-9: WHEN a tool runs with `contains`, THE SYSTEM SHALL treat a missing value as it does today:
  - `-` finds the flow and S3 records whose missing values are `-`.
  - `null` finds the flow records without a port.
  - A text that spans two joined values finds the record, including across a missing one. This is tested for `evidence_search`, `evidence_aggregate`, `list_findings`, `network_search` and `s3_access_search`.
  - `not provided by source` finds no record in any of the six tools the differences table names for `contains`, nor as `principal`.
- AC-10: WHEN `network_search` runs with `contains: "44"`, THE SYSTEM SHALL find the record to port 443.
- AC-11: WHEN `list_findings` runs, THE SYSTEM SHALL return both findings without a creation time, with `createdAt` `null`.
- AC-12: WHEN `list_findings` runs with a `limit` that falls between two findings of one level, THE SYSTEM SHALL return the one with the higher score. WHEN `minSeverity` lies between two scores of one level, THE SYSTEM SHALL return only the higher one.
- AC-13: WHEN `evidence_search`, `evidence_aggregate`, `dns_search`, `network_search` or `s3_access_search` runs with no time filter, THE SYSTEM SHALL include the record with an unreadable time. With `since` or `until`, it leaves it out.

### Unchanged behaviour

- AC-14: The stored reference results of both sample bundles still match. No file under `evidence/` or `evaluation/reference-results/` changes, and no file under `tools/src/` outside `tools/src/__tests__/` changes.

## Coverage

Every row of the differences table has a criterion:

| Row | Criterion |
|---|---|
| `errorsOnly` | AC-6. The stored results already show the failed console sign-ins. |
| `mutatingOnly` | AC-5, AC-7 |
| `principal` | AC-3, AC-9 |
| `evidence_aggregate`: `eventName`, `region`, `eventSource` | AC-4 |
| `evidence_aggregate`: `sourceIP` | AC-4 |
| `sourceIP` in S3 access and flow logs | AC-8 |
| `contains` | AC-3, AC-9 |
| `list_findings`: `limit` | AC-12 |
| `list_findings`: `createdAt` | AC-11 |
| `list_findings`: `minSeverity` | AC-12 |
| `network_search`: `contains` | AC-10 |
| Unreadable time | AC-13 |

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1, AC-2 |
| AC-2 | AC-3 to AC-5, AC-8 to AC-13 |
| AC-3 | AC-1, AC-6, AC-7 |
| AC-4 | AC-14 |

## Decisions

- **"Cannot show" means that no stored result shows it.** Some differences, such as part of a port number, could be seen in the sample bundles, but no stored query looks. They get a test too. See entry 2 in `unattended-stops.md`.
- **The answer for a missing port is recorded although the differences table does not list it.** It is part of `contains` in `network_search`, which the table does list. See entry 3 in `unattended-stops.md`.

## Non-functional requirements

- **Not a promise:** the test file says at its top that it records today's answers, not the right ones. A later change may alter an answer when `docs/ocsf-aws-mapping.md` lists the difference with its reason, and then updates the test.
- **Clear failures:** a failing test names the kind of record and the filter or grouping mode.
- **Tests that can fail:** the testing phase breaks each fallback in the code on purpose, in a temporary copy, and checks that a test fails.
- **Security:** no credential, network use or access is added. Text in the fixture is plain test data and contains no instructions.
- **Compatibility:** build and tests pass on Linux with Node 22 and on macOS. No dependency is added.

## Out of scope

- Converting records, and deciding which differences are acceptable (`20261227-aws-normalizers`).
- Counting unreadable records (`20261227-evidence-honesty`).
- Correcting any odd answer found here, and changing `docs/ocsf-aws-mapping.md`. The missing port should reach `20261227-aws-normalizers` through this instance's retrospective, and so should the eight answers in `design.md` for events built by the test file, which the document does not list either.
- Adding queries to the stored reference results.

## Risks

- **An odd answer is taken for a required one.** The note at the top of the test file says otherwise.
- **A record has a second gap, and a test passes because of it.** AC-1 allows one gap per record, and the deliberate breakages check it.

Nothing open.

## Spec delta

### ADDED reference-results: Detect changed answers for incomplete records

`npm test` checks what the tools answer for a small bundle of made-up incomplete and unusual AWS records, such as an event without a caller or a flow record with the status `NODATA`. It covers every difference listed in `docs/ocsf-aws-mapping.md`, "Where results would differ from today", that the stored results do not show. The tests record the current answers and do not say that they are the right ones.
