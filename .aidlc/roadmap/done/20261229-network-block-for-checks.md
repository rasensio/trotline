---
id: item-20261229-network-block-for-checks
title: "Write down a tested way to run the checks without a network"
created_at: 2026-12-29
source: agent
promoted_to: 20261229-network-block-for-checks
depends_on: []
history:
  - { status: inbox, at: 2026-12-29 }
  - { status: backlog, at: 2027-01-01 }
  - { status: in-progress, at: 2027-01-01 }
  - { status: done, at: 2027-01-02 }
requirements: []
milestone: none
run: autopilot
priority: 35
---
# Write down a tested way to run the checks without a network

## Executive Summary

- **What it is** — Add to `AGENTS.md` the settings that really block the network on macOS, and a check that they do.
- **Who benefits** — Maintainers, and the agents that build roadmap items.
- **Customer value** — "Passes without a network" in a record is true.
- **Revenue** — None. This is upkeep.
- **Cost and risk** — Under an hour. No product code changes.
- **Recommendation** — Do now — two items in a row began with a block that let connections through.

## In plain words

Many changes must show that the tests pass without the internet. Each time, an agent writes its own way to cut the connection, and a plausible one leaves it open. This writes down one that works and how to check it.

## Problem

Roadmap items often require that `npm run build` and `npm test` pass without a network. No file says how to block it. `20261227-mapping-packs` and `20261227-current-tactics` each had a first run that did not count, because its block let connections through.

The cause was reproduced on macOS on 2026-12-29 with `sandbox-exec`:

| Rule after `(allow default)` | `curl https://example.com` | Node to `1.1.1.1:443` | Node to this computer |
|---|---|---|---|
| `(deny network*)` and `(allow network* (local ip "localhost:*"))` | fails, name not found | **connects** | works |
| `(deny network-outbound)`, `(allow network-outbound (remote ip "localhost:*"))` and `(allow network-outbound (remote unix-socket))` | fails | refused (`EPERM`) | works |

In the first row `curl` fails only because it cannot look up the name. So a failed `curl` to a name does not show that the network is blocked.

## Who it's for

Maintainers and agents that check a change on macOS.

## What success looks like

Whoever has to run the checks without a network copies one block that works, and sees that it works before the run.

## Acceptance criteria

- AC-1: `AGENTS.md` gives the rules of the second row, with the command that runs the build and the tests under them.
- AC-2: It says to first try a connection to an address, not only to a name, and that the run does not count when it succeeds.
- AC-3: The commands were run as written on macOS, and the record gives their output.

## Out of scope

A block for Linux or CI. Changing what the tests do.

## Research

- `.aidlc/state/20261227-current-tactics/code-complete.md` and `.aidlc/state/20261227-mapping-packs/code-complete.md`, "Checks": both name the first run that did not count.
- A search of `AGENTS.md`, `CONTRIBUTING.md`, `docs/`, `tools/` and the roadmap found no such instructions.
- `tools/src/__tests__/offline.test.ts` checks what the server does. It does not block the network for a test run.

## Challenge

Both items noticed the open block themselves and ran again, so the loss was one test run each. `sandbox-exec` is marked as deprecated by Apple and could go away.

No answer given: this was written unattended.

## Received from

Instance `20261227-current-tactics`, 2026-12-29: `code-complete.md`, "Checks", and `retrospective.md`, "What surprised us?".
