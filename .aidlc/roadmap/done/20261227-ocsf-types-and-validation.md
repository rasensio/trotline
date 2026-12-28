---
id: item-20261227-ocsf-types-and-validation
title: "Define the OCSF event types and validate against the schema"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-ocsf-types-and-validation
depends_on: [item-20261227-remove-live-aws]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-28 }
  - { status: done, at: 2026-12-28 }
requirements: [NOR-001, NOR-002, NOR-003]
milestone: stage-1
run: autopilot
priority: 4
---
# Define the OCSF event types and validate against the schema

## Executive Summary

- **What it is** — Add internal types for the eight OCSF event classes the PRD needs now, a test-time schema validator, and a field-by-field AWS mapping document.
- **Who benefits** — Integrators and maintainers.
- **Customer value** — There is one documented event format to build every source on.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 1.
- **Cost and risk** — Days. The main risk is choosing the wrong class for an event type and having to redo the mapping.
- **Recommendation** — Do now — every later item builds on these types.

## In plain words

Today the tool only understands events shaped like Amazon's. This adopts OCSF, an open format any vendor's logs can be translated into, and writes down how each Amazon field translates.

## Problem

`tools/src/types.ts` defines CloudTrail, GuardDuty, Route 53, flow-log and S3 record types. No other vendor's events fit them.

## Who it's for

Integrators and maintainers.

## What success looks like

The OCSF classes in PRD section 6 exist as types pinned to one version, and every field today's filters use has a documented mapping.

## Acceptance criteria

- AC-1: Types for the OCSF classes 6003, 3002, 3007, 3008, 2004, 4003, 4001 and the chosen data-access class exist under `tools/src/`, with version 1.10.0 declared in exactly one place.
- AC-2: A test-only validator checks an event against a pinned copy of the OCSF schema, and tests in `tools/src/__tests__/` show it accepts a valid event of each class and rejects an invalid one.
- AC-3: `docs/ocsf-aws-mapping.md` maps every field used by today's filters and tool results, names the class for each event type, and gives a reason for every field with no mapping.
- AC-4: The document confirms or replaces Datastore Activity (6005) for S3 access, with the reason. Neither 3001 nor 3005 is used.
- AC-5: The OCSF licence (Apache 2.0) is attributed in `NOTICE` for any bundled schema content.

## Out of scope

Converting real records, which is the AWS normalizers item. Incident Finding (2005), which arrives in Stage 6.

## Research

- Requirements NOR-001, NOR-002, NOR-003: `docs/product/prd.md`, section 7, Stage 1 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `tools/src/types.ts`, `NOTICE`, `docs/`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

OCSF events are larger and more nested than today's flat records, and a thinner in-house format would be less work. The PRD chooses OCSF because sources can then arrive already converted, which an in-house format can never offer.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- OCSF version — 1.10.0, as the PRD checked
- Where validation runs — in tests only, so the running server needs no schema file or new runtime dependency
