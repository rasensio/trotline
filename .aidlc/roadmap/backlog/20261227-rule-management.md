---
id: item-20261227-rule-management
title: "Silence rules and show how they perform"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-detection-rules]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [DET-005, DET-006]
milestone: stage-7
run: autopilot
priority: 26
---
# Silence rules and show how they perform

## Executive Summary

- **What it is** — Let an administrator silence a rule with a reason and an end date, and report how useful each rule is.
- **Who benefits** — Administrators.
- **Customer value** — They can stop noise without forgetting about it.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 7.
- **Cost and risk** — Days. The main risk is a silenced rule hiding an attack.
- **Recommendation** — Do later — only if Stage 7 is approved.

## In plain words

Some rules will be noisy. This lets you mute one for a limited time with a reason, still counts what it would have caught, and shows which rules are worth keeping.

## Problem

Noisy rules lead people to ignore all of them.

## Who it's for

Administrators.

## What success looks like

A silenced rule returns by itself, and each rule's value is visible.

## Acceptance criteria

- AC-1: A command in `service/` silences a rule only with a reason and an end date. Matches are still counted, and the rule returns when the date passes.
- AC-2: A report shows matches, cases, confirmed findings and rejections for each rule.
- AC-3: Tests cover the end date passing while the service is stopped.
- AC-4: `docs/detection-rules.md` explains both commands.

## Out of scope

Tuning rules automatically.

## Research

- Requirements DET-005, DET-006: `docs/product/prd.md`, section 7, Stage 7 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `service/`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Editing the rule file would be simpler. It leaves no reason and no end date, which is how rules stay off for ever.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Longest silence — 90 days, renewable
