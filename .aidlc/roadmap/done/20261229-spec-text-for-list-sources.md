---
id: item-20261229-spec-text-for-list-sources
title: "Correct three spec sentences about list_sources"
created_at: 2026-12-29
source: agent
promoted_to: 20261229-spec-text-for-list-sources
depends_on: [item-20261227-list-sources]
history:
  - { status: inbox, at: 2026-12-29 }
  - { status: backlog, at: 2026-12-29 }
  - { status: in-progress, at: 2026-12-29 }
  - { status: done, at: 2026-12-29 }
requirements: []
milestone: none
run: autopilot
priority: 44
---
# Correct three spec sentences about list_sources

## Executive Summary

- **What it is** — Correct three sentences of the spec that the new `list_sources` tool makes untrue.
- **Who benefits** — Maintainers, and the agents that build roadmap items from the spec.
- **Customer value** — The spec describes the tools as they are.
- **Revenue** — None. This is upkeep.
- **Cost and risk** — Under an hour. No code changes.
- **Recommendation** — Do later — nothing that runs depends on these sentences.

## In plain words

We added a tenth tool, which lists the available log sources. Three sentences of the spec still describe the project without it. The tool, the manual and the agent's instructions are already right. This corrects the spec.

## Problem

The spec delta of `20261227-list-sources` did not cover these requirements, and its review found them too late to change without an amendment:

- `.aidlc/specs/agent-instructions.md`, "Claude Code is the only supported host": the adapter offers "the nine `sec_tools` tools".
- `.aidlc/specs/reference-results.md`, "Detect changes in tool answers": the repository stores the output of "all nine tools".
- `.aidlc/specs/evidence-access.md`, "Count records that could not be read": "every answer from that source includes `coverage`". `list_sources` never has `coverage`. It gives the same counts in the entry of each source.

## Who it's for

Maintainers, and the agents that read the spec.

## What success looks like

Each of the three requirements is true of the tools on `main`.

## Acceptance criteria

- AC-1: Both counts of tools in the spec match the number of tools that the server offers when this item is built.
- AC-2: "Count records that could not be read" says that `list_sources` has no `coverage` and gives the counts in the entry of each source, also when they are zero.
- AC-3: The spec is changed only through `MODIFIED` blocks in this item's spec delta. Nothing else in the three requirements changes its meaning.
- AC-4: No file under `tools/src/`, `workflow/` or `adapters/` changes, except a test if one is added.

## Out of scope

Changing what any tool returns. Archived specs, which record the past.

## Research

- `20261227-list-sources`, `unattended-stops.md` entry 17, and its `code-review.md` F4 and F5, name the three sentences.
- Later items may add tools before this one is built, so AC-1 gives no fixed number.

## Challenge

An item for three sentences is a lot of process. Rodrigo chose on 2026-12-29 to merge the tool first and correct the spec later, instead of amending the requirements before the merge. If an earlier item changes the same requirements, it can correct them, and this item shrinks or is dropped.

## Received from

Instance `20261227-list-sources`, 2026-12-29: `unattended-stops.md` entry 17.
