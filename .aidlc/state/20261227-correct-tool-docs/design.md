# Design: correct the flow-log statement in the workflow guide

Source: `requirements.md`. The scope was set by the author in `roadmap-item.md`, `## Decisions`: only the workflow guide is left to correct.

## Summary

One list item in `workflow/README.md` is replaced, so that it says what `docs/ARCHITECTURE.md` already says about VPC Flow Logs. Tests keep the two guides in agreement. No tool, prompt or permission changes.

## Existing text and code this builds on

| What exists | What happens to it |
|---|---|
| `workflow/README.md:69-70`, in "Evidence sources and their limits" | Replaced. This is the wrong statement. |
| `docs/ARCHITECTURE.md:88-90` | Unchanged. It is correct, and is the model for the new text. |
| `tools/src/tools.ts:284-297`, `tools/src/backends/local-bundle.ts:260-275`, `:295` | Unchanged. Read again for this design: `network_search` searches `flow-logs.jsonl`, and a missing file gives an empty list. |
| `workflow/system-prompt.md:27-28`, `:34-37`, `:198-201` | Unchanged. It already tells the agent to use `network_search` and to treat an empty result as a visibility gap. |
| `tools/src/__tests__/guides.test.ts` | Extended. It already holds the tests for the guides' wording. |

`adapters/claude-code/prompt.md` does not need to be generated again: `compose-prompt.sh` does not read `workflow/README.md`.

## Components

### 1. The list item (AC-1, AC-2)

Today:

> - Network telemetry (VPC Flow Logs) isn't read by the tool server, so network activity such as data leaving the account is a visibility gap.

New:

> - Network telemetry (VPC Flow Logs) is read by `network_search` from `flow-logs.jsonl` when the bundle includes it. An empty result is a visibility gap, not proof that nothing happened.

The rest of the section stays as it is.

### 2. The test (AC-1, AC-2)

Two checks in `guides.test.ts`, the first run once for each guide, named with `20261227-correct-tool-docs/AC-1` and `/AC-2`:

- **AC-1:** in both guides, the item about VPC Flow Logs names `network_search` and `flow-logs.jsonl`, says "when the bundle includes it", and says that an empty result is a visibility gap, not proof that nothing happened.
- **AC-2:** no Markdown or HTML file under `workflow/` or `docs/` has a sentence saying that flow logs or network telemetry are not read or cannot be searched. The case first checks that both guides are in the list of files, so it cannot pass on an empty list.

Both checks must fail on the old text before the item is corrected.

Review added five cases that test the AC-2 check itself (`code-review.md`, F3, F4 and F8).

## Interfaces and data flow

Neither changes. No diagram is drawn, because no service, store, data flow or boundary changes.

## Decisions

1. **Use the architecture guide's wording, not a link to it.** The workflow guide lists every limit in full, so a reader finds the answer in place. *Rejected:* a link, which would make this item unlike the others.
2. **Add a small test.** The same error was in two guides and was corrected in only one of them, so a check that they agree is worth a few lines. *Rejected:* a one-time search, which would not notice if they differ again.

Neither is project-wide.

## Non-functional requirements

- **Security:** no code that runs in the product, credential, permission or data handling changes. Implementation needs no security confirmation.
- **Performance, accessibility and compatibility:** not affected.

## Risks

| Risk | How it is handled |
|---|---|
| The AC-2 test knows only some ways to word the error | Every mention of flow logs, network telemetry and `network_search` under `workflow/` and `docs/` was read for this design. Only `workflow/README.md:69-70` is wrong. |
| A true sentence with a condition, such as "Without the file, flow logs cannot be searched", fails the AC-2 test | Accepted. A comment on the check says to reword the sentence. |
| Rewording either guide later fails the AC-1 test | Intended: whoever changes one guide then checks the other. |

Nothing open.
