---
id: item-20261227-compact-results
title: "Return compact results and say when they are cut"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-compact-results
depends_on: [item-20261227-neutral-tools]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-29 }
  - { status: done, at: 2026-12-29 }
requirements: [TOL-004, TOL-005]
milestone: stage-2
run: autopilot
priority: 4
---
# Return compact results and say when they are cut

## Executive Summary

- **What it is** — Return short events by default, the original only on request, and always state the total and how to continue when a result is cut.
- **Who benefits** — Incident analysts.
- **Customer value** — The agent reads all the evidence instead of losing the end of a long result.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 2.
- **Cost and risk** — Days. The main risk is leaving out a field the agent needed.
- **Recommendation** — Do now — results over about 50,000 characters are not shown to the agent in Claude Code.

## In plain words

Long answers get cut off before the AI reads them, and nobody is told. This makes answers shorter and says clearly when there is more to read.

## Problem

Each event includes its full raw record today, and a limited result does not say how many events matched.

## Who it's for

Incident analysts.

## What success looks like

A default result is no larger than today's equivalent, and a cut result says so.

## Acceptance criteria

- AC-1: Default results from `tools/src/tools.ts` omit the original record, and one parameter or lookup returns it.
- AC-2: A test in `tools/src/__tests__/` compares sizes with the Stage 0 reference results: with the same events, no default result is larger.
- AC-3: Every limited result states the total match count and how to get the next part, and following those instructions returns every event exactly once.
- AC-4: A default result at the default limit stays under 50,000 characters for both bundles under `evidence/`.

## Out of scope

Summarizing events with a model.

## Research

- Requirements TOL-004, TOL-005: `docs/product/prd.md`, section 7, Stage 2 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `tools/src/tools.ts`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Hiding the raw record by default could hide the one field that matters. The compact form must therefore name fields it left out that carry a value.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Paging — a cursor returned with the result, so continuing does not depend on the agent doing arithmetic
