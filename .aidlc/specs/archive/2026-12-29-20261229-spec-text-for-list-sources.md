# Spec fold — 20261229-spec-text-for-list-sources

Folded on 2026-12-29 from `.aidlc/state/20261229-spec-text-for-list-sources/requirements.md`.

## Operations

- MODIFIED agent-instructions: Claude Code is the only supported host — a7e7ad5a → ec293cf4
- MODIFIED reference-results: Detect changes in tool answers — 6655bbe0 → 14893abf
- MODIFIED evidence-access: Count records that could not be read — 23b2d0ee → 8acf03ee

## Delta as written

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
