# Requirements: shorten very long values in search results

Source: `roadmap-item.md`.

A search result limits how many events it holds, but not how long one value in an event can be. One odd record can make an answer so long that the agent does not see it. This change shows only the beginning of such a value, and says that it was shortened and how long it is.

## What happens today

Read and tried in this branch at `5580d798`, the same as `main`.

**The problem is confirmed.** A CloudTrail record whose user agent has 200,000 characters gives an `evidence_search` answer of 201,489 characters, without `limit` and with `limit` 1. An Okta record gives 201,497. The item's own numbers differ by a few characters, because its records were others. In a search that returns 40 events, one such record makes the answer 236,832 characters long.

**It is not only the user agent.** In one record of each of six sources (CloudTrail, Okta, DNS, flow logs, S3 access logs, findings), each text in turn was replaced by 200,000 characters:

- All five search tools gave answers of more than 200,000 characters.
- Nearly every returned text field can do it: names, addresses, IDs, error codes, and a time that cannot be read, which is returned as written.
- The ID in the `scope` of an event can do it too. The list `scopes.found` at the top of an answer already leaves out an ID that is too long (`tools/src/tools.ts`, `withListedIds`), but the `scope` of each event does not.
- One long `recipientAccountId` in CloudTrail is in the answer twice, as `scope.id` and as `recipientAccountId`: 401,778 characters.

OCSF files were not tried. By the code, their events are returned in the same way (`tools/src/backends/ocsf-shape.ts`).

**Real values are short.** The longest value that the five tools return from the five bundles in `evidence/` has 1,003 characters, the description of a finding. The next longest is a user agent with 310.

**What the products allow.** The item left this open.

- CloudTrail cuts `userAgent`, `errorCode` and `errorMessage` at 1 KB ([record contents](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-event-reference-record-contents.html)). In event data stores set to 1 MB, it does so only when the whole event is larger than 1 MB.
- The overview page of the [Okta System Log API](https://developer.okta.com/docs/reference/api/system-log/) states no limit. Its schema page was not read.
- OCSF files can come from any product, so no limit can be assumed for them.

So genuine CloudTrail user agents are mostly short, and the change matters most for the other fields and sources. It is still needed.

**The other statements of the item are confirmed:** `docs/ARCHITECTURE.md:261` says to ask again with a lower `limit`, `:243-244` gives the 50,000 characters, and `answer-size.test.ts` checks only bundles from `evidence/`.

## User stories

- As an analyst, I want one odd record not to hide the other events from the agent, so that an attacker cannot stop an investigation by writing a long text into a log.
- As the agent that reads the results, I want to know which value was shortened and how long it is, so that I do not take a part for the whole.
- As an analyst, I want a shortened value to be found and checked as before, so that shortening hides no evidence.

## Acceptance criteria

"The five search tools" are `evidence_search`, `list_findings`, `dns_search`, `network_search` and `data_access_search`. The length of a value is counted in the text of the log, unless a criterion says "as written in the answer". There, one character can take up to six.

### The length of an answer

- AC-1: WHEN one record has a value of 200,000 characters in any one returned text field, also in the ID of its `scope` or in a time that cannot be read, THE SYSTEM SHALL answer at `limit` 1 in fewer than 50,000 characters. This holds for each of the five search tools, and for each source that it can read, also `okta` and `ocsf`.
- AC-2: WHEN one record has such a value in every returned text field that can hold one, and each character takes six in the answer, THE SYSTEM SHALL still answer at `limit` 1 in fewer than 50,000 characters, in each of the five search tools.
- AC-3: WHEN one of the events that a search returns has one value of 200,000 characters, THE SYSTEM SHALL return the same events as without that value, in an answer that is at most 5,000 characters longer than with a short value in its place.

### What the event says

- AC-4: WHEN a value is shortened, THE SYSTEM SHALL show its beginning, and name the field and the full length of the value in a list of its own in the same event. An event without a shortened value has no such list.
- AC-5: WHEN the ID of a `scope` is too long, THE SYSTEM SHALL leave it out whole in the event, as `scopes.found` does, and give its length. A part of an ID could look like another ID. `scopeStatus` is still worked out from the whole ID.
- AC-6: IF a log holds the same words that mark a shortened value, THEN THE SYSTEM SHALL not list that value as shortened. Only the list proves that a value was shortened.
- AC-7: The descriptions of the five search tools say that a long value is shortened, which list names it, that `get_original` returns the whole record, and that the shown part is no value for an exact filter.

### Secrets

- AC-8: IF a known secret is in a value that is shortened, THEN THE SYSTEM SHALL show no part of the secret, also when the secret lies across the place where the value is cut.
- AC-9: WHEN a known secret is in the part that is left out, THE SYSTEM SHALL name its kind in that event.

### Documents

- AC-10: "Compact results" in `docs/ARCHITECTURE.md` describes the limit for a value and no longer says that a lower `limit` is the only help for long events. `docs/ocsf-aws-mapping.md`, "What an event leaves out", gives the exact rule, and its tables of returned fields have the new list.

### Unchanged behaviour

- AC-11: A value of at most 1,024 characters, as written in the answer, is returned whole.
- AC-12: No stored answer in `evaluation/reference-results/` changes.
- AC-13: Filters, the order of events and the groups of `evidence_aggregate` use the whole value. A `contains` filter finds a text that is only in the part left out, and an exact filter finds a long value when it is given whole.
- AC-14: `get_original` returns the whole record of an event with a shortened value, with only known secrets replaced.

## Non-functional requirements

- **Security:** the long text comes from an attacker in the worst case. The name of a field in the new list comes from this project and never from the log. The mark `logValues` stays on every answer.
- **Performance:** a search stays within the times in `docs/ARCHITECTURE.md`. Shortening happens only for the events that are returned.
- **Vendor names:** the new text in tool descriptions names no vendor, as an existing test demands.
- **Accessibility:** nothing visual changes.

## Out of scope

- A limit for `get_original`. For a very long record, its answer can still be too long for the agent to see. The event then still shows the beginning and the length.
- A limit for the whole answer when many events are each a little long.
- `evidence_aggregate` and `inventory_search`. A long value makes these answers long too: 200,964 characters in a try with one long `actor`. The item names only the five search tools. This is recorded so that it can become an item of its own.
- A change to `workflow/system-prompt.md`. The tool descriptions tell the agent what it needs (AC-7).

## Spec delta

### MODIFIED evidence-access: Return compact events
Base: 5d66f6da

`evidence_search`, `list_findings`, `dns_search`, `network_search` and `data_access_search` return events without their original record. Each event names the fields of the original that hold a value it does not show, and says how many names it did not list when there are too many. A very long value is shortened to its beginning, and the event names the field and the full length. A scope ID that is too long is left out whole, and its length is given. A value of at most 1,024 characters is never shortened. Filters, order and groups use the whole value. One record with a value of any length cannot make an answer at `limit` 1 reach 50,000 characters. A sign-in event says whether it failed, succeeded or shows no clear result. When a left-out field, or the left-out part of a shortened value, holds a known kind of secret, the event names the kind. `get_original` returns the whole record. Without `limit`, each of these tools answers in fewer than 50,000 characters for both sample bundles, and `npm test` checks it.

## Risks

- **A shortened value can hide evidence.** The event says that it is shortened and how long it is (AC-4), and filters still search all of it (AC-13).
- **A secret that is cut in two is no longer recognized.** AC-8 tests a secret across the cut.
- **A new returned field could be forgotten.** AC-1 covers every returned text field, so its test has to take the fields from the answers and not from a fixed list.

## Open decisions

Nothing open
