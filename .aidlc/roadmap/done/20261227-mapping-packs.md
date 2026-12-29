---
id: item-20261227-mapping-packs
title: "Move event-to-technique links into mapping packs"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-mapping-packs
depends_on: [item-20261227-attack-catalog]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-29 }
  - { status: done, at: 2026-12-29 }
requirements: [CAT-005, CAT-006, CAT-007, CAT-008, CAT-009]
milestone: stage-3
run: autopilot
priority: 2
---
# Move event-to-technique links into mapping packs

## Executive Summary

- **What it is** — Define a mapping pack format per source, move the AWS links into the first pack, and say clearly when an event has no mapping.
- **Who benefits** — Integrators and incident analysts.
- **Customer value** — A new source brings its own technique links without touching the catalog.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 3.
- **Cost and risk** — Days. The main risk is losing an existing AWS link.
- **Recommendation** — Do now — the Okta source needs the format.

## In plain words

Knowing which log event suggests which attack is specific to each product. This puts that knowledge in one file per product, and says "we don't know" when an event is not listed instead of staying silent.

## Problem

The links are stored inside the catalog, keyed by CloudTrail event name. An unknown event returns an empty list, which reads as harmless.

## Who it's for

Integrators and incident analysts.

## What success looks like

AWS lookups give the same techniques or their documented replacements, from a pack that any source could copy.

## Acceptance criteria

- AC-1: A documented pack format in `catalog/README.md` gives each entry a source, event match, technique, reason and reference.
- AC-2: An AWS pack under `catalog/` returns, for every CloudTrail event in today's `catalog/ttc.json`, the same technique or its documented replacement. A test compares them all.
- AC-3: The 32 IDs that are not in ATT&CK stay available, labelled as an extension, and are never presented as official.
- AC-4: An unknown event returns an explicit "no mapping" result that says it does not mean harmless.
- AC-5: A test in `tools/src/__tests__/` fails when a pack points to an unknown or revoked technique.

## Out of scope

Mapping more AWS events than today. Importing Sigma links.

## Research

- Requirements CAT-005, CAT-006, CAT-007, CAT-008, CAT-009: `docs/product/prd.md`, section 7, Stage 3 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `catalog/ttc.json`, `catalog/load.ts`, `tools/src/tools.ts`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

A separate file format for one source looks like structure ahead of need. The second source arrives in the next stage, and SRC-002 forbids changing the core to add it.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Scope of AWS mappings — keep today's; the PRD advises mapping only what the test incidents use first
