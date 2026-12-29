---
id: item-20261227-alert-rules
title: "Convert alerts and decide which start an investigation"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-case-store]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [TRG-002, TRG-003, TRG-004]
milestone: stage-6
run: autopilot
priority: 17
---
# Convert alerts and decide which start an investigation

## Executive Summary

- **What it is** — Turn incoming alerts into OCSF Detection Findings, and start an investigation only for alerts an administrator chose, in approved scopes.
- **Who benefits** — Administrators and on-call responders.
- **Customer value** — Only the alerts they care about start work, and only where it is allowed.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 6.
- **Cost and risk** — Days. The main risk is an alert that is dropped without a trace.
- **Recommendation** — Do now — intake is built on it.

## In plain words

Not every alert deserves an investigation. This lets an administrator choose which ones do and which systems may be looked at, and records the reason every time one is skipped.

## Problem

There is no way to receive an alert or to decide what to do with it.

## Who it's for

Administrators and on-call responders.

## What success looks like

A matching alert opens a case, and every other alert is recorded with its reason.

## Acceptance criteria

- AC-1: Tests show that an Elastic Security alert and an Okta alert both become a valid Detection Finding through normalizers and open a case in `service/`. The Elastic alert normalizer is part of this item and uses synthetic fixtures.
- AC-2: Rules select alerts by source, type, severity and scope. An alert that matches none is recorded with the reason and starts no run.
- AC-3: An alert from a scope that was not approved in advance never starts a run, and is reported.
- AC-4: An invalid rule file stops the service from starting, with a clear message. `docs/alert-rules.md` documents the format.

## Out of scope

Receiving alerts over the network, which is the signed webhook item. Detecting anything new.

## Research

- Requirements TRG-002, TRG-003, TRG-004: `docs/product/prd.md`, section 7, Stage 6 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `tools/src/`, `service/`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Rules in a file are less friendly than a screen. The PRD excludes a web interface, and a file can be reviewed and versioned.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Default when no rule matches — record and do not investigate
- First alert sources (Rodrigo, 2026-12-27) — Elastic Security and Okta, in place of GuardDuty
