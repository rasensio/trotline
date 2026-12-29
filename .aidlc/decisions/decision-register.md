# Decision register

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
| ADR-0001 | Read YAML with the package `yaml` | Proposed | two-way |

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

## ADR-0001: Read YAML with the package `yaml`

- **Status when written:** Proposed (the status table holds the current status)
- **Door:** two-way
- **Date:** 2026-12-29, 20261227-sigma-import

### Context

`npm run catalog:suggest` reads Sigma rules, which are YAML files from outside the project. Node.js has no YAML parser, and the project has no package that does this. The requirements allow at most one new package, which the tool server must not load.

### Options considered

1. `yaml` 2.9.1 as a development dependency with an exact version. One package more for whoever builds the project. It has no dependencies, limits the expansion of aliases, can keep every value as text, and can return maps as `Map`, so a key cannot change a prototype.
2. `js-yaml` 5.6.2. Also common, but it brings a second package, `argparse`.
3. A small reader of our own. No package, but YAML has many forms. A rule that is read wrongly gives a wrong link, and the project would have to maintain the reader.
4. Accept only JSON. No package, but users would have to convert the published rules first, which the requirements do not intend.

### Decision and reason

Option 1. It is the only option that reads the published files as they are, adds a single package, and has the limits that files from outside need. On 2026-12-29 `npm audit` reported no advisory. Tried on hostile input, it refused aliases that expand without limit and very deep nesting, and `__proto__` stayed an ordinary key. Only `catalog/sigma-files.ts` imports it, so it can be replaced there.

### What would reopen it

An advisory for `yaml` without a corrected version, the end of its maintenance, or a need to read YAML in the tool server.
