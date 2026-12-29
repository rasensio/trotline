---
id: item-20261227-neutral-workflow
title: "Remove vendor wording from the investigation workflow"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-neutral-workflow
depends_on: [item-20261227-compact-results, item-20261227-list-sources]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-29 }
  - { status: done, at: 2026-12-29 }
requirements: [WRK-001, WRK-002, WRK-003, WRK-004]
milestone: stage-2
run: autopilot
priority: 1
---
# Remove vendor wording from the investigation workflow

## Executive Summary

- **What it is** — Rewrite the prompt, templates and communication rules without vendor terms, require a coverage report in Phase 1, and add optional guidance per source.
- **Who benefits** — Incident analysts.
- **Customer value** — The same method works on any source, and AWS cases keep their AWS advice.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 2.
- **Cost and risk** — Days. The main risk is removing or weakening a safeguard while rewording.
- **Recommendation** — Do now — the tools no longer match the current wording.

## In plain words

The instructions that guide the AI talk about Amazon throughout. This makes them general, moves the Amazon advice into a separate file loaded only when needed, and keeps every safety rule.

## Problem

`workflow/` refers to CloudTrail, IAM, GuardDuty and AWS accounts, so the agent looks for things other sources do not have.

## Who it's for

Incident analysts.

## What success looks like

The core workflow names no vendor, every safeguard is still there, and Phase 1 reports coverage.

## Acceptance criteria

- AC-1: A test in `tools/src/__tests__/` finds no vendor name in `workflow/system-prompt.md`, `workflow/communication-guidelines.md` or `workflow/schemas/` outside a short approved list of examples.
- AC-2: The change includes `docs/workflow-safeguards.md`, which lists every phase, stop point, loop-back rule and draft-only rule from before, with where each one is now. None is missing or weaker.
- AC-3: Phase 1 in `workflow/system-prompt.md` requires `list_sources` and a report of available sources and gaps.
- AC-4: AWS-specific guidance is in its own file under `workflow/`, and is loaded only when AWS evidence is present. A test shows that a case without AWS loads none.
- AC-5: All generated prompts are regenerated.

## Out of scope

New investigation phases. Guidance for sources that do not exist yet.

## Research

- Requirements WRK-001, WRK-002, WRK-003, WRK-004: `docs/product/prd.md`, section 7, Stage 2 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `workflow/system-prompt.md`, `workflow/communication-guidelines.md`, `workflow/schemas/`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

An automated test cannot show that the agent still investigates as well. That is measured with real runs in Stage 4, so a loss of quality would be found late.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- How guidance reaches the agent — through a tool result such as `list_sources`, because the hosts load the prompt before the evidence is known; the design may choose otherwise
