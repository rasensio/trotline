---
id: item-20261227-connector-interface
title: "Define the live connector interface"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-published-evaluation-runs, item-20270102-second-evaluation-runs, item-20270101-very-long-values]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [CON-001, CON-004, CON-005]
milestone: stage-5
run: autopilot
priority: 7
---
# Define the live connector interface

## Executive Summary

- **What it is** — Define one read-only interface for live sources, with shared caching and limits, and report every limit and partial result.
- **Who benefits** — Integrators and incident analysts.
- **Customer value** — Every live source behaves the same way and says when it returned only part of the data.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 5.
- **Cost and risk** — Days. The main risk is an interface the first real connector does not fit.
- **Recommendation** — Do now — Stages 5 and 6 build on it.

## In plain words

Connecting directly to a live system needs rules: how much to fetch, how long to wait, and what to say when something is missing. This sets those rules before the first connection is built.

## Problem

There is no live connection, and no rule for how one must behave. The live AWS backend removed in Stage 0 cut some results with no warning.

## Who it's for

Integrators and incident analysts.

## What success looks like

A test connector works through the interface, and no partial result is silent.

## Acceptance criteria

- AC-1: An interface under `tools/src/` covers time range, paging, limits, partial results and errors, and names no vendor.
- AC-2: Time-window caching, a 10,000-event cap and its coverage warning are shared code that every connector gets. Tests in `tools/src/__tests__/` cover all three.
- AC-3: Every result type is paged, alerts included, and a warning appears whenever a limit cuts a result.
- AC-4: A query without a time range is limited, and the result says so. Time, volume and cost limits are configurable and documented in `docs/ARCHITECTURE.md`.
- AC-5: Tests use a fake connector that pages, fails, times out and returns partial results. The read-only test from Stage 2 covers connectors too.

## Out of scope

A real connector, which is the Elastic item. Write operations of any kind.

## Research

- Requirements CON-001, CON-004, CON-005: `docs/product/prd.md`, section 7, Stage 5 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `tools/src/time-window.ts`, `tools/src/types.ts`, and the deleted `aws-readonly.ts` and `window-cache.test.ts` in git history, whose caching and cap behaviour is worth keeping. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

An interface designed with no real implementation may not fit one. The Elastic connector follows directly and may change it, which is cheap while nothing else depends on it.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Live AWS (Rodrigo, 2026-12-27) — removed, so CON-002 is withdrawn and Elastic is the first real connector
