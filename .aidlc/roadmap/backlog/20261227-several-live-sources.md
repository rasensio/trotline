---
id: item-20261227-several-live-sources
title: "Use several live sources in one case"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-connector-interface]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [CON-006]
milestone: stage-5
run: autopilot
priority: 31
---
# Use several live sources in one case

## Executive Summary

- **What it is** — Let one case query several live sources, and carry on when one of them fails.
- **Who benefits** — Incident analysts.
- **Customer value** — An outage in one product does not stop the investigation.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 5.
- **Cost and risk** — Days. The main risk is hiding a failed source.
- **Recommendation** — Do now — it depends only on the interface.

## In plain words

A case may need several live systems at once. If one is down, the tool should carry on with the rest and say clearly what it could not reach.

## Problem

The server runs with exactly one backend, chosen at start.

## Who it's for

Incident analysts.

## What success looks like

Several sources answer one query, and a failure appears as a gap.

## Acceptance criteria

- AC-1: Configuration read by `tools/src/config.ts` accepts several live sources, and still accepts today's single-source settings.
- AC-2: Tests in `tools/src/__tests__/` use two fake connectors. When one fails or times out, results from the other are returned and the failure is reported as a gap.
- AC-3: `list_sources` shows the state of each source.
- AC-4: Credentials for one source are never passed to another.

## Out of scope

Mixing offline and live evidence in one case.

## Research

- Requirements CON-006: `docs/product/prd.md`, section 7, Stage 5 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `tools/src/config.ts`, `tools/src/index.ts`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

With only AWS connected there is nothing to combine yet. AWS plus fakes proves the behaviour, and it is ready when a second connector arrives.

No answer given: Rodrigo asked for the questions to be answered from the PRD.
