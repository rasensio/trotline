# Requirements: find failed sign-ins with the errors-only filter

Source: `roadmap-item.md`.

`evidence_search` and `evidence_aggregate` have a filter, `errorsOnly`, that keeps only events that failed. Today it misses failed console sign-ins. This change makes it find them.

The events are held in OCSF (Open Cybersecurity Schema Framework, a vendor-neutral format for security events). In OCSF, `status_id` says how an event ended: Failure (2), Success (1) or Unknown (0).

## What happens today

Read in this branch at `80a21ba`; the counts come from the evidence files.

- **The filter reads the error code, not the status.** `matches` drops an event without an error code (`tools/src/backends/local-bundle.ts:78`).
- **The status already marks failed sign-ins.** An event is a Failure when it has an error code, or when it comes from `signin.amazonaws.com` and its `responseElements` holds the value `Failure` (`tools/src/aws/cloudtrail.ts:80-93`). A sign-in event that shows neither `Failure` nor `Success` is Unknown. So every event with an error code is also a Failure, and reading the status can only add events.
- **`demo-incident` holds 16 failed console sign-ins**, all with an error message and no error code: 14 by `vendor.support` and 2 by `sam.okafor`. It also holds 7 successful ones, and 5 events with an error code. The item's count is confirmed.
- **`sample-incident` holds no sign-in events**, and 21 events with an error code.
- **Two tests state today's answer:** `tools/src/__tests__/incomplete-records.test.ts:250` and `tools/src/__tests__/aws-answers.test.ts:156`. The item names only the first.
- **`s3_access_search` already filters by the status** (`tools/src/backends/local-bundle.ts:239`).

## User stories

- As an incident analyst, I want a search for failures to include failed sign-ins, so that I do not miss what is often the first sign of an attack.
- As the agent that searches for the analyst, I want the tool to say what `errorsOnly` finds, so that I do not read a missing error code as a success.

## Acceptance criteria

- AC-1: WHEN `evidence_search` or `evidence_aggregate` runs with `errorsOnly: true`, THE SYSTEM SHALL keep every event whose converted `status_id` is Failure (2), and no other event. For `demo-incident` without other filters, that is 21 events: the 16 failed console sign-ins and the 5 events with an error code.
- AC-2: WHEN `errorsOnly: true` runs on a sign-in event without an error code, THE SYSTEM SHALL leave it out if its result is `Success`, or if it shows no result.
- AC-3: The stored reference results are rewritten with `npm run reference:update`. Only results of queries that use `errorsOnly` change, and every added event is a failed sign-in. The deployment record lists the changed files.
- AC-4: The description of `errorsOnly` for `evidence_search` and `evidence_aggregate` says that it finds failed events, including failed sign-ins, and that a failed sign-in can have no `errorCode`.
- AC-5: `docs/ocsf-aws-mapping.md` says that `errorsOnly` reads `status_id`, and lists the changed answer with its reason. No sentence there still says that the filter reads `status_code` or misses failed sign-ins.
- AC-6: `tools/src/__tests__/incomplete-records.test.ts` and `tools/src/__tests__/aws-answers.test.ts` expect the failed sign-in without an error code to be found by `errorsOnly`.

### Unchanged behaviour

- AC-7: WHEN `errorsOnly: true` runs, THE SYSTEM SHALL still keep every event that has an error code, before `limit` cuts the answer of `evidence_search`. This includes a sign-in event with an error code, whatever its `responseElements` says.
- AC-8: WHEN `errorsOnly` is `false` or absent, THE SYSTEM SHALL answer as before.
- AC-9: The returned fields do not change. A failed sign-in without an error code is returned with `errorCode: null`, and its result is in `raw`.
- AC-10: No file under `evidence/` changes, `s3_access_search` answers as before, and `npm test` passes.

## Expected change in the stored results

One file should change: `evaluation/reference-results/demo-incident/evidence_aggregate/errors-only.json`, which gains `ConsoleLogin` with a count of 16. The other `errorsOnly` queries for CloudTrail cannot match these events:

| Query | Why it stays the same |
|---|---|
| `demo-incident`, `evidence_search`, `errors-only` | It also asks for `iam.amazonaws.com`. |
| `demo-incident`, `combined` in both tools | It also asks for the address `203.0.113.88`. The failed sign-ins came from two others. |
| `sample-incident`, all of them | The bundle has no sign-in events. |

So no stored `evidence_search` result shows the 16 sign-ins. The test for AC-1 has to check both tools itself. Any other changed file is a bug until it is explained.

## Roadmap criteria

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1 |
| AC-2 | AC-2, AC-7 |
| AC-3 | AC-3 |
| AC-4 | AC-4, AC-5, AC-6 |
| AC-5 | AC-10 |

AC-8 and AC-9 state what the item implies.

AC-7 keeps the promise of roadmap AC-2 only before `limit` is applied: the added sign-ins count towards the limit of `evidence_search`. See entry 9 in `unattended-stops.md`.

## Decisions

- **The changed answers are approved.** Rodrigo approved them, and the update of the stored results, on 2026-12-28 (`roadmap-item.md`, `## Decisions`).
- **The agent's instructions stay as they are.** They tell the agent to read success or failure from `errorCode`, which is wrong for these sign-ins. The item does not list them, so AC-4 puts the warning in the tool description. See entry 2 in `unattended-stops.md`.

## Non-functional requirements

- **Security:** no credential, permission, network use or sign-in code is touched. The change only affects which exported log records a search returns. Text in those records stays untrusted.
- **Performance:** the filter still reads one value per event.
- **Compatibility:** no parameter or returned field is added, renamed or removed. No dependency is added.

## Out of scope

- `errorsOnly` in `s3_access_search`.
- Any other difference listed in `docs/ocsf-aws-mapping.md`.
- How `status_id` is decided, and sign-in results that are recorded in other fields.
- `workflow/system-prompt.md`, `workflow/schemas/timeline.md` and `adapters/claude-code/prompt.md`, which name `errorCode` as the sign of a failed call.

## Risks

- **The agent reports a returned sign-in as a success because `errorCode` is `null`.** The tool description says that a failed sign-in can lack one (AC-4).
- **An update of the stored results hides an unintended change.** AC-3 limits which files may change, and the table above names the one that is expected.

Nothing open.

## Spec delta

### ADDED evidence-access: Find every failed CloudTrail event

With `errorsOnly: true`, `evidence_search` and `evidence_aggregate` keep the events whose OCSF `status_id` is Failure (2): every event with an error code, and every event from `signin.amazonaws.com` whose response says `Failure`, even without an error code. Successful sign-ins, and sign-in events that show no result, are left out unless they have an error code. A failed sign-in without an error code is returned with `errorCode: null`.
