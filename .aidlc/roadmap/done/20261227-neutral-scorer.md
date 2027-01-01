---
id: item-20261227-neutral-scorer
title: "Make the scorer vendor-neutral and harder to fool"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-neutral-scorer
depends_on: [item-20261227-current-tactics]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-29 }
  - { status: done, at: 2026-12-29 }
requirements: [EVL-003, EVL-004]
milestone: stage-4
run: autopilot
priority: 5
---
# Make the scorer vendor-neutral and harder to fool

## Executive Summary

- **What it is** — Take every expectation from the answer key, and stop giving a technique's points for naming only its tactic.
- **Who benefits** — Maintainers and the security lead.
- **Customer value** — A passing score means the report found the right things.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 4.
- **Cost and risk** — Days. The main risk is breaking comparison with earlier scores.
- **Recommendation** — Do now — the non-AWS proof is worth only as much as its scorer.

## In plain words

The scoring tool gives points for using the right general word, even when the finding is wrong. This makes it demand the real technique and evidence, and removes its Amazon assumptions.

## Problem

In `evaluation/score.ts` a technique counts as found when the report contains its tactic name anywhere. Secret patterns are AWS-specific.

## Who it's for

Maintainers and the security lead.

## What success looks like

Vague reports lose points, and a new incident needs only a new answer key.

## Acceptance criteria

- AC-1: `evaluation/score.ts` contains no vendor name, and techniques, thresholds and expected gaps come only from the answer key.
- AC-2: A report that says "Persistence" without the technique or its evidence earns no points for that technique. Tests in `evaluation/__tests__/` cover it.
- AC-3: A ruled-out technique counts only when the wording that rules it out is near that technique, not anywhere in the report.
- AC-4: `evaluation/samples/sample-incident-good.md` passes and `evaluation/samples/sample-incident-weak.md` fails. Both scores, before and after, are recorded in `evaluation/README.md`.

## Out of scope

Judging reasoning, which is the optional reasoning review.

## Research

- Requirements EVL-003, EVL-004: `docs/product/prd.md`, section 7, Stage 4 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `evaluation/score.ts`, `evaluation/types.ts`, `evaluation/README.md`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

It is still keyword matching, and a determined writer can still fool it. Its value is that it gives the same answer every time; the reasoning review covers the rest.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Replacement IDs — a revoked ID that the catalog redirects counts as its replacement
