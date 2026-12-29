---
id: item-20261227-list-sources
title: "Add a tool that lists the available evidence and its gaps"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-list-sources
depends_on: [item-20261227-neutral-tools]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-29 }
  - { status: done, at: 2026-12-29 }
requirements: [TOL-003]
milestone: stage-2
run: autopilot
priority: 5
---
# Add a tool that lists the available evidence and its gaps

## Executive Summary

- **What it is** — Add `list_sources`, which reports each source's scope, time range, event count, unread records and missing fields.
- **Who benefits** — Incident analysts and the security lead.
- **Customer value** — They know what the agent could and could not see before trusting its answer.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 2.
- **Cost and risk** — Hours to a day. The main risk is reporting an absent source as empty.
- **Recommendation** — Do now — Phase 1 of the workflow will require it.

## In plain words

Before investigating, you need to know which logs you have and what is missing. This adds one command that lists every log, the dates it covers and its known gaps.

## Problem

An analyst learns that a source is missing only by querying it and getting nothing.

## Who it's for

Incident analysts and the security lead.

## What success looks like

One call shows all evidence and its limits.

## Acceptance criteria

- AC-1: `list_sources` in `tools/src/tools.ts` returns scope, time range, event count, unparsed count and missing fields for each source.
- AC-2: A source that is absent, a source that is empty and a source that failed to load are three different results. Tests in `tools/src/__tests__/` cover all three.
- AC-3: A source whose size is not known, as a live source may be, says so instead of returning zero. A stub source in the tests covers it.
- AC-4: The tool is marked read-only like the others.

## Out of scope

Judging whether the coverage is sufficient, which is the analyst's decision.

## Research

- Requirements TOL-003: `docs/product/prd.md`, section 7, Stage 2 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `tools/src/tools.ts`, `tools/src/types.ts`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

The other tools already report gaps one by one. Collecting them in one place is what makes the Phase 1 report possible without guessing which tools to try.

No answer given: Rodrigo asked for the questions to be answered from the PRD.
