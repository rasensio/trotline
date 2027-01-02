---
id: item-20261227-reasoning-review
title: "Add an optional review of the agent's reasoning"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-published-evaluation-runs, item-20270102-second-evaluation-runs]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [EVL-007]
milestone: stage-4
run: autopilot
priority: 6
---
# Add an optional review of the agent's reasoning

## Executive Summary

- **What it is** — Add an optional review, by a model or a person, of whether a report's conclusions follow from its evidence.
- **Who benefits** — Maintainers improving the agent.
- **Customer value** — They can see good answers reached for bad reasons.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 4.
- **Cost and risk** — Days. The main risk is people treating an opinion as a score.
- **Recommendation** — Do later — it is optional in the PRD.

## In plain words

The scoring tool checks for the right words, not good thinking. This adds an optional second opinion on the reasoning, reported separately so it never changes the main score.

## Problem

Keyword scoring cannot tell a justified conclusion from a lucky one.

## Who it's for

Maintainers improving the agent.

## What success looks like

A separate reasoning report exists and never changes the repeatable score.

## Acceptance criteria

- AC-1: An optional command under `evaluation/` reviews a report with a fixed set of questions and writes a separate result.
- AC-2: A test in `evaluation/__tests__/` shows that the repeatable score is identical with and without the review.
- AC-3: A person can complete the same questions with no model.
- AC-4: Nothing calls a model unless the user runs this command. Tests use a stub.

## Out of scope

Using the review to pass or fail a stage.

## Research

- Requirements EVL-007: `docs/product/prd.md`, section 7, Stage 4 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `evaluation/score.ts`, `evaluation/README.md`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

A model judging a model shares its blind spots. Keeping the result separate and allowing a person to do it limits the harm.

No answer given: Rodrigo asked for the questions to be answered from the PRD.
