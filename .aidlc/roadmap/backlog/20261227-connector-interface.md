---
id: item-20261227-connector-interface
title: "Define the live connector interface and move AWS onto it"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-published-evaluation-runs]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [CON-001, CON-002, CON-004, CON-005]
milestone: stage-5
run: autopilot
priority: 28
---
# Define the live connector interface and move AWS onto it

## Executive Summary

- **What it is** — Define one read-only interface for live sources, move the AWS backend onto it, and report every limit and partial result.
- **Who benefits** — Integrators and incident analysts.
- **Customer value** — Every live source behaves the same way and says when it returned only part of the data.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 5.
- **Cost and risk** — Days. The main risk is a regression in live AWS that stubbed tests miss.
- **Recommendation** — Do now — Stages 5 and 6 build on it.

## In plain words

Connecting directly to a live system needs rules: how much to fetch, how long to wait, and what to say when something is missing. This sets those rules and moves the Amazon connection onto them.

## Problem

The live AWS backend is the only one, with its own paging and caching. GuardDuty results stop at 50 per detector with no warning.

## Who it's for

Integrators and incident analysts.

## What success looks like

AWS works through the interface, and no partial result is silent.

## Acceptance criteria

- AC-1: An interface under `tools/src/` covers time range, paging, limits, partial results and errors, and names no vendor.
- AC-2: `tools/src/backends/aws-readonly.ts` implements it. The tests for time-window caching, the 10,000-event cap and its coverage warning still pass.
- AC-3: GuardDuty results are paged, and a warning appears if a limit still cuts them.
- AC-4: A query without a time range is limited, and the result says so. Time, volume and cost limits are configurable and documented in `docs/ARCHITECTURE.md`.
- AC-5: Tests use stubbed AWS responses. A check against a real account is logged as a check by hand.

## Out of scope

A second live source. Write operations of any kind.

## Research

- Requirements CON-001, CON-002, CON-004, CON-005: `docs/product/prd.md`, section 7, Stage 5 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `tools/src/backends/aws-readonly.ts`, `tools/src/time-window.ts`, `tools/src/__tests__/window-cache.test.ts`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

An interface designed from one implementation tends to copy it. The first SIEM connector may force changes, which is cheaper than designing two at once.

No answer given: Rodrigo asked for the questions to be answered from the PRD.
