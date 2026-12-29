---
id: item-20261227-case-store
title: "Keep a durable record of each case"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-connector-interface]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [CAS-001, CAS-003]
milestone: stage-6
run: autopilot
priority: 16
---
# Keep a durable record of each case

## Executive Summary

- **What it is** — Create the Stage 6 service's foundation: a store that keeps each case's alerts, status, runs, finding and review, separate from every other case.
- **Who benefits** — On-call responders.
- **Customer value** — No alert or investigation is lost when the service restarts.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 6.
- **Cost and risk** — Days. The main risk is choosing storage that is hard to change later.
- **Recommendation** — Do now — every other Stage 6 item uses it.

## In plain words

Soon alerts will start investigations on their own. This creates the notebook where each case is written down, so nothing is lost if the computer restarts and cases never mix.

## Problem

Nothing is stored between sessions today. An investigation exists only in the agent host's window.

## Who it's for

On-call responders.

## What success looks like

A restart in the middle of a run loses no case, and no case can read another.

## Acceptance criteria

- AC-1: A new `service/` folder holds the case store, and `tsconfig.json` and `vitest.config.ts` include it.
- AC-2: Tests stop the process at each step of a run and show that the case is complete after a restart.
- AC-3: Evidence and conclusions can be read only through their own case. A test tries to read across cases and is refused.
- AC-4: `docs/ARCHITECTURE.md` describes the store, its file location and how to back it up.

## Out of scope

A web interface. Running on several machines at once.

## Research

- Requirements CAS-001, CAS-003: `docs/product/prd.md`, section 7, Stage 6 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `tsconfig.json`, `vitest.config.ts`, `compose.yaml`, `docs/ARCHITECTURE.md`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Plain files would need no database. Twenty alerts arriving together, a queue and deduplication all need transactions, which files do not give.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Where the service runs (D-10) — one container on a machine the customer operates, extending the existing Docker image
- Storage — SQLite in one file; a server database only if a real load needs it
