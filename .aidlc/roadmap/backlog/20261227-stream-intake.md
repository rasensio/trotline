---
id: item-20261227-stream-intake
title: "Decide on Stage 7 and receive continuous events"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-stage-6-go-live, item-20261227-cross-source-incident]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [STR-001, STR-002, STR-003, STR-004]
milestone: stage-7
decide: ask
run: attended
priority: 22
---
# Decide on Stage 7 and receive continuous events

## Executive Summary

- **What it is** — Confirm that a real user needs continuous detection, then build a stream interface that survives repeats, disorder, restarts and overload.
- **Who benefits** — Teams with no SIEM or data lake.
- **Customer value** — They can have events watched without buying another product.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 7.
- **Cost and risk** — Weeks. The main risk is growing into a second SIEM.
- **Recommendation** — Don't do yet — the PRD allows Stage 7 only when a real user has no SIEM or data lake.

## In plain words

So far another product must raise the alarm. This would let our tool watch events itself. It is a big step, so first we check that someone really needs it.

## Problem

Teams without a detection product get no alerts, so triggered investigations never start for them.

## Who it's for

Teams with no SIEM or data lake.

## What success looks like

The need is confirmed in writing, and a test stream gives the same result in any order with no lost event.

## Acceptance criteria

- AC-1: `docs/product/prd.md` records decision D-6, naming the kind of user who needs this, before any code is written.
- AC-2: A stream interface under `tools/src/` names no vendor. Okta and one other source use it with their existing normalizers; it needs no live AWS access.
- AC-3: Replaying a test stream in another order, with repeats, gives the same stored events.
- AC-4: Stopping the service during a test stream loses no event.
- AC-5: Under twice the target load nothing is dropped silently, and the delay is reported.

## Out of scope

Long-term storage, dashboards and general log search.

## Research

- Requirements STR-001, STR-002, STR-003, STR-004: `docs/product/prd.md`, section 7, Stage 7 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `docs/product/prd.md`, `tools/src/`, `service/`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Open and commercial products already do this well. If the decision is no, decline this item and every Stage 7 item that depends on it.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- When to decide (Rodrigo, 2026-12-27) — after Stage 6, so these items stay in the backlog behind the go-live item
- Why attended — every other Stage 7 item waits for this decision, so autopilot cannot start Stage 7 by itself

## Open questions for a person

- Is Stage 7 needed (D-6)? — recommended: no, until a real user without a SIEM or data lake asks for it
