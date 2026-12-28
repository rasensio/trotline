# Design: find failed sign-ins with the errors-only filter

Source: `requirements.md`.

"The mapping document" is `docs/ocsf-aws-mapping.md`.

## Summary

One condition changes: for `evidence_search` and `evidence_aggregate`, `errorsOnly` checks whether the event's `status_id` is Failure (2), instead of whether it has an error code. The rest is the text that describes the filter, the tests and one stored result.

## Existing code this builds on

| What exists | What happens to it |
|---|---|
| `matches` in `tools/src/backends/local-bundle.ts:78` | Its `errorsOnly` line changes. Both tools use this function, so one change covers both. |
| `isFailure` in `tools/src/backends/event-values.ts` | Used unchanged. It is true when `status_id` is 2. `s3_access_search` already filters with it. |
| `errorCodeOf` in the same file | Unchanged. `aws-shape.ts` still uses it to return `errorCode`. Only its import in `local-bundle.ts` goes. |
| `readStatus` in `tools/src/aws/cloudtrail.ts:80` | Unchanged. It already marks failed sign-ins as Failure, and every event with an error code. |
| `eventQueryShape` in `tools/src/tools.ts:47` | The description of `errorsOnly` changes. Both tools share it. |
| `EventQuery` in `tools/src/types.ts:49` | The comment on `errorsOnly` changes. |
| `evaluation/reference-queries.ts` and the update command | Unchanged. No query is added. |

There is no new component.

## Components

### 1. The filter (AC-1, AC-2, AC-7, AC-8, AC-9)

```ts
if (q.errorsOnly === true && !isFailure(r)) return false;
```

- **Failed events (AC-1).** The filter keeps exactly the events with `status_id` 2.
- **Sign-ins without an error code (AC-2).** `readStatus` gives Success (1) or Unknown (0) unless the response says `Failure`, so the filter leaves them out.
- **Events with an error code (AC-7).** `readStatus` makes each one a Failure before it looks at the response, so none is lost.
- **Without the filter (AC-8).** The line does nothing when `errorsOnly` is `false` or absent, as today.
- **Returned fields (AC-9).** `aws-shape.ts` does not change, so `errorCode` is `null` for these sign-ins.

### 2. The tool description (AC-4)

> true = only events that failed, including failed sign-ins. A failed sign-in can have no errorCode, so a missing errorCode does not mean success.

The comment in `types.ts` becomes: "Only events that failed when true, including failed sign-ins without an errorCode."

### 3. The mapping document (AC-5)

| Place | Change |
|---|---|
| "Filters of `evidence_search` and `evidence_aggregate`", row `errorsOnly` | The note says: Failure (2), also for a failed sign-in without an error code. The sentence about `status_code` goes. |
| "Where results would differ from today", first sentence | It also names the filter in the third table as an exception. |
| "Points that the conversion handles" | The `errorsOnly` row goes, because every row there ends in "No difference". |
| New heading "Answers changed on purpose after the conversion", after "Answers that did change" | A table with one row, `errorsOnly`, and the columns "Tool and filter", "Before", "Now" and "Reason". It keeps the words "The 16 failed console sign-ins", which a test compares with the evidence. |

`ocsf-mapping.test.ts` reads these tables. It then expects 11 rows instead of 12 under "Points that the conversion handles", and looks for the 16 sign-ins under the new heading. Its check that `errorsOnly` is listed passes unchanged, because the new table has the same first column. A new test checks that the row for `errorsOnly` has a reason, and that the filter's note does not name `status_code`.

### 4. The stored results (AC-3)

`npm run reference:update` rewrites them. One file changes, `evaluation/reference-results/demo-incident/evidence_aggregate/errors-only.json`, which gains `ConsoleLogin` with a count of 16. The deployment record lists it.

### 5. The tests

| File | What it checks |
|---|---|
| `evaluation/__tests__/demo-incident.test.ts` | New test. With `errorsOnly`, the search returns 21 events: 5 with an error code, and 16 `ConsoleLogin` events that say `Failure`, 14 by `vendor.support` and 2 by `sam.okafor`, each with `errorCode: null`. Grouping by `eventName` counts the same 21 (AC-1, AC-9). |
| `tools/src/__tests__/aws-answers.test.ts` | The test "leave failed sign-ins without an error code out" is turned round. Its events are a failed sign-in, a successful one, one without a result, and a sign-in with an error code whose response says `Success`. Only the first and the last are found, besides the call with an error code (AC-2, AC-6, AC-7). |
| The same file | New test. The description of `errorsOnly`, read through the client, names failed sign-ins and the missing `errorCode` in both tools (AC-4). |
| `tools/src/__tests__/incomplete-records.test.ts` | `errorsOnly` also finds `failed-signin-no-error-code`, in both tools (AC-6). |
| `evaluation/__tests__/reference-results.test.ts` | Unchanged. It compares every stored answer, including those without `errorsOnly` and those of `s3_access_search` (AC-3, AC-8, AC-10). |

## Data flow

1. A CloudTrail record is loaded and converted. `status_id` is set then, as today.
2. `matches` reads `status_id` for `errorsOnly`.
3. The kept events are counted, or written back in the AWS shape.

Nothing new is stored.

## Tried while designing

The filter, the update command and the changes to the mapping document and its test were run in a temporary copy of this branch at `7ccab12`:

- The update changed the one expected file, and only by the 16 `ConsoleLogin` events.
- After the update and the changes to the document, 3 of 996 tests failed: the one in `aws-answers.test.ts`, and the `errorsOnly` case for each tool in `incomplete-records.test.ts`. These are the tests that AC-6 changes.

## Design decisions

- **Read `status_id` through `isFailure`.** The alternative was to keep the error code check and add a second one for sign-ins. That would repeat the rule of `readStatus` in the filter, and the two could drift apart.
- **Give the changed answer a table of its own.** The table "Answers that did change" says that no AWS log should hold any of its values. Failed sign-ins are ordinary records, so that would be untrue for them. Leaving the row under "Points that the conversion handles" would break the rule that every row there says "No difference".
- **Add no reference query.** `requirements.md` expects exactly one stored file to change, and a new query would add another. The new test in `demo-incident.test.ts` covers the search instead.

The first decision is also recorded in `.aidlc/knowledge/decisions/errors-only-reads-status.yaml`. The project has no decision register.

## Non-functional requirements

- **Security:** no credential, permission, sign-in code, network use or infrastructure is touched, so no security confirmation is needed. Text in the records stays untrusted, and the filter reads only a number that the normalizer set.
- **Performance:** one value per event is read, as before.
- **Compatibility:** no parameter, returned field or dependency changes.
- **Accessibility:** there is no user interface.

## Risks

- **The update of the stored results hides another change.** The last task compares the changed files with the one named here.
- **The agent takes `errorCode: null` for a success.** The description says that it is not one, and a test checks that text. The agent's instructions stay as they are (`requirements.md`, "Decisions").
- **A later change to `readStatus` changes this filter too.** That is intended. The tests of both tools would show it.

No architecture diagram: no service, store, data flow or boundary changes.

Nothing open.
