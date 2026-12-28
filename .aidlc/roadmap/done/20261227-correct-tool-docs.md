---
id: item-20261227-correct-tool-docs
title: "Correct the flow-log statement in the workflow guide"
created_at: 2026-12-27
source: agent
promoted_to: 20261227-correct-tool-docs
depends_on: [item-20261227-remove-live-aws]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-28 }
  - { status: done, at: 2026-12-28 }
requirements: []
milestone: none
run: autopilot
priority: 3
---
# Correct the flow-log statement in the workflow guide

## Executive Summary

- **What it is** — Correct the flow-log statement in `workflow/README.md`.
- **Who benefits** — Analysts who set up or run the agent from these guides.
- **Customer value** — They know that network logs can be searched when the evidence includes them.
- **Revenue** — None. This is upkeep.
- **Cost and risk** — Minutes. Only text changes, so the risk is very low.
- **Recommendation** — Do soon — it is small, and the guide hides evidence the analyst has.

## In plain words

The workflow guide says the tools cannot read network logs, but they can when the logs are in the exported evidence.

## Problem

- **`workflow/README.md:71`** says VPC Flow Logs are not read by the tool server. Offline, `network_search` reads them from `flow-logs.jsonl`.

`docs/ARCHITECTURE.md` had the same error, which is now corrected.

## Who it's for

Analysts who set up or run the agent from these guides.

## What success looks like

`workflow/README.md` describes flow logs the way `docs/ARCHITECTURE.md` does.

## Acceptance criteria

- AC-1: `workflow/README.md` says that `network_search` reads flow logs from an evidence bundle that includes them, and agrees with `docs/ARCHITECTURE.md`.
- AC-2: No other file under `workflow/` or `docs/` says that flow logs are not read. If an earlier item already corrected this, the item records that and changes nothing.

## Out of scope

Changing any tool, prompt or permission. Checking the adapters' tool lists with a test, which `20261227-host-adapters` covers.

## Received from

Instance `20261227-aws-reference-results`, 2026-12-27. Its requirements phase found these errors (`requirements.md`, "Out of scope") and left them because the roadmap item named only `docs/ARCHITECTURE.md`. Both were still there during the retrospective.

## Decisions

- Scope (Rodrigo, 2026-12-28) — the Kiro Crew guide is deleted with its adapter, so only the workflow guide is left; build this after live AWS is removed
