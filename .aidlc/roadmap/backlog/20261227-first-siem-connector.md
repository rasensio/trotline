---
id: item-20261227-first-siem-connector
title: "Connect the first SIEM or data lake"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-connector-interface, item-20261227-aws-read-only-check]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [CON-003, SAF-002]
milestone: stage-5
decide: ask
run: attended
priority: 30
---
# Connect the first SIEM or data lake

## Executive Summary

- **What it is** — Build one live, read-only connector to a SIEM or data lake, with its access guide.
- **Who benefits** — Incident analysts whose logs are already collected in one place.
- **Customer value** — They can investigate without exporting files.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 5.
- **Cost and risk** — A week or more. The main risk is building for a product no user has.
- **Recommendation** — Do now if a user is waiting; otherwise wait — the choice of product should come from a real user.

## In plain words

Many companies already gather their logs in one system. This connects the tool directly to one of those systems, with permission to read only.

## Problem

Live investigation works only for AWS services queried one by one.

## Who it's for

Incident analysts whose logs are already collected in one place.

## What success looks like

A live, non-production investigation completes with verified read-only access.

## Acceptance criteria

- AC-1: A connector under `tools/src/` implements the interface for the chosen product, with tests on recorded or stubbed responses.
- AC-2: An access guide under `docs/` describes least-privilege access and includes a check that shows a write is refused.
- AC-3: One test case is investigated end to end with a read-only credential in a non-production environment, and the result is recorded.
- AC-4: The connector's time, volume and cost limits are documented.

## Out of scope

A second connector. Storing or forwarding logs.

## Research

- Requirements CON-003, SAF-002: `docs/product/prd.md`, section 7, Stage 5 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `tools/src/backends/`, `docs/`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

The PRD says to build what the first real user has, and no such user is named. Building without one risks a week on the wrong product.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Why attended — it needs a product choice and a real credential

## Open questions for a person

- Which SIEM or data lake (D-3) — recommended only if no user has named one: Amazon Security Lake, because it already stores OCSF and reuses the AWS access work
