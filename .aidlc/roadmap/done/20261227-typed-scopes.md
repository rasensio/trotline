---
id: item-20261227-typed-scopes
title: "Replace the AWS account check with typed scopes"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-typed-scopes
depends_on: [item-20261227-offline-safety-and-scale]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-28 }
  - { status: done, at: 2026-12-29 }
requirements: [SCP-001, SCP-002, SCP-003]
milestone: stage-2
run: autopilot
priority: 2
---
# Replace the AWS account check with typed scopes

## Executive Summary

- **What it is** — Give every piece of evidence a scope type and ID, such as an account, tenant or domain, and allow several scopes in one case.
- **Who benefits** — Incident analysts working across products.
- **Customer value** — One case can cover an identity tenant and a cloud account without mixing in unrelated evidence.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 2.
- **Cost and risk** — Days. The main risk is weakening a safeguard that stops the agent today.
- **Recommendation** — Do now — the neutral tools report scope in every result.

## In plain words

The tool checks that evidence comes from the right Amazon account. Other products have tenants or domains instead. This makes the check work for all of them, and stops when the origin is unknown.

## Problem

Every result carries `account`, an AWS account ID, or "unknown". The prompt compares it with the case scope. No other vendor has an AWS account ID.

## Who it's for

Incident analysts working across products.

## What success looks like

Evidence outside the declared scopes, or with no known scope, stops the investigation as an account mismatch does today.

## Acceptance criteria

- AC-1: Every evidence result reports scope type and ID in place of `account`, and the types in `tools/src/types.ts` cover account, subscription, project, tenant and domain.
- AC-2: The server accepts several declared scopes, and flags evidence outside them. Tests in `tools/src/__tests__/` use one tenant and one account.
- AC-3: Evidence without a scope is reported as blocked until the analyst accepts it, never as a match.
- AC-4: `workflow/system-prompt.md` keeps the stop on a mismatch and adds a stop on an unknown scope.

## Out of scope

Restricting what credentials can read; that stays with the source's own permissions.

## Research

- Requirements SCP-001, SCP-002, SCP-003: `docs/product/prd.md`, section 7, Stage 2 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `tools/src/types.ts`, `tools/src/tools.ts`, `workflow/system-prompt.md`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Blocking on unknown scope will annoy analysts whose exports lack one. An explicit acceptance is one step, and treating unknown as a match is how evidence from another customer enters a case.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Where scopes are declared — in server configuration when present, otherwise by the analyst in Phase 1
