---
id: item-20261227-stage-6-go-live
title: "Measure unattended quality and approve real notifications"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-shadow-mode, item-20261227-slack-notifications]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [EVL-008, EVL-009]
milestone: stage-6
decide: ask
run: attended
priority: 31
---
# Measure unattended quality and approve real notifications

## Executive Summary

- **What it is** — Run the quality tests with a real model, set the acceptable error rate, and take one real alert through to a reviewed finding in Slack.
- **Who benefits** — Security leads.
- **Customer value** — They decide, with published numbers, whether the team should receive AI findings.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 6.
- **Cost and risk** — Days of work across weeks of shadow running, plus model cost. The main risk is accepting a level that is too low.
- **Recommendation** — Do now once shadow mode exists — nothing should be sent before this.

## In plain words

This is the go or no-go moment. We measure how often the AI misses attacks or cries wolf, a responsible person decides what is acceptable, and only then are real messages sent.

## Problem

The acceptable rate of missed incidents and false alarms has not been decided, and only shadow results can inform it.

## Who it's for

Security leads.

## What success looks like

A real alert in a non-production environment leads to a reviewed finding in Slack with no manual step.

## Acceptance criteria

- AC-1: `evaluation/README.md` publishes missed incidents and false alarms from three runs of every case, with the model and cost.
- AC-2: The agreed quality level is recorded with the name of the person who set it, and the measured results meet it.
- AC-3: A real alert in a non-production environment produced a reviewed finding in Slack, and the run is described without private details.

## Out of scope

Production use, which is each user's own decision.

## Research

- Requirements EVL-008, EVL-009: `docs/product/prd.md`, section 7, Stage 6 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `evaluation/README.md`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Without a real environment and a real security lead, this cannot be completed honestly. It may wait a long time, and that is better than a made-up threshold.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Why attended — it needs real credentials, model spending and a security lead's decision

## Open questions for a person

- What miss and false-alarm rate is acceptable (D-8) — no recommendation until shadow results exist
