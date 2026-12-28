---
id: item-20261227-aws-reference-results
title: "Record reference results for the AWS evidence"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-aws-reference-results
depends_on: [item-20261227-automated-checks]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-28 }
  - { status: done, at: 2026-12-28 }
requirements: [FND-004, FND-006]
milestone: stage-0
run: autopilot
priority: 3
---
# Record reference results for the AWS evidence

## Executive Summary

- **What it is** — Store what every tool returns today for the bundled AWS incidents, and correct the architecture document.
- **Who benefits** — Maintainers about to replace the internal data format.
- **Customer value** — Any change in behaviour during the refactoring shows up as a difference from a stored result.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 0.
- **Cost and risk** — Hours. The main risk is missing a filter, so a later regression goes unseen.
- **Recommendation** — Do now — it must exist before the first refactoring item starts.

## In plain words

We are about to change how the tool stores evidence. First we record exactly what it answers today, so we can prove later that the answers did not change. We also fix a document that describes the tools wrongly.

## Problem

Stage 1 replaces the data model under all eight tools, and there is no record of current behaviour to compare against. `docs/ARCHITECTURE.md` also says both eight and five tools, and says flow logs are never read, though the offline backend reads them.

## Who it's for

Maintainers about to replace the internal data format.

## What success looks like

A single test run compares today's behaviour with stored results for every tool, grouping mode and filter.

## Acceptance criteria

- AC-1: Reference results stored under `evaluation/` cover all eight tools, all five grouping modes and each search filter, for both `evidence/sample-incident/` and `evidence/demo-incident/`.
- AC-2: A test in `evaluation/__tests__/` fails when any tool's output differs from its stored result, and prints which query differed.
- AC-3: One documented command regenerates the reference results, and the test never regenerates them by itself.
- AC-4: `docs/ARCHITECTURE.md` states eight tools throughout and describes flow-log support correctly for offline and live modes.

## Out of scope

Changing any tool. Recording live AWS behaviour, which needs credentials.

## Research

- Requirements FND-004, FND-006: `docs/product/prd.md`, section 7, Stage 0 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `tools/src/tools.ts`, `tools/src/types.ts`, `tools/src/backends/local-bundle.ts`, `docs/ARCHITECTURE.md`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Stored results freeze today's bugs as well as its correct behaviour. That is intended: NOR-010 lets a difference through when it is listed and approved.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Which bundles to record — both; the demo incident was added after the PRD was written and exercises more records
