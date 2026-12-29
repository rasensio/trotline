---
id: item-20261227-neutral-tools
title: "Give the tools neutral names, filters and cross-class search"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-neutral-tools
depends_on: [item-20261227-typed-scopes]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-29 }
  - { status: done, at: 2026-12-29 }
requirements: [TOL-001, TOL-002, TOL-006, TOL-007]
milestone: stage-2
run: autopilot
priority: 3
---
# Give the tools neutral names, filters and cross-class search

## Executive Summary

- **What it is** — Rename the tools and filters without vendor terms, search all event classes at once, and use OCSF severity and neutral resource types.
- **Who benefits** — Incident analysts.
- **Customer value** — One search by person shows their sign-ins, API calls and data access together, in time order.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 2.
- **Cost and risk** — Days to a week. The main risk is that vaguer names make the agent use the tools worse.
- **Recommendation** — Do now — it is the centre of Stage 2.

## In plain words

The tools have Amazon words in their names and can only search one kind of log at a time. This gives them plain names and lets one search show everything a person did, across all logs.

## Problem

Tool descriptions and filters name CloudTrail, GuardDuty, Route 53 and S3, `query_state` accepts five AWS resource kinds, and severity uses GuardDuty's scale.

## Who it's for

Incident analysts.

## What success looks like

No tool mentions a vendor, and one query returns an actor's activity across classes.

## Acceptance criteria

- AC-1: `tools/src/tools.ts` registers the tools named in PRD section 6 except `list_sources`, with `inventory_search` and `data_access_search` replacing the old names. The old names are gone.
- AC-2: A test in `tools/src/__tests__/` fails if a tool name, description or filter contains a vendor name.
- AC-3: One search by actor returns that actor's sign-ins, API calls and data access in time order, tested on `evidence/sample-incident/`.
- AC-4: The neutral types user, credential, role, host and data store replace the five AWS kinds, and each old kind maps to one.
- AC-5: Findings use OCSF severity levels and keep the vendor's own score. `docs/ocsf-aws-mapping.md` has the GuardDuty conversion table.
- AC-6: Stage 0 reference queries, translated to the new filters, return the same events. `demo/tour.mjs` works with the new names.

## Out of scope

Shorter results and `list_sources`, which are separate items. Prompt wording, beyond the tool names it must use to keep working.

## Research

- Requirements TOL-001, TOL-002, TOL-006, TOL-007: `docs/product/prd.md`, section 7, Stage 2 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `tools/src/tools.ts`, `tools/src/types.ts`, `demo/tour.mjs`, `workflow/system-prompt.md`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Specific names help a model choose the right tool, and neutral ones may lower quality on AWS. The PRD accepts this risk and answers it with per-source guidance and measured runs.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Old tool names as aliases (D-4) — no; the project is at 0.1.0 and duplicates confuse the model
