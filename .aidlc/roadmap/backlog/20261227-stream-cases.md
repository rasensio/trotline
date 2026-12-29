---
id: item-20261227-stream-cases
title: "Build cases from rule matches and notice silent sources"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-rules-over-time, item-20261227-alert-grouping]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [CAS-004, CAS-005, OPS-003]
milestone: stage-7
run: autopilot
priority: 40
---
# Build cases from rule matches and notice silent sources

## Executive Summary

- **What it is** — Group rule matches from different sources into one case, reopen a case when activity continues, and report a source that goes quiet.
- **Who benefits** — On-call responders.
- **Customer value** — They follow one incident in one place, and know when a source has stopped sending.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 7.
- **Cost and risk** — Days. The main risk is joining unrelated activity.
- **Recommendation** — Do later — only if Stage 7 is approved.

## In plain words

An attack that moves between products should be one case, not several. This joins the pieces, reopens the case if it continues, and warns when a log source goes silent.

## Problem

Matches from two sources would open two cases, and a source that stops sending looks calm.

## Who it's for

On-call responders.

## What success looks like

The cross-source incident creates one case, and silence is reported as a gap.

## Acceptance criteria

- AC-1: The cross-source incident under `evidence/`, replayed as a stream into `service/`, creates one case.
- AC-2: New related activity after a finding updates that case, keeps the earlier finding, and marks it as changed since review.
- AC-3: A source that sends nothing for a set time is reported as a visibility gap. A test covers a source that is normally quiet at night.
- AC-4: The link between two sources is recorded in the case.

## Out of scope

Matching identities that share no value.

## Research

- Requirements CAS-004, CAS-005, OPS-003: `docs/product/prd.md`, section 7, Stage 7 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `service/`, `evidence/`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Reopening reviewed cases could make reviewers feel their work never ends. Only new activity that shares a recorded link reopens one.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Default silence time — one hour, set per source
