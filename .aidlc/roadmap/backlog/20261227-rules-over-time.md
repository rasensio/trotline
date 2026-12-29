---
id: item-20261227-rules-over-time
title: "Support rules that count and link events"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-detection-rules]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [DET-003]
milestone: stage-7
run: autopilot
priority: 35
---
# Support rules that count and link events

## Executive Summary

- **What it is** — Support rules that need several events, such as repeated failed sign-ins followed by a success.
- **Who benefits** — Teams with no detection product.
- **Customer value** — They catch attacks that no single event reveals.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 7.
- **Cost and risk** — Days to a week. The main risk is memory growth with many identities.
- **Recommendation** — Do later — only if Stage 7 is approved.

## In plain words

One failed sign-in means nothing, but fifty followed by a success may be a break-in. This lets rules look at patterns over time.

## Problem

Rules on single events miss password guessing and similar patterns.

## Who it's for

Teams with no detection product.

## What success looks like

Both pattern examples in the PRD are detected, whatever order the events arrive in.

## Acceptance criteria

- AC-1: Tests in `service/` detect repeated failed sign-ins followed by a success, and a new administrator created from an unfamiliar address.
- AC-2: The same detections result when events arrive late, repeated or out of order, and after a restart.
- AC-3: Memory use has a limit, and reaching it is reported.

## Out of scope

Learning normal behaviour with statistics or machine learning.

## Research

- Requirements DET-003: `docs/product/prd.md`, section 7, Stage 7 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `service/`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

"Unfamiliar" needs a history, and a new installation has none. The rule must say it is still learning instead of firing on everything.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Unfamiliar address — not seen for that identity in the kept period
