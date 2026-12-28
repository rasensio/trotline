---
id: item-20261227-alert-grouping
title: "Process repeated alerts once and group related ones"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-alert-rules]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [TRG-005, CAS-002]
milestone: stage-6
run: autopilot
priority: 27
---
# Process repeated alerts once and group related ones

## Executive Summary

- **What it is** — Recognize repeated alerts, and attach an alert to an open case when it shares an identity, address or resource.
- **Who benefits** — On-call responders.
- **Customer value** — They get one case per incident instead of one per alert.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 6.
- **Cost and risk** — Days. The main risk is joining two unrelated incidents.
- **Recommendation** — Do now — without it one attack causes dozens of paid runs.

## In plain words

One attack can set off many alarms. This recognizes repeats and puts related alarms in the same case, so people see one problem instead of twenty.

## Problem

Alerting tools resend, and a single incident triggers many alerts.

## Who it's for

On-call responders.

## What success looks like

Repeats create nothing, and related alerts share one case.

## Acceptance criteria

- AC-1: Sending the same alert ten times, including at the same moment, creates one case. The test is in `service/`.
- AC-2: Twenty related test alerts create one case, and an unrelated alert creates another.
- AC-3: An alert joins an open case only when it shares an identity, address or resource in the same scope within a configurable time. The case records which value linked it.
- AC-4: Widely shared values, such as a company's own exit address, can be excluded in configuration documented in `docs/alert-rules.md`.

## Out of scope

Merging or splitting cases by hand. Reopening finished cases, which is Stage 7.

## Research

- Requirements TRG-005, CAS-002: `docs/product/prd.md`, section 7, Stage 6 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `service/`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

A shared office address could join everything into one case. The exclusion list and the recorded link make that visible and correctable.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Default grouping time — 24 hours, configurable
