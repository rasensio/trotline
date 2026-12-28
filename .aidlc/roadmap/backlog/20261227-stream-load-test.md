---
id: item-20261227-stream-load-test
title: "Measure the stream at the stated load"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-rules-over-time]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [NFR-002]
milestone: stage-7
run: autopilot
priority: 46
---
# Measure the stream at the stated load

## Executive Summary

- **What it is** — Measure whether the service handles 1,000 events per second with rules applied within 60 seconds.
- **Who benefits** — Administrators sizing a machine.
- **Customer value** — They know what load a given machine can take.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 7.
- **Cost and risk** — Days. The main risk is a result that applies only to one machine.
- **Recommendation** — Do later — only if Stage 7 is approved.

## In plain words

We need to know how much the system can handle before it falls behind. This tests it with a heavy, steady flow of events and publishes the result.

## Problem

The target load is a proposal that nobody has measured.

## Who it's for

Administrators sizing a machine.

## What success looks like

An hour at the target load is measured on a documented setup.

## Acceptance criteria

- AC-1: A load generator under `evaluation/` sends a configurable rate of synthetic events.
- AC-2: `docs/running-the-service.md` reports the machine, the rate, the delay and the memory and disk use for one hour at 1,000 events per second. If the target is missed, it says so.
- AC-3: A short version runs in tests and fails on a large slowdown.
- AC-4: The one-hour measurement is logged as a check by hand if an unattended session cannot run that long.

## Out of scope

Running on several machines.

## Research

- Requirements NFR-002: `docs/product/prd.md`, section 7, Stage 7 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `evaluation/`, `service/`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

1,000 events per second may be far more than a team without a SIEM produces. If the first user's real rate is known, measure that too.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Target — the PRD's proposed 1,000 events per second
