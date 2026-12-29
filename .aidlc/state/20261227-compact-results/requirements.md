# Requirements: compact results that say when they are cut

Source: `roadmap-item.md` (PRD requirements TOL-004 and TOL-005, `docs/product/prd.md`, section 7).

This change does two things:

1. Search results leave out the original record of each event, and name what they left out. `get_original` returns it.
2. A result that does not hold every match says how many there are, and gives a cursor for the next part.

A **cursor** is a short text that comes with a cut result. The agent sends it back unchanged to get the next part.

## What happens today

Read in this branch at `a33b556`. The five search tools are `evidence_search`, `list_findings`, `dns_search`, `network_search` and `data_access_search`.

- **Each event includes its full record**, as the item says: every returned event and finding has `raw` (`tools/src/types.ts:44`, filled in `tools/src/backends/aws-shape.ts:41` to `:108`).
- **A limited result does not say how many events matched**, as the item says. The matches are cut to `limit`, or to 100 (`tools/src/backends/local-bundle.ts:212`, `:264`, `:321`, `:334`, `:347`), and `count` is the number returned (`tools/src/tools.ts:311`, `:399`, `:532`). `list_findings` also returns `total`, but that counts findings before all filters except `region`.
- **The original can already be looked up** by the ID in each event, with `get_original` (`tools/src/tools.ts:407`).
- **The 50,000-character limit of Claude Code** is described in `adapters/claude-code/prompt-preamble.md`. To stay under it, the prompt sets limits from 4 to 40 and tells the agent to split its queries.

Measured on 2026-12-29, in characters, with the default limit and no filter except the CloudTrail classes for `evidence_search`. "Without `raw`" leaves the field out and changes nothing else:

| Bundle | Tool | Stage 0 | Now | Without `raw` |
|---|---|---|---|---|
| sample | `evidence_search` | 277,109 | 301,447 | 95,980 |
| sample | `dns_search` | 118,192 | 132,082 | 42,388 |
| sample | `network_search` | 81,374 | 101,335 | 56,769 |
| sample | `data_access_search` | 118,422 | 142,646 | 66,841 |
| sample | `list_findings` (16 findings) | 113,455 | 117,415 | 16,846 |
| demo | `evidence_search` | 162,399 | 186,746 | 73,065 |
| demo | `dns_search` | 78,712 | 98,668 | 45,582 |
| demo | `network_search` | 81,140 | 101,101 | 56,651 |
| demo | `data_access_search` | 90,503 | 104,398 | 54,901 |

Four facts here shape the criteria:

- **Leaving out `raw` is not enough.** With 100 events, most answers are still over 50,000 characters, and the names of left-out fields add to them. So a default answer also has to hold fewer events, or write them more briefly.
- **The agent reads the result of a sign-in from `raw`.** All 16 failed sign-ins in the demo bundle have no `errorCode`. Only `responseElements` in `raw` says `Failure` (`workflow/system-prompt.md:103`, `workflow/schemas/timeline.md:18`). Without `raw`, they would look like successes.
- **The agent learns of secrets in logs from `raw`.** `hiddenSecrets` counts them in the answer. Without `raw`, a secret in a left-out field would no longer be reported.
- **Small answers have grown since Stage 0** by about 450 characters, because later safety changes added `scopes` and `searched`. A small answer cannot be shorter than its Stage 0 version without removing them.

## User stories

- As an incident analyst, I want the agent to get short events, so that it reads all of a result and not only the part that its host can show.
- As an incident analyst, I want a cut result to say so and to say how to continue, so that nobody takes a part for the whole.
- As an incident analyst, I want to know which fields were left out of an event, so that the one that matters is looked up and not missed.
- As an incident analyst, I want the original record on request, so that I can check a claim against the source.

## Acceptance criteria

### Compact events

- AC-1: WHEN one of the five search tools returns an event or a finding, THE SYSTEM SHALL leave out the original record, and `get_original` SHALL return it for the `original.id` of that event. No search tool has another way to return it.
- AC-2: WHEN the original record holds a value that the compact event does not show, THE SYSTEM SHALL name its field in that event, as the source writes the name. A nested value can be named by the field that holds it. Fields that are empty or `null`, and values that the event shows under another name, are not named. A test checks every record of both bundles and of `tools/src/__tests__/fixtures/incomplete-bundle`: each value is shown, or its field is named.
- AC-3: IF an event has so many or such long names of left-out fields that they would make the answer long, THEN THE SYSTEM SHALL list a part of them and say how many it did not list. Anyone who can write to a log can choose these names.
- AC-4: WHEN a sign-in event is returned, THE SYSTEM SHALL say whether it failed, succeeded, or shows no clear result, by the rule in `workflow/system-prompt.md`, "Core assumptions". Tests cover the 16 failed sign-ins of the demo bundle, one that succeeded, one with an error code, and one without a result.
- AC-5: WHEN a left-out field of a returned event holds a known kind of secret, THE SYSTEM SHALL name the kind in that event, without the secret, so that the agent knows which record to look up.

### Cut results

- AC-6: WHEN a search tool returns fewer events than match, THE SYSTEM SHALL state the number of all matches, say that the result is cut, and return a cursor with the words that say how to use it. The number has the same name in all five tools, and cannot be confused with `total` of `list_findings`. The last part of a cut result states the number too, and says that nothing follows.
- AC-7: WHEN a search tool returns every match in one answer, THE SYSTEM SHALL return no cursor. The tool descriptions say that a result without these signs is whole.
- AC-8: WHEN a client follows the cursors to the end, THE SYSTEM SHALL return every matching event exactly once, in the order of one uncut search. A test does it for all five tools on both bundles, with limits of 1, 7 and the default. It includes events of the same moment and events without a usable time.
- AC-9: IF a cursor is changed, unreadable, or used with another tool or other filters than those it came from, THEN THE SYSTEM SHALL refuse the call with an error that says to start the search again, and return no events. The error does not repeat the cursor. A different `limit` is allowed.
- AC-10: Each part of a cut result has the same `scopes`, `coverage`, `searched` and `notSearched` as the first. The cursor shows no value from the evidence or the filters, and is never changed by the step that hides secrets.

### Size

- AC-11: WHEN a search tool is called without `limit`, THE SYSTEM SHALL answer in fewer than 50,000 characters for both bundles under `evidence/`, whatever the filters. The test works out the longest possible answer, also with the longest list of scopes, as `tools/src/__tests__/answer-size.test.ts` does today. The default answers of `evidence_aggregate` and `inventory_search` stay under it too.
- AC-12: A test in `tools/src/__tests__/` compares the size of the default form with the Stage 0 reference results, for the same events. No answer of a search tool is larger. The Stage 0 results are those of commit `2f52fad`, before any later item changed them. The comparison leaves out what later items added around the events: `scopes`, `searched`, `notSearched` and `coverage`, and `account`, which `scopes` replaced. The sizes that the test needs are stored in the repository, because CI has no full history.
- AC-13: For each reference query, the whole answer of a search tool, with nothing left out of the comparison, is no larger than the one stored before this change for the same events.

### What uses the results

- AC-14: `workflow/system-prompt.md`, `workflow/schemas/timeline.md`, `adapters/claude-code/prompt-preamble.md` and the generated prompt describe the new results:
  - events are compact, and left-out fields are named; when one of them could change a conclusion, the agent looks up the original first;
  - the result of a sign-in is read from the event, no longer from `raw`;
  - a cut result is followed to its end or narrowed, and what was not read is listed as a visibility gap;
  - a secret in a left-out field is reported as today;
  - the table of limits and the advice to guess from `limit` whether a result is complete are gone, or changed to what is true now.

  No other rule changes. A test fails when one of these files mentions `raw` as a returned field.
- AC-15: The tool descriptions explain the left-out fields, the number of matches and the cursor, and give the true default of `limit`. They no longer mention `raw`, and name no vendor.
- AC-16: `docs/ocsf-aws-mapping.md` describes the new fields, no longer lists `raw` as returned, and lists the changed answers under "Where results would differ from today". `adapters/claude-code/README.md`, "Large results", and `docs/ARCHITECTURE.md` are true for the new results.
- AC-17: `demo/tour.mjs` runs to its end on `evidence/demo-incident` and reports the same facts as before.

### Unchanged behaviour

- AC-18: WHEN each stored reference query runs with a limit that holds the same events, THE SYSTEM SHALL return the same events in the same order as before this change, with the same values in every field except `raw`. The groups of `evidence_aggregate` and the answers of `inventory_search`, `get_original` and `catalog_lookup` do not change. A test compares them with the results from before, and not only with newly stored ones.
- AC-19: Gaps are named in `notProvided` and `notReadable`, each event has its scope and status, and known secrets are hidden in every part of an answer, names of left-out fields included. Every tool is still marked read-only, unknown arguments are refused, the server opens no network connection, and no new package is needed.
- AC-20: The 500,000-event bundle still loads in under 60 seconds and answers each search in under 2 seconds, the first and the last part of a cut result included.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1 |
| AC-2 | AC-12, AC-13 |
| AC-3 | AC-6 to AC-10 |
| AC-4 | AC-11 |
| Challenge: name the fields left out | AC-2, AC-3 |

AC-4 and AC-5 keep two things that the agent reads from `raw` today. AC-14 to AC-17 keep the prompt, the documents and the demo true.

## Decisions

- **A cursor returned with the result.** From `roadmap-item.md`, "Decisions".
- **`get_original` is the way to the original, with no new parameter.** Criterion 1 of the item asks for one parameter or lookup, and the lookup exists.
- **A default answer may hold fewer than 100 events.** See entry 2 in `unattended-stops.md`. The design chooses the number, and how briefly events are written.
- **Sizes are compared without what later safety changes added.** See entry 3.
- **The compact event keeps the result of a sign-in and the sign of a secret.** See entry 4.
- **`inventory_search`, `evidence_aggregate` and `catalog_lookup` keep their answers.** See entry 5.

## Non-functional requirements

- **Security:** field names and cursors are untrusted input. AC-3, AC-9, AC-10 and AC-19 cover them. No safeguard is removed.
- **Compatibility:** `raw` leaves the search results without a replacement parameter, at version 0.1.0. Existing bundles load unchanged. Build and tests pass on Linux with Node 22 and on macOS.
- **Performance:** AC-20.
- **Accessibility:** no user interface changes.

## Out of scope

- Summarizing events with a model.
- `list_sources` (`20261227-list-sources`).
- Returning OCSF events in place of the AWS shape.
- The length of `catalog_lookup`. For the tactic TA0003 it answers with 72,923 characters, which Claude Code does not show. It holds no evidence, and Stage 3 replaces the catalog.
- The length of one original record in `get_original`, which stays exact.
- The parameter `limit` of `evidence_aggregate`. It has no effect today: every group is returned, so the answer is never cut.
- An answer under 50,000 characters for every possible bundle, or for a `limit` that the client chose.

## Risks

- **The compact form hides the field that matters.** This is the item's main risk. AC-2 names each such field, AC-4 and AC-5 keep what the agent is known to need, and AC-14 tells it when to look further. The published runs of Stage 4 measure the effect.
- **More lookups.** The agent calls `get_original` once for each record it needs in full.
- **The agent stops at the first part.** AC-6 says in the answer that it is cut, and AC-14 says what to do.
- **The names of left-out fields use up the space that was saved.** AC-11 to AC-13 limit the size, and AC-2 allows a nested value to be named by its parent.
- **Evidence files change while a cut result is read.** The server reads each file once, so the parts of one session agree. After a restart, the agent starts the search again.

## Open decisions

Nothing open

## Spec delta

### ADDED evidence-access: Return compact events

`evidence_search`, `list_findings`, `dns_search`, `network_search` and `data_access_search` return events without their original record. Each event names the fields of the original that hold a value it does not show, and says how many names it did not list when there are too many. A sign-in event says whether it failed, succeeded or shows no clear result. When a left-out field holds a known kind of secret, the event names the kind. `get_original` returns the whole record. Without `limit`, each of these tools answers in fewer than 50,000 characters for both sample bundles, and `npm test` checks it.

### ADDED evidence-access: Say when a result is cut

When a search returns fewer events than match, the answer gives the number of all matches and a cursor for the next part. Following the cursors returns every match exactly once, in the order of one uncut search. A cursor that is changed, or used with another tool or other filters, is refused. An answer without these signs is whole.

### MODIFIED agent-instructions: How to tell whether a call failed

Base: b306d72c

The agent's instructions say that a call failed when it has an `errorCode`, or when it is a sign-in event that the tools mark as failed. A missing `errorCode` alone does not prove that a sign-in succeeded. In the timeline, Result is `denied` for a failed call, `unknown` for a sign-in that shows no clear result, and `success` for every other call. `npm test` fails when the system prompt or the timeline format names `errorCode` as the only sign of a failed call.

### ADDED agent-instructions: Read compact and cut results

The agent's instructions say to look up the original record when a left-out field could change a conclusion, and to follow a cut result to its end or narrow the search. Matches that were not read are listed as a visibility gap.
