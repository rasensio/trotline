# Requirements: list the available evidence and its gaps

Source: `roadmap-item.md` (PRD requirement TOL-003, `docs/product/prd.md`, section 7).

This change adds one read-only tool, `list_sources`. One call says which sources of evidence there are, what each one covers, and what it lacks.

A **source** is one log, the findings, or the resource snapshot: `cloudTrail`, `findings`, `dns`, `flowLogs`, `s3Access` and `accountState` (`SCOPED_SOURCES`, `tools/src/types.ts:22`).

## What happens today

Read in this branch at `a33b556`, which is level with `main`. The behaviour was also run on 2026-12-29 with a temporary bundle.

- **An absent source looks like an empty one**, as the item says. A missing file gives no records (`tools/src/backends/aws-records.ts:331` and `:368`), and so does an empty file. The log tools then say `available: true` with `count: 0`, because the bundle backend always has their search methods.
- **A source that fails to load gives an error**, but only to a call that reads it. With a broken `findings.json`, `list_findings` answers `findings.json is not a valid JSON list.` For a file that cannot be opened, the error is the one of Node.js, which holds the full path.
- **The other tools report gaps one by one**, as the item says. `coverage` has three counts for the sources that a call read. Missing values are named only next to each returned event, so nobody sees how many events of a source lack a field.
- **No tool gives the time range of a source.**

Counted in the two bundles:

| Source | `sample-incident` | `demo-incident` |
|---|---|---|
| `cloudTrail` | 114, from 15:13:33 to 16:19:36 on 2026-08-28 | 545, from 2026-11-16 00:00:03 to 2026-11-17 23:48:21 |
| `findings` | 16, from 16:12:30 to 17:55:30 | 3, from 2026-11-17 21:05:00 to 21:47:48 |
| `dns` | 129, from 16:00:09 to 16:29:35, all of unknown scope | 312, from 2026-11-16 00:00:03 to 2026-11-17 23:56:02 |
| `flowLogs` | 193, from 15:45:23 to 16:16:30 | 288, from 2026-11-16 00:00:03 to 2026-11-17 23:55:56 |
| `s3Access` | 167, from 15:08:39 to 15:30:14, all of unknown scope | 373, from 2026-11-16 00:00:03 to 2026-11-17 23:48:21, all of unknown scope |
| `accountState` | 10 records, unknown scope | 15 records, unknown scope |

Times are UTC. All records could be read. In `sample-incident`, 135 of the 167 data access events do not name the source address and the user agent, and 17 do not name who acted. No other source of the two bundles lacks a value.

## User stories

- As an incident analyst, I want one call to list every source with its scope, dates and size, so that I know what the agent can see before I trust its answer.
- As an incident analyst, I want an absent, an empty and a broken source to look different, so that I know whether to ask for an export, repair a file, or accept that nothing was recorded.
- As a security lead, I want to know which details a source lacks and in how many events, so that I can judge how far a conclusion holds.

## Acceptance criteria

### The list

- AC-1: WHEN `list_sources` is called, THE SYSTEM SHALL return one entry for each of the six sources, always in the same order, also for those that are absent, empty or failed.
- AC-2: The entry of a source that has records gives its scopes, its time range, its number of events, its counts of unusable records and its missing fields. A test compares them with the table under "What happens today" for both bundles.
- AC-3: Each entry lists the scopes of its source, with the number of records and the scope status that the other tools give for the same source and settings. IF a source has more scopes than are listed, THEN THE SYSTEM SHALL say how many are left out, and list at least one scope of each status, unless its ID is too long to be listed. The answer also has the declared scopes, or the note that none are declared.
- AC-4: The time range is the earliest and the latest usable time of the events of the source, in UTC. IF events have no usable time, THEN THE SYSTEM SHALL leave them out of the range and count them. IF no event has a usable time, THEN THE SYSTEM SHALL say so and give no range.
- AC-5: The number of events counts the records that the other tools can return. Three counts stand beside it, with the names of `coverage`: `notParsed` and `unknownKind`, which are not in the number of events, and `noUsableTime`, which is. They are given also when they are zero.
- AC-6: The missing fields of a source are the names of the fields that at least one of its events lacks, each with the number of these events. Values that the source did not supply and values that cannot be read are counted apart. The counts equal those of the lists `notProvided` and `notReadable` over all events of the source. For logs, the names are those of `evidence_search`, and for findings those of `list_findings`. WHEN no event lacks a value, THE SYSTEM SHALL say so in a way that differs from "not known".
- AC-7: The entry of `accountState` gives its records and scopes, and says that a time range does not apply to a snapshot. In place of missing fields, it names the resource types of `inventory_search` that the snapshot does not have.

### Absent, empty and failed

- AC-8: Each entry has a state, which is one of four: available, empty, absent or failed. Tests in `tools/src/__tests__/` cover absent, empty and failed for a log, for the findings and for the snapshot.
- AC-9: IF the evidence does not have the files of a source, THEN THE SYSTEM SHALL report the source as absent and give no number of events, not zero.
- AC-10: IF the files of a source are there and hold no record at all, THEN THE SYSTEM SHALL report it as empty, with zero events. A source whose records are all unusable is not empty: it is available, with zero events and the counts of AC-5.
- AC-11: IF a source cannot be loaded, because a file cannot be opened, is not what it has to be, or holds a record that the server cannot convert, THEN THE SYSTEM SHALL report it as failed, with the reason and without a number of events, and still return the entries of all other sources. The reason names the file without its folder, and quotes nothing from it. A file that is there is never reported as absent.
- AC-12: IF a source has several files and only some are there, THEN THE SYSTEM SHALL report what the others hold and name each file that is absent. This is so for `cloudTrail`, whose data events are in a file of their own.
- AC-13: IF a source does not know its size, as a live source may not, THEN THE SYSTEM SHALL say that the number of events is not known, and give neither zero nor an empty value. The same holds for the time range, the scopes, the counts of unusable records and the missing fields. A source of unknown size is not reported as empty. A test covers this with a stub source.
- AC-14: IF a backend does not provide a source at all, THEN THE SYSTEM SHALL report it as absent. A test covers this with a stub.

### The tool

- AC-15: `list_sources` is marked read-only like the others. It takes no argument, and refuses any that is given.
- AC-16: The description of the tool says what each state means, that an absent source, an empty one and a missing field are gaps and never proof that nothing happened, and that the range does not prove that the source is complete between its two ends. It names no vendor. It says that the tool does not judge whether the evidence is enough.
- AC-17: The answer stays under 50,000 characters for both bundles, and also when every source has 30 planted scopes with IDs as long as those in `tools/src/__tests__/answer-size.test.ts`.
- AC-18: Known secrets are hidden in the answer, reasons and scope IDs included. The test that calls every tool and fails on a network connection calls `list_sources` too.
- AC-19: With the bundle of 500,000 events, loading every source still takes under 60 seconds, and `list_sources` then answers in under 2 seconds. `npm run benchmark` measures it, and `docs/ARCHITECTURE.md` records the result.
- AC-20: `README.md`, `docs/ARCHITECTURE.md`, `docs/ocsf-aws-mapping.md`, `workflow/README.md`, `adapters/claude-code/README.md` and `docs/product/manual.html` name the tool where they list the tools, and count ten where they count them. `adapters/claude-code/prompt-preamble.md` has it in its list of tools, and `adapters/claude-code/prompt.md` is generated again. No step or rule of the prompt changes.

### Unchanged behaviour

- AC-21: The nine tools of today keep their names, filters, descriptions and answers. The stored reference results stay as they are, and `npm test` compares them.
- AC-22: Both bundles under `evidence/` load without a change to their files, and no new package is needed.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1 to AC-7 |
| AC-2 | AC-8 to AC-12, AC-14 |
| AC-3 | AC-13 |
| AC-4 | AC-15 |

AC-16 to AC-20 hold the new tool to the rules that the other tools follow. AC-21 and AC-22 protect what works today.

## Decisions

- **The resource snapshot is in the list.** The success of the item is "all evidence", and the snapshot already has scopes. See entry 2 in `unattended-stops.md`.
- **A source with only unusable records is available, not empty.** See entry 3.
- **An absent file of a source that has others is named.** See entry 4.
- **Missing fields are counted by event, under the names of the search tools.** See entry 5.
- **The prompt names the tool, and does not yet require it.** See entry 6.

## Non-functional requirements

- **Security:** the tool reads the same files as the others and changes nothing. Scope IDs come from logs, so they are untrusted text: AC-3 and AC-17 limit them, and AC-18 hides secrets in them. No path of the machine is in a reason (AC-11).
- **Performance:** AC-19. The first call can take as long as loading the bundle, because it reads every source.
- **Compatibility:** one tool is added and none changes (AC-21). Build and tests pass on Linux with Node 22 and on macOS.
- **Accessibility:** no user interface changes. `docs/product/manual.html` changes only in its text.

## Out of scope

- Judging whether the coverage is enough. The analyst decides that.
- Finding gaps in time within a source, such as an hour without events.
- Requiring the call in Phase 1, and the report of coverage there (`20261227-neutral-workflow`).
- Files in the folder that the server does not know, and a manifest (`20261227-bundle-manifest`).
- A live source. Only the stub of AC-13 stands for one.
- The answers of the other tools for an absent source, and the path in their error for a file that cannot be opened. To change them would break AC-21.

## Risks

- **An absent source is reported as empty.** This is the main risk of the item. AC-8 to AC-14 have a test for each state.
- **One record with a wrong date makes the range look wide.** The range is what the records say, and AC-16 has the description say that it proves no completeness.
- **Counting missing fields slows down loading.** AC-19 measures it. The limit is 60 seconds, and loading took between 5.3 and 26.6 seconds in the runs that `docs/ARCHITECTURE.md` records.
- **The agent reads the list as a verdict.** AC-16 has the description say that it is none.

## Open decisions

Nothing open

## Spec delta

### ADDED evidence-access: List the sources and their gaps

The read-only tool `list_sources` takes no argument and returns an entry for each source: the logs, the findings and the resource snapshot. An entry says whether the source is available, empty, absent or failed. For an available source it gives the scopes with their status, the earliest and latest time, the number of events, the counts of records that could not be parsed, are of an unknown kind or have no usable time, and each field that events lack, with their number. For the snapshot it names the resource types that are not in it, and gives no time range. An absent or failed source has no number of events, a failed one has a reason, and neither hides the others. An absent file of a source that has other files is named. A value that a source does not know is reported as not known, never as zero. The tool does not judge whether the evidence is enough.

### MODIFIED agent-instructions: Claude Code is the only supported host

Base: a7e7ad5a

`adapters/` holds one adapter, for Claude Code. An investigation started with `adapters/claude-code/start.sh` does not load the root `AGENTS.md` or `CLAUDE.md`, and offers the ten `sec_tools` tools and no others.

### MODIFIED reference-results: Detect changes in tool answers

Base: 6655bbe0

The repository stores the output of all ten tools for both AWS evidence bundles, covering every grouping mode and every input parameter. `npm test` compares current output with the stored results, offline, and fails naming the bundle, tool and arguments of each query that differs. It also fails when a stored result is missing or has no matching query.
