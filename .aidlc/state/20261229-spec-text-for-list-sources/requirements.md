# Requirements: correct three spec sentences about list_sources

Source: `roadmap-item.md`.

The **spec** is the set of files in `.aidlc/specs/` that say what the system does today. A **spec delta** is the list of changes at the end of this file. The close-out of this item writes them into the spec. `coverage` is the field in which a tool answer counts the records that could not be read.

## What happens today

Read in this branch at `e17e93f`, which matches `main`:

- **The server offers ten tools.** They are registered in `tools/src/tools.ts:306-613`, and `tools/src/__tests__/neutral-tools.test.ts:80` lists them by name.
- **The Claude Code adapter offers all ten** and no others (`adapters/claude-code/start.sh`, `--tools ""` and `--allowedTools "mcp__sec_tools__*"`). `.aidlc/specs/agent-instructions.md`, "Claude Code is the only supported host", says nine.
- **The repository stores results of all ten** for both bundles: each folder in `evaluation/reference-results/` has a folder for each tool. `.aidlc/specs/reference-results.md`, "Detect changes in tool answers", says nine.
- **`list_sources` never has `coverage`.** It gives the counts in the entry of each source that it could read, also when they are zero (`tools/src/list-sources.ts`, `eventsEntry` and `snapshotEntry`). An absent or failed source has no counts. The snapshot has only the count of unknown kinds. `.aidlc/specs/evidence-access.md`, "Count records that could not be read", says that every answer has `coverage`.
- **Three more tools never have `coverage`,** which the roadmap item does not say: `get_original`, `inventory_search` and `catalog_lookup` (`tools/src/tools.ts:438-545`). They do not give the counts at all. The guides already say so (`README.md:184-186`, `workflow/README.md:75-77`).

## User story

- As a maintainer, or an agent that builds a roadmap item from the spec, I want the spec to describe the tools as they are, so that I do not build or review against a false statement.

## Acceptance criteria

- AC-1: The number of tools in "Claude Code is the only supported host" and in "Detect changes in tool answers" equals the number of tools that the server offers when this item is built. Today that is ten.
- AC-2: "Count records that could not be read" says that `list_sources` has no `coverage` and gives the counts in the entry of each source that it could read, also when they are zero.
- AC-3: "Count records that could not be read" says that `get_original`, `inventory_search` and `catalog_lookup` have no `coverage` and do not give the counts.

### Unchanged behaviour

- AC-4: The spec changes only through the three `MODIFIED` blocks below. Apart from what AC-1 to AC-3 name, each block has the same text as the requirement it replaces.
- AC-5: No file under `tools/src/`, `workflow/` or `adapters/` changes, except a test if one is added.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1 |
| AC-2 | AC-2 |
| AC-3 | AC-3, AC-4 |
| AC-4 | AC-5 |

## Decisions

- **The three other tools without `coverage` are named too.** The item asks that each requirement is true of the tools. With an exception for `list_sources` only, the corrected sentence would still be false. See entry 2 in `unattended-stops.md`.

## Non-functional requirements

- **Security:** no code, permission, credential or data handling changes.
- **Performance, accessibility and compatibility:** not affected. Only Markdown changes.

## Notes for the next phases

- The files in `.aidlc/specs/` change at the close-out, not during implementation. Until then, check the criteria on the blocks below, or on a copy with the delta folded in.
- If another item adds a tool or changes one of these requirements first, `aidlc spec fold` or AC-1 shows it, and the delta needs an amendment.

## Out of scope

- Changing what any tool returns.
- The guides and the agent's prompt, which are already right.
- Archived specs and finished instances, which record the past.

Nothing open.

## Spec delta

### MODIFIED agent-instructions: Claude Code is the only supported host

Base: a7e7ad5a

`adapters/` holds one adapter, for Claude Code. An investigation started with `adapters/claude-code/start.sh` does not load the root `AGENTS.md` or `CLAUDE.md`, and offers the ten `sec_tools` tools and no others.

### MODIFIED reference-results: Detect changes in tool answers

Base: 6655bbe0

The repository stores the output of all ten tools for both AWS evidence bundles, covering every grouping mode and every input parameter. `npm test` compares current output with the stored results, offline, and fails naming the bundle, tool and arguments of each query that differs. It also fails when a stored result is missing or has no matching query.

### MODIFIED evidence-access: Count records that could not be read

Base: 23b2d0ee

When a source has records that could not be parsed, are of an unknown kind or have no usable time, every answer from that source includes `coverage` with the three counts, except in four tools that never have `coverage`. `list_sources` gives the counts that apply in the entry of each source that it could read instead, also when they are zero. `get_original`, `inventory_search` and `catalog_lookup` do not give them. In `evidence_search` and `evidence_aggregate`, `coverage` is a list with an entry for each such source that was searched. The counts are for the whole source and quote no record. When there are none, `coverage` is left out.
