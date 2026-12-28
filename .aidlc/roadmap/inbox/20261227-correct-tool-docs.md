---
id: item-20261227-correct-tool-docs
title: "Correct two guides that describe the tools wrongly"
created_at: 2026-12-27
source: agent
promoted_to: null
depends_on: []
history:
  - { status: inbox, at: 2026-12-27 }
requirements: []
milestone: none
---
# Correct two guides that describe the tools wrongly

## Executive Summary

- **What it is** — Correct the flow-log statement in `workflow/README.md` and the number of tools in `adapters/kiro-crew/IMPORT.md`.
- **Who benefits** — Analysts who set up or run the agent from these guides.
- **Customer value** — They know that network logs can be searched offline, and how many tools they are approving.
- **Revenue** — None. This is upkeep.
- **Cost and risk** — Minutes. Only text changes, so the risk is very low.
- **Recommendation** — Do soon — it is small, and one of the errors is in the advice on what to approve.

## In plain words

Two guides are out of date. One says the tools cannot read network logs, but they can when the logs are in the exported evidence. The other says there are five tools when there are eight.

## Problem

- **`workflow/README.md:71`** says VPC Flow Logs are not read by the tool server. Offline, `network_search` reads them from `flow-logs.jsonl`. Only live mode does not collect them.
- **`adapters/kiro-crew/IMPORT.md:230` and `:241`** say "five read-only tools". The server has eight, and `adapters/kiro-crew/agent.json` allows all of them. Line 241 is the advice on automatic approval for unattended runs, where a call that needs approval is denied. Someone who approves only five tools would lose the other three.

`docs/ARCHITECTURE.md` had the same two errors, which are now corrected.

## Who it's for

Analysts who set up or run the agent from these guides.

## What success looks like

`workflow/README.md` describes flow logs the way `docs/ARCHITECTURE.md` does, for offline and live modes. `adapters/kiro-crew/IMPORT.md` gives the right number of tools, or names none.

## Out of scope

Changing any tool, prompt or permission. Checking the adapters' tool lists with a test, which `20261227-host-adapters` covers.

## Received from

Instance `20261227-aws-reference-results`, 2026-12-27. Its requirements phase found these errors (`requirements.md`, "Out of scope") and left them because the roadmap item named only `docs/ARCHITECTURE.md`. Both were still there during the retrospective.
