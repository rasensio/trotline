---
id: item-20261227-normalizer-interface
title: "Define the normalizer interface and try it on non-AWS events"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-normalizer-interface
depends_on: [item-20261227-ocsf-types-and-validation]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-28 }
  - { status: done, at: 2026-12-28 }
requirements: [NOR-004, NOR-011]
milestone: stage-1
run: autopilot
priority: 4
---
# Define the normalizer interface and try it on non-AWS events

## Executive Summary

- **What it is** — Define the vendor-neutral interface that turns source records into OCSF events, and prove it early on a few Okta sign-in events.
- **Who benefits** — Integrators adding a log source.
- **Customer value** — A new source has one clear contract to implement.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 1.
- **Cost and risk** — Days. The main risk is an interface that only fits AWS.
- **Recommendation** — Do now — it is cheap to change before the AWS code depends on it.

## In plain words

Each log source needs a translator into the common format. This defines what a translator looks like and tests the idea on a handful of made-up Okta sign-ins, so we find out early if it only suits Amazon.

## Problem

Record conversion is written inside the offline backend today, in `tools/src/backends/local-bundle.ts`, with no contract another source could follow.

## Who it's for

Integrators adding a log source.

## What success looks like

At least five non-AWS event types convert and validate without changing the interface.

## Acceptance criteria

- AC-1: A normalizer interface under `tools/src/` turns a source record into zero or more OCSF events, and can report a record it could not parse or classify. A test finds no vendor name in it.
- AC-2: Synthetic Okta System Log fixtures under `tools/src/__tests__/fixtures/` cover at least five event types, including a failed sign-in, and use fictional identifiers only.
- AC-3: Tests in `tools/src/__tests__/` convert those fixtures and validate every result against the pinned OCSF schema.
- AC-4: The interface can carry the original record, the fields a source could not supply, and the source's scope, even though later items fill these in.

## Out of scope

A complete Okta source, which is Stage 4. Moving AWS onto the interface.

## Research

- Requirements NOR-004, NOR-011: `docs/product/prd.md`, section 7, Stage 1 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `tools/src/backends/local-bundle.ts`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Five hand-written events cannot prove an interface fits a real product. They can disprove it cheaply, and that is all this item claims; Stage 4 is the proof.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- First non-AWS source (D-2) — Okta System Log, the PRD's proposal
