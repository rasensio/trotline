---
id: item-20261227-shadow-mode
title: "Add shadow mode and the unattended quality tests"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-unattended-safety-tests, item-20261227-signed-alert-webhook]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [EVL-008, EVL-009]
milestone: stage-6
run: autopilot
priority: 44
---
# Add shadow mode and the unattended quality tests

## Executive Summary

- **What it is** — Hold findings for review without sending them, and build the test cases and report that measure unattended quality.
- **Who benefits** — Security leads.
- **Customer value** — They can judge the agent on real alerts before anyone relies on it.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 6.
- **Cost and risk** — Days. The main risk is leaving shadow mode without evidence.
- **Recommendation** — Do now — it is the last code before real use.

## In plain words

Before the AI sends messages to a team, it should practise silently. This stores its findings for review without sending them, and measures how often it misses attacks or raises false alarms.

## Problem

There is no measure of unattended quality and no safe way to try it on real alerts.

## Who it's for

Security leads.

## What success looks like

The service starts in shadow mode, and one command produces the quality report.

## Acceptance criteria

- AC-1: The service in `service/` starts in shadow mode by default. Findings are stored and reviewable but not sent, and critical pages still go out.
- AC-2: Leaving shadow mode needs an explicit setting that records the agreed quality level, the person and the date.
- AC-3: At least one attack case and one harmless case for AWS and for Okta exist under `evidence/`, with answer keys committed first.
- AC-4: One command runs each case three times and reports missed incidents and false alarms. The automated test uses a stub.

## Out of scope

Running the measurement with a real model and choosing the level, which is the next item.

## Research

- Requirements EVL-008, EVL-009: `docs/product/prd.md`, section 7, Stage 6 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `evaluation/`, `evidence/`, `service/`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Four test cases run three times cannot establish a reliable miss rate. They are a minimum; the shadow period on real alerts gives the better number.

No answer given: Rodrigo asked for the questions to be answered from the PRD.
