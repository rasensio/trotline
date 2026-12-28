# Requirements: correct the flow-log statement in the workflow guide

Source: `roadmap-item.md`.

**Flow logs** are VPC Flow Logs: records of network connections. A **bundle** is the folder of exported log files that the tool server reads. Flow logs are optional in a bundle, in the file `flow-logs.jsonl`.

## What happens today

Read in this branch at `c82c064`, which matches `main`:

- **The workflow guide is wrong.** `workflow/README.md:69-70` says that flow logs are not read by the tool server, so network activity is always a visibility gap. The roadmap item gives line 71; the text moved when live AWS was removed.
- **The tool does read them.** `network_search` (`tools/src/tools.ts:284-297`) searches the records that the backend loads from `flow-logs.jsonl` (`tools/src/backends/local-bundle.ts:260-262`).
- **A bundle without the file gives an empty result, not an error** (`tools/src/backends/local-bundle.ts:295`).
- **The guide contradicts itself.** Its phase table tells the agent to use `network_search` (`workflow/README.md:26-27`).
- **`docs/ARCHITECTURE.md:88-90` is correct.** It says that `network_search` reads `flow-logs.jsonl` when the bundle includes it, and that an empty result is a visibility gap, not proof that nothing happened.
- **No other file under `workflow/` or `docs/` has the error.** A search of both folders for flow logs, `network_search`, telemetry and "not read" wording found only the statement above.

## User story

- As an analyst who sets up or runs the agent, I want the workflow guide to say that network logs can be searched when the evidence includes them, so that I export them and do not overlook evidence I have.

## Acceptance criteria

- AC-1: The "Evidence sources and their limits" section of `workflow/README.md` says that `network_search` reads flow logs from `flow-logs.jsonl` when the bundle includes it, and that an empty result is a visibility gap, not proof that nothing happened. This agrees with `docs/ARCHITECTURE.md`.
- AC-2: No file under `workflow/` or `docs/` says that flow logs are not read or cannot be searched.

These match AC-1 and AC-2 of the roadmap item.

## Non-functional requirements

- **Security:** no code, permission, credential or data handling changes.
- **Performance, accessibility and compatibility:** not affected. One list item in a Markdown file changes.

## Out of scope

- Any change to a tool, prompt or permission.
- A test of the adapters' tool lists, which `20261227-host-adapters` covers.
- Files outside `workflow/` and `docs/`.
- `docs/product/prd.md:164`, which mentions flow-log support in "offline and live modes". It is a planning record and does not say that flow logs are not read.

No spec delta: the tool server already behaves this way, and only the guide changes.

Nothing open.
