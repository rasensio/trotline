---
id: item-20261227-finding-format
title: "Produce checked, labelled findings"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-case-store]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [RES-001, RES-002, RES-003]
milestone: stage-6
run: autopilot
priority: 21
---
# Produce checked, labelled findings

## Executive Summary

- **What it is** — Define the finding as an OCSF Incident Finding, check it with code, and label it as not reviewed by a person.
- **Who benefits** — On-call responders.
- **Customer value** — Every finding has the same parts, cites evidence that exists, and is honest about its status.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 6.
- **Cost and risk** — Days. The main risk is a check that passes a finding whose evidence does not support it.
- **Recommendation** — Do now — the runner and every notification use this format.

## In plain words

When the AI works alone, its answer must be checked. This sets a standard form for each finding, confirms that the evidence it mentions is real, and marks it "not reviewed by a person".

## Problem

Findings are free text today, checked by the analyst who is present. With nobody present, invented evidence would go straight to the team.

## Who it's for

On-call responders.

## What success looks like

No finding leaves without passing the checks and carrying the label.

## Acceptance criteria

- AC-1: Incident Finding (2005) is added to the types under `tools/src/`. A finding in `service/` has severity, confidence, summary, affected identities and resources, techniques, evidence IDs, visibility gaps and recommended actions, and validates.
- AC-2: A finding that cites evidence that does not exist in its case, uses an unknown technique or misses a required field becomes "needs a person" with the reason.
- AC-3: The label "AI triage, not reviewed by a person" is part of the data, and only a recorded analyst decision removes it.
- AC-4: Tests cover each rejection reason.

## Out of scope

Judging whether the evidence supports the conclusion. Sending findings.

## Research

- Requirements RES-001, RES-002, RES-003: `docs/product/prd.md`, section 7, Stage 6 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `tools/src/types.ts`, `workflow/schemas/triage-report.md`, `service/`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Real evidence IDs do not mean the conclusion is right. The label, the analyst's review and shadow mode deal with that; this check stops only invention and omission.

No answer given: Rodrigo asked for the questions to be answered from the PRD.
