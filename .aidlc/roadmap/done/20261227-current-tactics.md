---
id: item-20261227-current-tactics
title: "Use the current ATT&CK tactics everywhere"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-current-tactics
depends_on: [item-20261227-mapping-packs]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-29 }
  - { status: done, at: 2026-12-29 }
requirements: [CAT-004]
milestone: stage-3
run: autopilot
priority: 3
---
# Use the current ATT&CK tactics everywhere

## Executive Summary

- **What it is** — Replace Defense Evasion with Stealth and Defense Impairment in the prompt, templates, catalog and answer keys.
- **Who benefits** — Incident analysts.
- **Customer value** — Reports match the ATT&CK version that readers will look up.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 3.
- **Cost and risk** — Hours. The main risk is an answer key that no longer matches the catalog.
- **Recommendation** — Do now — it completes Stage 3.

## In plain words

The official list of attacker goals changed: one category was split in two. This updates every place that uses the old name so they all agree.

## Problem

ATT&CK 19 split Defense Evasion. The catalog, the workflow and both AWS answer keys still use the old tactic and the revoked `T1562.008`.

## Who it's for

Incident analysts.

## What success looks like

Every file agrees, and the AWS samples pass against the updated keys.

## Acceptance criteria

- AC-1: A test in `tools/src/__tests__/` finds the same tactic list in `workflow/`, `catalog/` and `evaluation/answer-keys/`, and no use of Defense Evasion as a current tactic.
- AC-2: Both `evaluation/answer-keys/sample-incident.json` and `evaluation/answer-keys/demo-incident.json` use only current technique IDs.
- AC-3: `evaluation/samples/sample-incident-good.md`, updated to current IDs, passes and `evaluation/samples/sample-incident-weak.md` fails.

## Out of scope

Changing how scoring works, which is Stage 4.

## Research

- Requirements CAT-004: `docs/product/prd.md`, section 7, Stage 3 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `workflow/schemas/ttc-coverage.md`, `evaluation/answer-keys/`, `catalog/`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Editing the good sample and its key together makes passing certain. The review must check that only technique and tactic names changed.

No answer given: Rodrigo asked for the questions to be answered from the PRD.
