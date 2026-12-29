# Design: correct three spec sentences about list_sources

Source: `requirements.md`.

## Summary

The change is the spec delta at the end of `requirements.md`. The close-out folds it into `.aidlc/specs/`. Nothing else in the repository changes: no code, guide, prompt or test. What is left to build is a check that the new text is true of the tools and changes nothing more than it should.

To **fold** is to replace each requirement in the spec with its block in the delta (`aidlc spec fold`).

## Existing text and code this builds on

Read again for this design:

| What exists | What it shows | What happens to it |
|---|---|---|
| `.aidlc/specs/agent-instructions.md:14`, `.aidlc/specs/reference-results.md:9`, `.aidlc/specs/evidence-access.md:44` | The three false statements | Replaced at the close-out |
| `tools/src/tools.ts`, the ten calls of `registerTool` from line 305 | The server offers ten tools | Unchanged |
| `tools/src/tools.ts`, `coverageField` and `coverageOfEach` (lines 41-53) | The only code that adds `coverage`. `evidence_search`, `evidence_aggregate`, `list_findings` and the three log searches use it. The other four tools do not. | Unchanged |
| `tools/src/list-sources.ts`, `eventsEntry`, `snapshotEntry` and `entryOf` | An entry has its counts also when they are zero. The snapshot has only `unknownKind`. An absent or failed source has none. | Unchanged |
| `evaluation/reference-results/` | Ten folders, one for each tool, in both bundles | Unchanged |

No new component is needed.

## Components

### 1. The three `MODIFIED` blocks (AC-1, AC-2, AC-3, AC-4)

They are complete in `requirements.md`, `## Spec delta`, and are not repeated here. This design was tried on a copy of `.aidlc/`: the fold succeeds, all three `Base` revisions match, and the difference is:

- "nine" becomes "ten" in two requirements;
- the sentence about `coverage` gets its exception, and two sentences follow it;
- the fold updates the "Last changed by" line of each requirement.

### 2. The check (AC-1 to AC-5)

It runs once in implementation, and `code-complete.md` records the commands and their output:

1. Fold the delta on a copy of `.aidlc/` outside the repository, and read the difference. It has only the changes above (AC-4).
2. Start the built server with an MCP client and count the tools it lists. Compare the number with the folded text and the folders of stored results. `adapters/claude-code/start.sh` allows `mcp__sec_tools__*`, so it offers every tool of the server (AC-1).
3. Call all ten tools on `tools/src/__tests__/fixtures/incomplete-bundle/`, which has records that cannot be read. `coverage` is in the answers of the six search tools whose source has such records, and never in those of `list_sources`, `get_original`, `inventory_search` and `catalog_lookup`. The entries of `list_sources` have the counts, also when zero. This bundle has no snapshot, so call `list_sources` and `inventory_search` on the sample bundle too (AC-2, AC-3).
4. `git diff --name-only main...HEAD` lists nothing under `tools/src/`, `workflow/` or `adapters/` (AC-5).

If step 2 or 3 disagrees with the delta, the delta needs an amendment. The tools are not changed.

## Interfaces and data flow

Neither changes. No diagram is drawn, because no service, store, data flow or boundary changes.

## Decisions

1. **No new test in `npm test`.** The spec changes only at the close-out, after the pull request, so a test that compares the spec with the server would fail on this branch until then. Existing tests already hold the facts: `neutral-tools.test.ts` lists the ten tools, and `list-sources-docs.test.ts` checks that the guides name the four tools without `coverage`. *Rejected:* a test that reads the delta in this instance's `requirements.md`, because it would check a finished record for ever.
2. **Keep the number of tools in the text.** AC-1 asks for the right number. *Rejected:* "every tool", which could not go stale but would change more of the text than was agreed.

Neither is project-wide.

## Non-functional requirements

- **Security:** no code, credential, permission or data handling changes. Implementation needs no security confirmation. The check uses only the made-up evidence in the repository.
- **Performance, accessibility and compatibility:** not affected.

## Risks

| Risk | How it is handled |
|---|---|
| Another item adds a tool before the close-out | The check counts the tools again on this branch, and testing repeats the count. Then the delta needs an amendment. |
| Another item changes one of the three requirements first | `aidlc spec fold` compares the `Base` revisions and shows it. |
| The number goes stale again when a later item adds a tool | Accepted. That item's own spec delta has to cover it. |

Nothing open.
