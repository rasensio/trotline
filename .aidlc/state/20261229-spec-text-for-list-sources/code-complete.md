# Code complete: correct three spec sentences about list_sources

## What was built

No code. The change is the spec delta in `requirements.md`, which the close-out folds into `.aidlc/specs/`. T1 checked it, and it needs no amendment.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the task.

## What was checked

On macOS with Node 24.15.0, after `npm ci` and `npm run build`, on ed97a29:

| Check | Result | Criteria |
|---|---|---|
| `aidlc spec fold 20261229-spec-text-for-list-sources` on a copy of `.aidlc/` outside the repository | Succeeds. The three `Base` revisions match: `a7e7ad5a`, `6655bbe0`, `23b2d0ee`. | AC-4 |
| `git diff --word-diff` on that copy | "nine" becomes "ten" twice. The sentence about `coverage` gets its exception and two sentences follow it. The three "Last changed by" lines change. The fold also adds its archive file. Nothing else differs. | AC-4 |
| An MCP client lists the tools of the built server | 10 | AC-1 |
| Folders in `evaluation/reference-results/` | 10 for each of the two bundles | AC-1 |
| All ten tools called on three bundles | See below. It agrees with the delta. | AC-2, AC-3 |
| `git diff --name-only main...HEAD -- tools/src workflow adapters` | Lists nothing | AC-5 |
| `npm test` | 2,368 tests in 63 files pass | |

### The calls

The third bundle is a temporary copy of the first with the snapshot of the sample incident, to which two records of an unknown kind were added. The design does not ask for it. Without it, no call would show that `inventory_search` has no `coverage` when its own source has such records.

| Tool | `incomplete-bundle` | `sample-incident` | `incomplete-bundle` with a snapshot |
|---|---|---|---|
| `evidence_search`, `evidence_aggregate` | `coverage`, a list | none | `coverage`, a list |
| `list_findings`, `dns_search`, `network_search`, `data_access_search` | `coverage` | none | `coverage` |
| `list_sources`, `get_original`, `inventory_search`, `catalog_lookup` | none | none | none |

The entries of `list_sources`:

| Source | `incomplete-bundle` | `sample-incident` | `incomplete-bundle` with a snapshot |
|---|---|---|---|
| Each of the four logs, and the findings | `notParsed` 0, `unknownKind` 0, `noUsableTime` 1 | all three 0 | as in the first |
| Snapshot | absent, no counts | `unknownKind` 0 only | `unknownKind` 2 only |

## Not checked

- **A real Claude Code session.** That the adapter offers all ten tools was read in `adapters/claude-code/start.sh`, which allows `mcp__sec_tools__*` and turns off the built-in tools.
- **A failed source.** That it has no counts was read in `tools/src/list-sources.ts`.

## Differences from the design

None, apart from the third bundle.

## Cross-check

`aidlc cross-check` found no gaps between the requirements, design and tasks.
