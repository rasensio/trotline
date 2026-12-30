---
id: item-20261227-slack-notifications
title: "Send findings to Slack"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-signed-finding-delivery, item-20261227-analyst-review]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [NTF-002]
milestone: stage-6
run: autopilot
priority: 21
---
# Send findings to Slack

## Executive Summary

- **What it is** — Post findings to a configured Slack channel and keep later changes in the same thread.
- **Who benefits** — On-call responders.
- **Customer value** — They see the finding where they already work.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 6.
- **Cost and risk** — Days. The main risk is noise.
- **Recommendation** — Do now — the Stage 6 exit test needs it.

## In plain words

Teams live in Slack. This posts each finding there with a clear "not reviewed" label, and adds updates to the same conversation instead of starting new ones.

## Problem

A webhook alone needs someone to build a receiver before anyone sees a finding.

## Who it's for

On-call responders.

## What success looks like

A finding appears once, with its label, and updates join its thread.

## Acceptance criteria

- AC-1: A Slack destination in `service/` shows the label, severity, confidence, summary, gaps and a case ID.
- AC-2: Review decisions and new alerts for the same case update the same thread, including after a restart.
- AC-3: Tests use a fake Slack server and cover rate limits and failures. Text from logs is escaped, so it cannot mention anyone or create links.
- AC-4: `docs/notifications.md` lists the smallest set of Slack permissions needed. Posting to a real test channel is logged as a check by hand.

## Out of scope

Recording review decisions from Slack. Private messages.

## Research

- Requirements NTF-002: `docs/product/prd.md`, section 7, Stage 6 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `service/`, `docs/`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

A simple incoming webhook would avoid a bot token but cannot reply in a thread, which NTF-002 requires.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Slack access — a bot token that can only post to channels it was added to
