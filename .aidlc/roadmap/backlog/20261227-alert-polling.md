---
id: item-20261227-alert-polling
title: "Poll sources that cannot send alerts"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-alert-grouping, item-20261227-first-siem-connector]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [TRG-006]
milestone: stage-6
run: autopilot
priority: 36
---
# Poll sources that cannot send alerts

## Executive Summary

- **What it is** — Fetch alerts on a schedule from sources that cannot call a webhook.
- **Who benefits** — Administrators whose alert source only offers an API.
- **Customer value** — They can use triggered investigations too.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 6.
- **Cost and risk** — Days. The main risk is missing alerts around a restart.
- **Recommendation** — Do later — it is expected but not required for Stage 6.

## In plain words

Some systems cannot send alerts and must be asked. This checks them regularly and remembers where it stopped, so nothing is missed or handled twice.

## Problem

Without polling, a source with no webhook cannot start an investigation.

## Who it's for

Administrators whose alert source only offers an API.

## What success looks like

After a restart, polling continues with no missed or repeated alert.

## Acceptance criteria

- AC-1: A poller in `service/` fetches Elastic Security alerts through the Elastic connector in `tools/src/` on a configurable schedule.
- AC-2: Tests with a fake source stop and restart the poller at each step, and show no missed or repeated alert.
- AC-3: A failing source is retried with increasing delay, and reported when it stays unavailable.

## Out of scope

Polling raw events, which is Stage 7.

## Research

- Requirements TRG-006: `docs/product/prd.md`, section 7, Stage 6 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `tools/src/backends/`, `service/`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Some Elastic licences can send alerts to a webhook, so those users may not need this. It is still the simplest setup for a small team, and the pattern other sources will copy.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- First polled source (Rodrigo, 2026-12-27) — Elastic, because its connector exists
