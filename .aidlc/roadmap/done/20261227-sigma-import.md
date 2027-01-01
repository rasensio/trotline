---
id: item-20261227-sigma-import
title: "Import technique links from Sigma rules"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-sigma-import
depends_on: [item-20261227-mapping-packs]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-29 }
  - { status: done, at: 2027-01-01 }
requirements: [CAT-010]
milestone: stage-3
run: autopilot
priority: 4
---
# Import technique links from Sigma rules

## Executive Summary

- **What it is** — Add an importer that proposes mapping pack entries from Sigma rules carrying ATT&CK tags.
- **Who benefits** — Integrators writing a mapping pack.
- **Customer value** — They start from published links instead of an empty file.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 3.
- **Cost and risk** — Days. The main risk is importing links that are wrong or lack attribution.
- **Recommendation** — Do later — it is optional in the PRD and nothing depends on it.

## In plain words

A public collection of detection rules already links many events to attack types. This can suggest entries from it, which a person must approve before they are used.

## Problem

Writing links by hand is slow, and the PRD names it as the likeliest cause of delay in Stage 3.

## Who it's for

Integrators writing a mapping pack.

## What success looks like

A set of Sigma rules becomes reviewable suggestions that keep their source.

## Acceptance criteria

- AC-1: A command documented in `catalog/README.md` reads local Sigma rule files and writes suggested entries with rule ID, author and licence.
- AC-2: Suggested entries are not used by lookups until marked as reviewed. Tests in `tools/src/__tests__/` prove it.
- AC-3: Rules with no ATT&CK tag, or with a revoked technique, are listed as skipped with the reason.
- AC-4: Any bundled Sigma content is attributed under the Detection Rule License 1.1 in `NOTICE`.

## Out of scope

Running Sigma rules as detections, which is Stage 7. Downloading rules automatically.

## Research

- Requirements CAT-010: `docs/product/prd.md`, section 7, Stage 3 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `catalog/`, `NOTICE`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Sigma tags describe what a rule detects, not what a single event means, so many suggestions will be poor. That is why review is required, and why this ranks last in its stage.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Bundling Sigma rules — no; read files the user supplies
