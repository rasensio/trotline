---
id: item-20261227-stream-replay-evaluation
title: "Test the whole stream with replayed incidents"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-stream-cases, item-20261227-rule-management, item-20261227-stream-load-test]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [EVL-010]
milestone: stage-7
run: attended
priority: 42
---
# Test the whole stream with replayed incidents

## Executive Summary

- **What it is** — Hide both test incidents in a week of normal activity, replay it, and publish whether and how fast they were found.
- **Who benefits** — Security leads.
- **Customer value** — They know the time, noise and cost of continuous detection before relying on it.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 7.
- **Cost and risk** — Days, plus model cost. The main risk is normal activity that is too tidy.
- **Recommendation** — Do later — only if Stage 7 is approved.

## In plain words

The final exam: we hide two practice attacks in a week of ordinary activity and see whether the system finds them, how fast, how noisy it is and what it costs.

## Problem

Each part is tested alone, and nothing shows that the whole path works on realistic noise.

## Who it's for

Security leads.

## What success looks like

Both incidents are found within the agreed time, noise and cost limits.

## Acceptance criteria

- AC-1: A generator under `evaluation/` produces a week of normal activity with both incidents hidden in it, giving identical output each time.
- AC-2: Both incidents lead to a finding when replayed through `service/` with a real model.
- AC-3: `evaluation/README.md` publishes time to finding, cases per day and cost per day, including failed attempts.
- AC-4: The agreed limits are written down before the replay.

## Out of scope

Testing on a customer's real data.

## Research

- Requirements EVL-010: `docs/product/prd.md`, section 7, Stage 7 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `evaluation/`, `evidence/`, `service/`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Synthetic noise is cleaner than real life, so real results will be worse. The published report must say so.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Why attended — it spends your model budget and needs limits you agree to

## Open questions for a person

- What time, noise and cost limits are acceptable — set them before the replay
