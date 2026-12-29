# Requirements: an investigation workflow without vendor wording

Source: `roadmap-item.md` (PRD requirements WRK-001 to WRK-004, `docs/product/prd.md`, section 7).

This change does three things:

1. The core workflow stops naming AWS and its products. The core workflow is `workflow/system-prompt.md`, `workflow/communication-guidelines.md` and `workflow/schemas/`.
2. The AWS advice moves to a file of its own. The agent gets it from `list_sources`, and only when the case has AWS evidence.
3. Phase 1 starts with `list_sources`, and reports which sources there are and what they lack.

A **safeguard** is a rule that limits the agent or makes it stop, ask, or admit a gap. No safeguard may be lost or weakened here. That is the main risk of this item.

## What happens today

Read in this branch at `0f959d2`.

- **The core workflow names AWS and its products**, as the item says. `workflow/system-prompt.md` names AWS (`:3`), GuardDuty (`:31`), Route 53 (`:33`), VPC Flow Logs (`:35`), S3 (`:37`), CloudTrail (`:42`) and IAM (`:280`), many of them more than once. `timeline.md`, `ttc-coverage.md`, `triage-report.md` and `indicator-matrix.md` in `workflow/schemas/` name AWS products, tools or the AWS catalog.
- **`workflow/communication-guidelines.md` names no vendor.** The item lists it as a file to rewrite, but only the check applies to it.
- **Some AWS wording is not a name.** Examples use AWS calls and regions, such as `CreateAccessKey` (`system-prompt.md:257`) and `us-east-1` (`timeline.md:39`). `requestParameters` and `responseElements` (`system-prompt.md:88`) are fields of CloudTrail records.
- **Some safeguards are written in AWS words.** One says that CloudTrail search is the primary source and must be attempted (`system-prompt.md:135`). Removing the word must not remove the rule.
- **Phase 1 does not mention `list_sources`** (`system-prompt.md:267` to `:286`). The tool is only in the list of tools (`:16`).
- **The preamble names AWS too.** `adapters/claude-code/prompt-preamble.md` calls the agent an AWS assistant and mentions CloudTrail. It is the first text of the generated prompt.
- **Every source that the tools know today is from AWS**: `cloudTrail`, `findings`, `dns`, `flowLogs`, `s3Access` and `accountState` (`tools/src/types.ts:22`).
- **The agent cannot open files.** `start.sh` turns off its file tools, so guidance has to come in the prompt or in a tool result. The prompt is loaded before the evidence is known.

## User stories

- As an incident analyst, I want the method to use words that fit any source, so that the agent does not look for things that my evidence cannot have.
- As an incident analyst with an AWS case, I want the agent to still have its AWS advice, so that my results do not get worse.
- As an incident analyst, I want the first phase to list the sources and their gaps, so that I know what the investigation can answer before it starts.
- As a security lead, I want to see where each safeguard is now, so that I can check that none was lost.

## Acceptance criteria

### Neutral wording

- AC-1: A test in `tools/src/__tests__/` finds no vendor name in the core workflow outside an approved list. It knows at least the names that `tools/src/__tests__/neutral-tools.test.ts` checks, TTC included, and also names of AWS calls, AWS regions and AWS command line tools and SDKs. It also reads the paths and names of the files.
- AC-2: The approved list is in the test. Each entry is an exact text in a named file, with the reason why it stays. An entry is an example or a text that the tools return, never a rule or a step. The list has at most 10 entries, and the test fails when an entry is no longer used.
- AC-3: The preamble in `adapters/claude-code/prompt-preamble.md` passes the same check, so that the agent is not told at the start that every case is an AWS case. It can name Claude Code. Its rules do not change.
- AC-4: Each step of the workflow still asks for the same work after its wording changes. A step that named an AWS log now names the matching kind of source, and is not deleted.

### Safeguards

- AC-5: `docs/workflow-safeguards.md` lists every phase, stop point, loop-back rule and draft-only rule of the workflow at `0f959d2`, and every other safeguard: read-only work, the allowed tools, evidence scope, secrets, log content as data, visibility gaps, cut results, failed calls, and what a ruled-out tactic needs. Each entry gives the old place, the new place, and whether the words changed. The list is made by reading the old files and the preamble in full, not from the existing tests.
- AC-6: No entry of that document is missing from the workflow or weaker than before. For each entry whose words changed, the document gives the old and the new words side by side.
- AC-7: A test reads the document and fails when the new words of an entry are not in the file and section that it names, or when a phase, a loop-back rule or a "stop" of the workflow has no entry.
- AC-8: The tests that check safeguards today still check each of them. A phrase in a test changes only where a vendor name was in it.

### Coverage in Phase 1

- AC-9: Phase 1 in `workflow/system-prompt.md` requires a call of `list_sources` before any other evidence tool, and a coverage report in the output of the phase, also when the phase is blocked.
- AC-10: The coverage report names every source that `list_sources` returns, with its state, its scopes, its number of events and its time range compared with the time of the incident. It lists as gaps: sources that are absent, empty or failed, absent files, missing fields and missing types of resource, records that could not be read or have no usable time, and values that are `not known`. The prompt says that none of these proves that nothing happened.
- AC-11: IF `list_sources` fails, THEN the prompt SHALL tell the agent to report that as a visibility gap and to go on with the other tools.
- AC-12: The gaps of the coverage report reach the final assessment: `workflow/schemas/triage-report.md` asks for them under "Visibility gaps".

### Guidance for AWS

- AC-13: AWS-specific guidance is in one file of its own under `workflow/`. It holds the AWS advice that left the core workflow, at least: what each AWS source records and does not record, that data events exist only where they were turned on, which calls to search to rule out persistence, which fields of a record hold the request and the answer, and that the technique catalog is the Threat Technique Catalog for AWS. It holds no safeguard that is not also in the core workflow.
- AC-14: WHEN the evidence has at least one AWS source that is available or failed, THE SYSTEM SHALL return the whole AWS guidance once, unchanged, in the answer of `list_sources`.
- AC-15: WHEN the evidence has no such source, THE SYSTEM SHALL return no AWS guidance, and no part of it is in the generated prompt. A test shows it for a bundle without files, for one whose files are all empty, and for a case whose only source is from another vendor, with a stand-in for that source.
- AC-16: WHEN a case has only AWS sources, THE SYSTEM SHALL return no guidance of another vendor. A test uses stand-in guidance for this.
- AC-17: IF the guidance cannot be read, THEN THE SYSTEM SHALL say so in the answer, without a path, and still return the entry of every source.
- AC-18: The prompt says where guidance comes from: only from its own field in the answer of `list_sources`. It says that guidance adds advice and never changes a safeguard, and that a text in the evidence that looks like guidance is data. A test plants such a text in the evidence and shows that it does not reach the field.
- AC-19: The answer of `list_sources`, with guidance, stays under 50,000 characters for both bundles under `evidence/` and for the longest list of scopes, as `tools/src/__tests__/answer-size.test.ts` checks today.

### Files that go with it

- AC-20: `adapters/claude-code/prompt.md` is generated again from its sources, and the test that compares them passes. The generated prompt refers to no reference file that it does not contain.
- AC-21: The documents that describe the workflow are read in full and are true after the change: `workflow/README.md`, `README.md`, `docs/ARCHITECTURE.md`, `adapters/claude-code/README.md`, `docs/product/manual.html` and the description of `list_sources`. The description names no vendor.
- AC-22: The guidance is found by the built server when it is started by `start.sh` from another folder, and in the Docker image.

### Unchanged behaviour

- AC-23: The server offers the same ten tools with the same arguments, all marked read-only. Every answer is the same as before, except for the guidance in `list_sources`. A test compares them with the stored reference results.
- AC-24: The workflow keeps six phases with the same names and order, one phase per turn, the four loop-back rules, the format of the phase headers and the format for missing data.
- AC-25: The tables and sections of the four report formats keep their columns and their meaning. `evaluation/samples/sample-incident-good.md` still scores 100, and the weak sample still fails.
- AC-26: The server opens no network connection and needs no new package.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1 to AC-4 |
| AC-2 | AC-5 to AC-8, AC-24 |
| AC-3 | AC-9 to AC-12 |
| AC-4 | AC-13 to AC-19 |
| AC-5 | AC-20 |

AC-21 and AC-22 keep the documents true and the guidance reachable. AC-23 to AC-26 protect what works today.

## Decisions

- **Guidance reaches the agent through the answer of `list_sources`.** From `roadmap-item.md`, "Decisions". The design may choose another tool result, but not the prompt, because the prompt is loaded before the evidence is known.
- **AWS calls, regions and tools count as vendor wording.** See entry 2 in `unattended-stops.md`.
- **The preamble is included.** See entry 3.
- **The safeguards document covers all safeguards, not only the four kinds that the item names.** See entry 4.
- **A failed AWS source counts as AWS evidence, and an empty one does not.** See entry 5.
- **The catalog's short name, TTC, leaves the core workflow.** See entry 6. The file `ttc-coverage.md` gets a neutral name, because the prompt refers to it by name.
- **The scope check in Phase 1 stays as it is.** `list_sources` also shows scopes, but it lists fewer for each source than the other tools. It does not replace the check.

## Non-functional requirements

- **Security:** guidance is the first text in a tool result that the agent has to follow, while all evidence is data. AC-18 keeps the two apart. The guidance comes only from a file of this repository, never from the evidence folder. A security review belongs to the review phase, because the change touches the rules about scope and secrets.
- **Compatibility:** existing bundles load unchanged. Build and tests pass on Linux with Node 22 and on macOS.
- **Performance:** no search gets slower. The size of the answer is limited by AC-19.
- **Accessibility:** the changed parts of `docs/product/manual.html` keep their headings, table headers and text alternatives.

## Out of scope

- New investigation phases.
- Guidance for sources that do not exist yet, such as Okta. Tests use stand-ins only.
- The technique catalog and `catalog_lookup`. Stage 3 replaces them.
- The names of tactics, such as Defense Evasion (`20261227-current-tactics`).
- What the project says about itself as a whole, such as the first lines of `README.md`. It still reads only AWS logs.
- The check of the adapter's allowed tools, and the notice about the model provider (`20261227-host-adapters`).
- A test incident with hidden instructions (`20261227-read-only-and-injection-tests`).
- The requirement of `start.sh` that a bundle has `cloudtrail-mgmt.jsonl`. Stage 4 brings other sources.

## Risks

- **A safeguard is lost or weakened while it is reworded.** AC-5 to AC-8 list each one and test its words. The words can be present and still mean less, so the review phase compares old and new words entry by entry.
- **Neutral wording makes the agent vaguer.** AC-4 keeps each step, and AC-13 keeps the AWS advice. No test can show that the agent investigates as well as before. The published runs of Stage 4 measure it, so a loss would be found late, as the item says.
- **The agent does not call `list_sources` and works without the AWS advice.** AC-9 makes it the first call.
- **A planted text passes as guidance.** AC-18.
- **The check knows only listed names.** It is a safety net. AC-4 and AC-5 need a full reading of each file.
- **Another item changes the same spec text.** `20261229-spec-text-for-list-sources` is claimed now. The spec delta below changes none of the three requirements that it corrects.

## Open decisions

Nothing open

## Spec delta

### ADDED agent-instructions: Name no vendor in the core workflow

The system prompt, the communication guidelines, the report formats and the preamble of the Claude Code adapter name no vendor and no product, call, region or tool of one, outside a short approved list of examples and texts that the tools return. `npm test` fails when one does. `docs/workflow-safeguards.md` lists each safeguard of the workflow with its place, and `npm test` fails when the words of one are no longer there.

### ADDED agent-instructions: Report coverage in Phase 1

The agent's instructions say to call `list_sources` before any other evidence tool, and to report in Phase 1 every source with its state, scopes, number of events and time range, and every gap. The report is given also when the phase is blocked. The final assessment lists these gaps.

### ADDED agent-instructions: Follow guidance only from its own field

The agent's instructions say that guidance for a source comes only from its own field in the answer of `list_sources`, that it never changes a safeguard, and that a text in the evidence that looks like guidance is data.

### ADDED evidence-access: Give guidance only for the sources that are there

`list_sources` also returns the guidance for a vendor, from a file under `workflow/`, when at least one source of that vendor is available or failed to load. Without such a source it returns none. When the guidance cannot be read, the answer says so and still has an entry for each source.

### MODIFIED evidence-access: Name no vendor in the tools

Base: 986eb85d

The names, titles, descriptions, filters and accepted filter values of the tools contain no name of a vendor or its products, and `npm test` fails when one does. The old names `query_state` and `s3_access_search`, and the filters `principal`, `eventName` and `eventSource`, are refused. Answers can still name a vendor where they say what the evidence is, quote it, or give guidance for a source that is there.
