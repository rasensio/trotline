# Requirements: neutral tool names, filters and cross-class search

Source: `roadmap-item.md` (PRD requirements TOL-001, TOL-002, TOL-006 and TOL-007, `docs/product/prd.md`, section 7).

This change does four things:

1. Tool names, descriptions and filters name no vendor.
2. One search covers every class of event, so that one query shows what a person did.
3. The resource snapshot is queried by neutral types, such as `host`, in place of AWS kinds.
4. Findings have an OCSF severity level, and keep the score of the vendor.

An **event class** is a kind of event in OCSF, the common event format, such as a sign-in or a DNS lookup.

## What happens today

Read in this branch at `93a1441`, which is level with `main`:

- **Tool names, descriptions and filters name AWS services**, as the item says: for example `s3_access_search` (`tools/src/tools.ts`, last tool), "Search CloudTrail events" in `evidence_search`, and "Exact AWS region" in `eventQueryShape`. One description also quotes the marker `[hidden: AWS secret key]`.
- **`query_state` accepts five AWS kinds**, as the item says (`RESOURCE_KINDS` in `tools/src/types.ts`).
- **`minSeverity` and `findings[].severity` use the GuardDuty score**, as the item says. The OCSF level is already worked out for each finding (`severityOf` in `tools/src/aws/guardduty.ts`), but no tool returns it.
- **Each tool searches one log.** `evidence_search` reads only CloudTrail (`searchEvents` in `tools/src/backends/local-bundle.ts`). Sign-ins and API calls are both in CloudTrail, so one search already finds these two. Data access in the S3 access logs needs a second tool, which has no filter for the actor.

Counted on 2026-12-28, records of one actor:

| Bundle | Actor | Sign-ins | Other CloudTrail events | S3 access records |
|---|---|---|---|---|
| `evidence/sample-incident` | `app-backend` | 0 | 7 | 2 |
| `evidence/demo-incident` | `vendor.support` | 15 | 61 | 40 |

Two facts here shape the criteria:

- **`evidence/sample-incident` holds no sign-in at all**, so the item's criterion 3 cannot be shown on it alone. The tests use both bundles.
- **The same read can be in two logs.** CloudTrail and the S3 access log both recorded the 40 files that `vendor.support` read. A search over both returns 80 events for 40 reads.

## User stories

- As an incident analyst, I want one search by person to show their sign-ins, API calls and data access in time order, so that I can follow what they did without joining logs by hand.
- As an incident analyst, I want tools and filters with plain names, so that I use them in the same way for every log source.
- As an incident analyst, I want to be told which events a search could not cover, so that I do not take a missing kind of event for a quiet one.
- As an incident analyst, I want findings on one severity scale with the original score beside it, so that I can compare vendors and still check the source.

## Acceptance criteria

### Names

- AC-1: The server registers exactly these nine tools: `evidence_search`, `evidence_aggregate`, `inventory_search`, `list_findings`, `dns_search`, `network_search`, `data_access_search`, `get_original` and `catalog_lookup`. IF a client calls `query_state` or `s3_access_search`, THEN THE SYSTEM SHALL answer with an error, because there are no aliases.
- AC-2: A test in `tools/src/__tests__/` reads the list of tools as a client gets it, and fails when a name, title, description, filter name, filter description or accepted filter value contains the name of a vendor or of a vendor's product. The list of forbidden names covers at least AWS and Amazon, the AWS services in the evidence (CloudTrail, GuardDuty, Route 53, VPC, S3, EC2, IAM), Okta, Microsoft, Azure, Entra, Google and Elastic. The test also proves that it finds a planted name in each of these places.
- AC-3: The filters and grouping modes of `evidence_search` and `evidence_aggregate` are renamed as below. The other filters keep their names. IF a client uses an old name, THEN THE SYSTEM SHALL refuse the call and not ignore the filter, because an ignored filter looks like a complete answer.

  | Today | New |
  |---|---|
  | `principal` | `actor` |
  | `eventName` | `operation` |
  | `eventSource` | `service` |

- AC-4: Each event of `evidence_search` names its fields as the filters do: `actor`, `operation`, `service`, `sourceIP` and `region`, in place of `principal`, `eventName`, `eventSource`, `sourceIPAddress` and `awsRegion`. The lists `notProvided` and `notReadable` use the new names. All other returned fields keep their names.

### One search across classes

- AC-5: WHEN `evidence_search` is called without a class filter, THE SYSTEM SHALL search sign-ins, API activity, user changes, role changes, data access, DNS lookups and network connections. Findings stay in `list_findings`.
- AC-6: WHEN `evidence_search` is called with `actor`, THE SYSTEM SHALL return that actor's sign-ins, API calls and data access in one list, in time order. Tests show it for `app-backend` in `evidence/sample-incident` (7 events and 2 data access records) and for `vendor.support` in `evidence/demo-incident` (15 sign-ins, 61 other events and 40 data access records).
- AC-7: WHERE the filter `classes` is given, THE SYSTEM SHALL search only those event classes. `evidence_aggregate` has the same filter. IF a class is not known, THEN THE SYSTEM SHALL refuse the call and list the known ones.
- AC-8: Each returned event names its class and the source that it is from. An event of any class has the shared fields of AC-4 where its class has them, and also the details that the tool for its own class returns, such as the bucket and the key, or the name that was looked up.
- AC-9: THE SYSTEM SHALL order events by the moment they happened, also when sources write times differently. Events without a usable time come together at one end of the list, which the description names. Events of the same moment keep the same order in every call.
- AC-10: A filter applies to a class as the table says. IF a filter is used that a class does not have, THEN THE SYSTEM SHALL leave out the events of that class and name the class and the filter in the answer. It does so also for the value `not provided by source`.

  | Filter | Sign-ins, API activity, user and role changes | Data access | DNS lookups | Network connections |
  |---|---|---|---|---|
  | `since`, `until`, `contains`, `sourceIP` | yes | yes | yes | yes |
  | `actor`, `operation`, `mutatingOnly`, `errorsOnly` | yes | yes | no | no |
  | `region` | yes | no | yes | no |
  | `service` | yes | no | no | no |

- AC-11: WHEN `mutatingOnly` is used, THE SYSTEM SHALL treat a data access that reads or lists as reading, and one that writes or deletes as changing. An access that does not say which is kept for both values, as today.
- AC-12: Every answer of `evidence_search` and `evidence_aggregate` names each source that it searched, also one without any record. The scopes and the `coverage` counts are given for each of these sources. Each event has the scope status of its own source, so that S3 access records stay blocked until the analyst accepts them.
- AC-13: WHEN one action is recorded in two logs, THE SYSTEM SHALL return both records, each with its source. The descriptions of both tools say that this happens. WHEN a group of `evidence_aggregate` holds events of several sources, THE SYSTEM SHALL say how many are from each, so that 40 reads are not reported as 80.

### Neutral resource types

- AC-14: `inventory_search` accepts exactly the types `user`, `credential`, `role`, `host` and `data-store`. Each old kind maps to one of them, and `docs/ocsf-aws-mapping.md` has this table:

  | Old kind | Type |
  |---|---|
  | `iam-users` | `user` |
  | `iam-access-keys` | `credential` |
  | `iam-roles` | `role` |
  | `ec2-instances` | `host` |
  | `s3-buckets` | `data-store` |

- AC-15: WHEN `inventory_search` returns a record, THE SYSTEM SHALL give its neutral type and also the name that the source uses for that kind. For both bundles, each type returns the same records in the same order as its old kind.

### Severity

- AC-16: WHEN a finding is returned, THE SYSTEM SHALL give `severity` as the name of its OCSF level and the score of the vendor in a separate field, unchanged. IF the source gave no score, THEN THE SYSTEM SHALL give the level `Unknown` and name the missing score in `notProvided`.
- AC-17: `minSeverity` accepts the names of the OCSF levels from `Informational` to `Fatal`, and keeps findings of that level and above. IF findings of unknown severity are left out because of it, THEN THE SYSTEM SHALL say how many.
- AC-18: Findings are in the order of their level, highest first, and within a level in the order of the vendor's score. For both bundles this is the order of today.
- AC-19: `docs/ocsf-aws-mapping.md` has a table that gives the OCSF level for every range of GuardDuty scores, including no score and a score below 1.0. A test compares the table with the code at each limit: 0.9, 1.0, 3.9, 4.0, 6.9, 7.0, 8.9 and 9.0.

### What uses the tools

- AC-20 (retired 2026-12-29, superseded by AC-28): the prompt files use the new names and say that one search by actor covers several logs, with no other wording changed.
- AC-28: `workflow/system-prompt.md`, `adapters/claude-code/prompt-preamble.md` and the generated prompt use the new names of tools, filters, grouping modes, returned fields, resource types and severity levels, and describe `evidence_search` and `evidence_aggregate` as they work now:
  - both cover every event class, not only CloudTrail, and `classes` limits them;
  - `searched` and `notSearched` say which sources and classes the answer covers;
  - `coverage` is a list with an entry for each source that has records to report;
  - `scopes` covers only the sources that were searched, so reading the scopes of all evidence needs a search that leaves no source out;
  - one search by actor covers several logs, and a group can count one action from two logs.

  Every stop and rule stays, and no other wording changes. The generated prompt is written by `adapters/claude-code/compose-prompt.sh`. A test fails when one of these files names a tool, a filter or a resource kind that no longer exists, or describes either tool as a CloudTrail search.
- AC-21: `demo/tour.mjs` runs to its end on `evidence/demo-incident` and reports the same facts as before.
- AC-22: `README.md`, `docs/ARCHITECTURE.md`, `workflow/README.md` and `docs/product/manual.html` use the new names. `docs/ocsf-aws-mapping.md` has a row for each new filter and returned field, none for a removed one, and lists the changed answers under "Where results would differ from today".

### Unchanged behaviour

- AC-23: WHEN each stored reference query runs with its names translated, THE SYSTEM SHALL return the same records, in the same order, with the same counts and groups as the results stored before this change. For `evidence_search` and `evidence_aggregate`, the translation adds the classes of CloudTrail. `minSeverity` 8 becomes `High`, and 5 becomes `Medium`. A test compares the record IDs, counts and groups with those from before, and not only with newly stored results.
- AC-24: Existing AWS bundles load without changes. The files under `evidence/`, the keys in `account-state.json` and the settings `SEC_SCOPES` and `SEC_ACCEPT_UNKNOWN_SCOPE` stay as they are.
- AC-25: Known secrets are still hidden in every part of an answer, new fields included. Every tool is still marked read-only, no tool has a parameter that declares a scope or accepts evidence, the server opens no network connection, and it needs no new package.
- AC-26: With the `limit` values in the Claude Code prompt, the longest answers from both sample bundles stay under 50,000 characters. IF a search over all classes makes one longer, its `limit` is lowered.
- AC-27: The 500,000-event bundle still loads in under 60 seconds and answers each search in under 2 seconds, including a search by actor over all classes. `docs/ARCHITECTURE.md` records the new measurement.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1 |
| AC-2 | AC-2, AC-3 |
| AC-3 | AC-5 to AC-13 |
| AC-4 | AC-14, AC-15 |
| AC-5 | AC-16 to AC-19 |
| AC-6 | AC-21, AC-23 |

AC-4 makes the filters and the answers agree. AC-28 and AC-22 keep the prompt and the documents true. AC-24 to AC-27 protect what works today.

## Decisions

- **No aliases for the old names.** From `roadmap-item.md`, "Decisions".
- **Only the returned fields that match a renamed filter, or name AWS, change their names.** See question 1 in `requirements-questions.md`.
- **A search without a class filter covers all seven classes, DNS and network included.** See entry 3 in `unattended-stops.md`.
- **A filter that a class does not have leaves that class out, and the answer says so.** See entry 4.
- **The same action in two logs is returned twice, and labelled.** See entry 5.
- **The sign-ins are tested on `evidence/demo-incident`.** See entry 6.
- **What the evidence itself says is not translated.** See entry 7.

## Non-functional requirements

- **Security:** no safeguard changes. A search now reads more sources at once, so AC-12 keeps the scope status of each record. Actor names in logs are untrusted text: they are compared and shown, never followed.
- **Compatibility:** the names change without aliases, at version 0.1.0. Build and tests pass on Linux with Node 22 and on macOS.
- **Performance:** AC-26 and AC-27.
- **Accessibility:** no user interface changes. `docs/product/manual.html` changes only in its text.

## Out of scope

- `list_sources`, shorter answers, paging, and a total for a result that was cut (`20261227-list-sources`, `20261227-compact-results`).
- Removing other AWS wording from the prompt and the workflow (`20261227-neutral-workflow`), and the notice to users in the adapter (`20261227-host-adapters`).
- The technique catalog behind `catalog_lookup`, and the fields it returns. Stage 3 replaces it. Only its description changes here.
- Names inside answers that say where evidence is from: the source names, such as `cloudTrail`, the markers of hidden secrets, and `raw`.
- Joining two records of the same action into one, and linking different names of the same person.
- The filter values `ACCEPT` and `REJECT` of `network_search`, which name no vendor.

## Risks

- **Neutral names help the model less than specific ones.** This is the item's main risk, and the PRD accepts it. Descriptions say in plain words what each tool finds. The published runs of Stage 4 measure the effect.
- **An unfiltered search is flooded by DNS and network records.** `classes` narrows it, the description says so, and AC-26 keeps the answer readable.
- **The agent counts one action twice.** AC-13 labels the source of each record and splits the groups.
- **An event class drops out of a search unnoticed.** AC-10 names it in the answer.
- **An old name stays somewhere in the prompt, and the agent calls a tool that is gone.** AC-28 tests it.

## Open decisions

Nothing open

## Spec delta

### ADDED evidence-access: Name no vendor in the tools

The names, titles, descriptions, filters and accepted filter values of the tools contain no name of a vendor or its products, and `npm test` fails when one does. The old names `query_state` and `s3_access_search`, and the filters `principal`, `eventName` and `eventSource`, are refused. Answers can still name a vendor where they say what the evidence is or quote it.

### ADDED evidence-access: Search all event classes at once

`evidence_search` returns sign-ins, API activity, user and role changes, data access, DNS lookups and network connections in one list, in time order, and `evidence_aggregate` groups them. The filter `classes` limits both. Each event names its class and source. When a class does not have a filter that is used, its events are left out, and the answer names the class and the filter. The answer also names every source that it searched, with its scopes and its unreadable records. An action that two logs recorded is returned twice, and each group says how many of its events are from each source.

### ADDED evidence-access: Query the inventory by neutral types

`inventory_search` returns the resource snapshot by the types `user`, `credential`, `role`, `host` and `data-store`. Each record also has the name that the source uses for its kind. The files of a bundle keep the names of their source.

### ADDED evidence-access: Give findings an OCSF severity level

`list_findings` returns the name of the OCSF severity level of each finding, and the unchanged score of the vendor beside it. `minSeverity` takes a level, and the answer says how many findings of unknown severity it left out. Findings are ordered by level and then by score. `docs/ocsf-aws-mapping.md` gives the level for each range of GuardDuty scores.

### MODIFIED evidence-access: Answer from OCSF events in the AWS shape

Base: 486ad559

The tools filter, group and order AWS evidence by its OCSF events. `evidence_search` returns `actor`, `operation`, `service`, `sourceIP` and `region` under the names of its filters, and other fields under the names of the source. Values are the same as before the conversion, except that gaps are named and findings have a severity level. A record whose time cannot be read is still returned when no time filter is set. A line that is not a JSON object is not returned, but is counted. Every answer that differs from before the conversion is listed in `docs/ocsf-aws-mapping.md`.

### MODIFIED evidence-access: Find every failed CloudTrail event

Base: 917f90a4

With `errorsOnly: true`, `evidence_search` and `evidence_aggregate` keep the events whose OCSF `status_id` is Failure (2): every CloudTrail event and data access with an error code, and every event from `signin.amazonaws.com` whose response says `Failure`, even without an error code. Successful sign-ins, and sign-in events that show no result, are left out unless they have an error code. A failed sign-in without an error code is returned with `errorCode: null`. DNS lookups and network connections are left out, and the answer says so.

### MODIFIED evidence-access: Report the scope of every piece of evidence

Base: c6d85ee9

Every event, finding, original record and state record that a tool returns has a scope: a type (account, subscription, project, tenant or domain) and an ID, or unknown. Each evidence result also counts the records of every scope in each source that it searched, whatever the filters. `evidence_search` and `evidence_aggregate` search several sources, and a filter can leave a source out; its scopes are then not counted, and the answer says so. A record that does not name its own scope is unknown: the scope is never taken from the caller, another record or another source.

### MODIFIED evidence-access: Count records that could not be read

Base: 3883a7d0

When a source has records that could not be parsed, are of an unknown kind or have no usable time, every answer from that source includes `coverage` with the three counts. In `evidence_search` and `evidence_aggregate`, `coverage` is a list with an entry for each such source that was searched. The counts are for the whole source and quote no record. When there are none, `coverage` is left out.

## Amendment 1 — 2026-12-29, after the code review
- **Retires:** AC-20
- **Issues:** AC-28
- **Reopens:** design
- **Reason:** Rodrigo decided on 2026-12-29 to correct the agent's instructions before the merge (`unattended-stops.md`, entry 18). They still describe the two event tools as CloudTrail searches. The two spec blocks above are corrected in the same change (entry 19). In `roadmap-item.md`, "Out of scope", the limit on prompt wording no longer covers these points.
