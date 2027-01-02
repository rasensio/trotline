---
id: item-20261227-rolling-event-store
title: "Keep recent events in a protected rolling store"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-stream-intake]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [STO-001, STO-002, STO-003]
milestone: stage-7
run: attended
priority: 23
---
# Keep recent events in a protected rolling store

## Executive Summary

- **What it is** — Store recent events for a limited time, encrypted, searchable by the existing tools and limited to each case's scopes.
- **Who benefits** — Incident analysts.
- **Customer value** — The agent can look back at what happened before an alert.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 7.
- **Cost and risk** — A week or more. The main risk is storage cost and exposure of sensitive logs.
- **Recommendation** — Do later — only if Stage 7 is approved.

## In plain words

To notice patterns, the tool must remember recent events. This keeps about two weeks of them, locked and encrypted, and deletes older ones automatically.

## Problem

Streamed events disappear unless they are kept, and a store of logs is itself a target.

## Who it's for

Incident analysts.

## What success looks like

The existing tools search recent events, and say so when asked for older ones.

## Acceptance criteria

- AC-1: A store in `service/` keeps events for a configurable time, 14 days by default, and deletes older ones on schedule. The existing tools search it without changes.
- AC-2: Stored data is encrypted, the agent has read-only access, and each case can read only its approved scopes. Tests prove each one.
- AC-3: A search beyond the kept period says so instead of returning nothing.
- AC-4: `docs/running-the-service.md` states the disk space needed per million events.

## Out of scope

Compliance retention. Search for people outside a case.

## Research

- Requirements STO-001, STO-002, STO-003: `docs/product/prd.md`, section 7, Stage 7 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `service/`, `tools/src/types.ts`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Encrypting data on the machine that also holds the key protects only against a stolen disk. The guide must say this and not claim more.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Kept period — 14 days, the PRD's proposal
- Why attended — it sets encryption and access control for sensitive data
