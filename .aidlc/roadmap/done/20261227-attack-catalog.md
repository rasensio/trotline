---
id: item-20261227-attack-catalog
title: "Generate the technique catalog from official ATT&CK data"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-attack-catalog
depends_on: [item-20261227-read-only-and-injection-tests]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-29 }
  - { status: done, at: 2026-12-29 }
requirements: [CAT-001, CAT-002, CAT-003, LIC-001]
milestone: stage-3
run: autopilot
priority: 1
---
# Generate the technique catalog from official ATT&CK data

## Executive Summary

- **What it is** — Build a reduced catalog of all active ATT&CK techniques from the official data, with revoked IDs pointing to their replacements.
- **Who benefits** — Incident analysts.
- **Customer value** — Reports use technique IDs that exist and are current.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 3.
- **Cost and risk** — Days. The main risk is a change in the source data's format.
- **Recommendation** — Do now — it starts Stage 3.

## In plain words

The list of attack techniques is out of date, and some entries were never official. This rebuilds it from the official source with one command and redirects old codes to their new ones.

## Problem

The catalog has 85 techniques written around CloudTrail. Some IDs have been revoked, including `T1562.008`, which the sample answer key treats as critical.

## Who it's for

Incident analysts.

## What success looks like

One command rebuilds a small, current catalog that knows about replaced IDs.

## Acceptance criteria

- AC-1: One documented command in `catalog/README.md` rebuilds the catalog from ATT&CK Enterprise 20.2, checking the download against a recorded checksum.
- AC-2: The catalog in `catalog/` contains all 706 active techniques and only the fields the tools use. The 55 MB source file is not committed.
- AC-3: Looking up `T1562.008` returns `T1685.002` and says the ID changed. Deprecated techniques without a replacement say so. Tests are in `tools/src/__tests__/`.
- AC-4: The MITRE copyright notice and licence ship with the catalog, and `NOTICE` attributes MITRE and OCSF.
- AC-5: Building and testing the project needs no download.

## Out of scope

Linking events to techniques, which is the next item. ATT&CK for mobile or industrial systems.

## Research

- Requirements CAT-001, CAT-002, CAT-003, LIC-001: `docs/product/prd.md`, section 7, Stage 3 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `catalog/load.ts`, `catalog/types.ts`, `catalog/ttc.json`, `NOTICE`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

All 706 techniques are far more than the test incidents use. A partial list would again leave the agent unable to say whether an ID is wrong or only missing.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- ATT&CK version — Enterprise 20.2, pinned; upgrades are separate work
