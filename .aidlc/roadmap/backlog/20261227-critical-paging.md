---
id: item-20261227-critical-paging
title: "Page a person at once for critical alerts"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-signed-finding-delivery, item-20261227-alert-grouping]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [NTF-004, NTF-005]
milestone: stage-6
run: autopilot
priority: 42
---
# Page a person at once for critical alerts

## Executive Summary

- **What it is** — Send critical alerts to a person immediately, without waiting for the AI, and support one paging service.
- **Who benefits** — On-call responders.
- **Customer value** — A critical alert reaches them even when the model or runner is down.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 6.
- **Cost and risk** — Days. The main risk is paging too often.
- **Recommendation** — Do now — it is the safety net if the AI fails or is tricked.

## In plain words

For the most serious alarms, nobody should wait for an AI. This wakes a person immediately and adds the AI's findings later.

## Problem

If findings are the only notification, a stopped or misled agent means silence.

## Who it's for

On-call responders.

## What success looks like

A critical alert pages with the runner stopped, and repeats do not page again.

## Acceptance criteria

- AC-1: A test in `service/` stops the runner and the model, sends a critical alert, and the page is still sent.
- AC-2: The finding is added to the same page or thread later.
- AC-3: A PagerDuty destination opens an incident for findings above a set severity, and repeats for the same case do not open another. Tests use a fake server.
- AC-4: Which alerts count as critical is set by the administrator and documented in `docs/notifications.md`.

## Out of scope

On-call schedules, which belong to the paging service. A second paging service.

## Research

- Requirements NTF-004, NTF-005: `docs/product/prd.md`, section 7, Stage 6 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `service/`, `docs/`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Paging before investigating repeats noise the alerting tool may already make. Administrators can narrow the critical list, but the path must not depend on the AI.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Paging service (D-7) — PagerDuty, because the PRD leaves it to a first user who is not known yet; it sits behind the notifier's destination interface, so another can replace it
