---
id: item-20261227-run-limits-and-records
title: "Limit, queue and record unattended runs"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-unattended-runner]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [RUN-004, RUN-005, RUN-006, RUN-007]
milestone: stage-6
run: autopilot
priority: 26
---
# Limit, queue and record unattended runs

## Executive Summary

- **What it is** — Cap each run's time, tool calls and cost, queue runs by severity, and record how every run ended.
- **Who benefits** — Administrators and the security lead.
- **Customer value** — A burst of alerts cannot cause a surprise bill, and no case disappears.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 6.
- **Cost and risk** — Days. The main risk is a cost estimate that is too low.
- **Recommendation** — Do now — unattended runs are unsafe without limits.

## In plain words

An AI working alone could run too long or cost too much. This sets firm limits, handles urgent cases first, and makes sure every case ends with a clear result.

## Problem

Nothing limits an unattended run, and a crash would leave a case open with no notice.

## Who it's for

Administrators and the security lead.

## What success looks like

A burst stays within limits, and every case ends in one of four recorded outcomes.

## Acceptance criteria

- AC-1: Limits on time, tool calls, cost per run and total cost per day are set in configuration in `service/`. At a limit the run stops and reports what it has as incomplete.
- AC-2: A test sends 200 alerts. Runs stay within the concurrency limit, higher severity goes first, and no alert is lost.
- AC-3: Each case ends as finding, no incident found, needs a person, or failed. Tests cover a blocked run, a crash, a timeout and the daily limit.
- AC-4: The case keeps the model, versions, tool calls, evidence IDs and cost, and a test finds no secret in it.
- AC-5: `docs/ARCHITECTURE.md` lists the default limits.

## Out of scope

Forecasting cost.

## Research

- Requirements RUN-004, RUN-005, RUN-006, RUN-007: `docs/product/prd.md`, section 7, Stage 6 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `service/`, `docs/ARCHITECTURE.md`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

A daily limit means a real attack late in a busy day may wait. Such cases must be reported as "needs a person" at once, and critical alerts page without the AI.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Default limits — 15 minutes, 100 tool calls and 5 US dollars per run, 2 runs at once, 50 US dollars per day; placeholders to adjust after the measured runs
