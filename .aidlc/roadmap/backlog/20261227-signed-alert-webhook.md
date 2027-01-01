---
id: item-20261227-signed-alert-webhook
title: "Accept alerts through a signed webhook"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-alert-rules]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [TRG-001]
milestone: stage-6
run: autopilot
priority: 11
---
# Accept alerts through a signed webhook

## Executive Summary

- **What it is** — Add an endpoint that accepts alerts only when they are signed, unaltered and not replayed.
- **Who benefits** — Administrators connecting an alerting tool.
- **Customer value** — Alerts start investigations automatically, and strangers cannot trigger them.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 6.
- **Cost and risk** — Days. The main risk is a mistake in the signature check.
- **Recommendation** — Do now — it is the front door of Stage 6.

## In plain words

Other systems need a safe way to send alerts here. This adds a locked entrance: only messages with a valid signature get in, and copied or changed ones are refused.

## Problem

Nothing listens for alerts, and an open endpoint would let anyone spend the investigation budget.

## Who it's for

Administrators connecting an alerting tool.

## What success looks like

A valid alert opens a case, and every bad request is refused and recorded.

## Acceptance criteria

- AC-1: An endpoint in `service/` accepts a correctly signed alert. Tests show that an unsigned, altered, expired or replayed request is refused and recorded.
- AC-2: Signatures are compared in constant time, and request size and rate are limited.
- AC-3: Secrets come from the environment or a mounted file, are never logged, and can be replaced without losing alerts. `docs/alert-webhook.md` explains how.
- AC-4: The endpoint listens on localhost by default.

## Out of scope

Managing TLS certificates; a proxy in front of the service does that.

## Research

- Requirements TRG-001: `docs/product/prd.md`, section 7, Stage 6 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `service/`, `.aidlc/guidance/secure-defaults.md`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Many alerting tools cannot sign requests in a custom way and need a small adapter in between. Accepting unsigned alerts instead would remove the only protection.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Signature — HMAC-SHA256 over a timestamp and the body, with a five-minute window
- Run mode (Rodrigo, 2026-12-27) — autopilot, merged like any other item; building this code unattended is approved. Tests create their own secrets, and no real credential is used
