---
id: item-20261227-signed-finding-delivery
title: "Deliver findings through a signed webhook"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-finding-format]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [NTF-001, NTF-003, NTF-006]
milestone: stage-6
run: autopilot
priority: 40
---
# Deliver findings through a signed webhook

## Executive Summary

- **What it is** — Add the notifier: separate code that sends findings to configured destinations, signed, with retries and a set level of detail.
- **Who benefits** — On-call responders and administrators.
- **Customer value** — Findings reach their own systems, and nothing in a log can redirect them.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 6.
- **Cost and risk** — Days. The main risk is a leak through message content.
- **Recommendation** — Do now — Slack and paging build on it.

## In plain words

Findings must reach people safely. This adds a sender that the AI cannot control: only an administrator chooses where messages go and how much detail each place gets.

## Problem

There is no delivery. If the agent sent messages itself, text planted in a log could choose who receives them.

## Who it's for

On-call responders and administrators.

## What success looks like

Findings arrive signed, failures are reported, and destinations come only from configuration.

## Acceptance criteria

- AC-1: A notifier in `service/` sends checked findings to a signed webhook. A test receiver verifies the signature.
- AC-2: Failed deliveries retry with increasing delay, and a final failure is reported and recorded.
- AC-3: Tests show that text in logs, alerts or findings cannot change a destination, add a link or mention a person or channel.
- AC-4: Each destination can be set to receive full findings or only a summary and case ID.
- AC-5: Secrets come from the environment or a mounted file and are never logged. `docs/notifications.md` documents the setup.

## Out of scope

Slack and paging, which are separate items. Email.

## Research

- Requirements NTF-001, NTF-003, NTF-006: `docs/product/prd.md`, section 7, Stage 6 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `service/`, `.aidlc/guidance/secure-defaults.md`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Removing links and mentions can also remove useful evidence, such as a malicious address. Values are shown in a form that cannot be clicked, instead of being deleted.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Signature — the same scheme as the incoming webhook
- Run mode (Rodrigo, 2026-12-27) — autopilot, merged like any other item; building this code unattended is approved. Tests create their own secrets, and no real credential is used
