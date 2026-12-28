---
id: item-20261227-evidence-honesty
title: "Report originals, missing fields and unreadable records"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-evidence-honesty
depends_on: [item-20261227-aws-normalizers]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-28 }
  - { status: done, at: 2026-12-28 }
requirements: [NOR-006, NOR-007, NOR-008]
milestone: stage-1
run: autopilot
priority: 3
---
# Report originals, missing fields and unreadable records

## Executive Summary

- **What it is** — Keep every original record retrievable, say which fields a source did not supply, and count records that could not be read.
- **Who benefits** — Incident analysts and the security lead.
- **Customer value** — They can tell "nothing happened" from "we could not see".
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 1.
- **Cost and risk** — Days. The main risk is making results larger.
- **Recommendation** — Do now — converting formats without this could hide evidence.

## In plain words

When logs are translated or damaged, details can disappear without anyone noticing. This keeps the original of every record, says when a source never provided a detail, and counts lines it could not read.

## Problem

Malformed lines are skipped silently today, and a missing source address becomes an empty string that looks like a real value.

## Who it's for

Incident analysts and the security lead.

## What success looks like

An analyst can get the unmodified record behind any event and can see every gap.

## Acceptance criteria

- AC-1: Every event has a stable ID, and a lookup by that ID returns the unmodified source record. Tests in `tools/src/__tests__/` cover all five AWS record types.
- AC-2: A field the source did not supply is reported as "not provided by source", not as an empty value.
- AC-3: Malformed and unclassified records are counted per source and appear in the coverage information. A fixture under `tools/src/__tests__/fixtures/` with broken lines proves the count.
- AC-4: Reference results still match, apart from differences listed in `docs/ocsf-aws-mapping.md`.

## Out of scope

The `list_sources` tool, which is Stage 2. Hiding secrets in original records, which is the next item.

## Research

- Requirements NOR-006, NOR-007, NOR-008: `docs/product/prd.md`, section 7, Stage 1 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `tools/src/backends/local-bundle.ts`, `tools/src/types.ts`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Keeping originals roughly doubles memory use. Reading them back from the file on request would avoid that, and the scale item measures whether it is needed.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Order — after the AWS normalizers rather than beside them as the PRD table suggests, because both change the same files
