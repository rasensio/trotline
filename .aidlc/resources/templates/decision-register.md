# Decision register

<!-- aidlc:generated — framework-owned. Edits are overwritten by `aidlc update`. -->

The decisions that bind this whole project: one-way doors, new runtime or dev dependencies, new
services, and changes to a stated constraint. Smaller decisions stay in the knowledge graph.

## Rules

- An entry is numbered `ADR-0001` upward. Once an entry is on the main branch, its number is
  never renumbered or reused; a branch that collides takes the next free number before merging.
- A new entry is **Proposed**. Only the project owner's answer makes it **Accepted** (or
  **Rejected**). The status table holds the current status; an entry's own line records only
  the status it was written with.
- A reversed decision is a new entry that names the one it supersedes. The old entry's row in the
  status table becomes "Superseded by ADR-<m>"; its text is never edited.
- Before changing work an entry covers, read its "What would reopen it". Meeting that condition,
  or choosing an option it rejected, means asking whether to keep or supersede it first.
- Read this file head first: the status table, then only the entries the work touches.
- Never paste credentials, tokens or other secrets into an entry.

## Status

| ADR | Title | Status | Door |
|-----|-------|--------|------|

## Entry skeleton

Copy this below the last entry, then fill it in and add its row to the status table.

```markdown
## ADR-<nnnn>: <title>

- **Status when written:** Proposed (the status table holds the current status)
- **Door:** one-way | two-way
- **Supersedes:** ADR-<n> (delete this line when it supersedes nothing)
- **Date:** <YYYY-MM-DD>, <instance>

### Context

What forces the decision, in two or three sentences.

### Options considered

1. <option> — <what it costs, what it buys>
2. <option> — <what it costs, what it buys>

### Decision and reason

Which option, and why it beat the others.

### What would reopen it

The concrete condition under which this should be decided again.
```
