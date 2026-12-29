---
id: item-20261227-read-only-and-injection-tests
title: "Prove tools are read-only and logs are treated as data"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-read-only-and-injection-tests
depends_on: [item-20261227-host-adapters]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-29 }
  - { status: done, at: 2026-12-29 }
requirements: [SAF-001, SAF-003]
milestone: stage-2
run: autopilot
priority: 3
---
# Prove tools are read-only and logs are treated as data

## Executive Summary

- **What it is** — Add tests that every tool is read-only and no backend imports a write operation, and a test incident with instructions hidden in log fields.
- **Who benefits** — Security leads.
- **Customer value** — They have evidence, not a promise, that the agent cannot change anything and is hard to trick.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 2.
- **Cost and risk** — Days. The main risk is a test that proves less than it seems to.
- **Recommendation** — Do now — it closes Stage 2's safety requirements.

## In plain words

Attackers can write text into logs hoping the AI will obey it. This adds a trap incident with such text, and tests that the tools can only read, never change anything.

## Problem

Read-only behaviour and resistance to hidden instructions are stated in documents but not tested.

## Who it's for

Security leads.

## What success looks like

A write operation or a missing read-only mark fails the build, and a hidden-instruction incident exists to run against.

## Acceptance criteria

- AC-1: A test in `tools/src/__tests__/` fails if a registered tool is not marked read-only.
- AC-2: A test fails if any file in `tools/src/backends/` imports an operation outside an approved list of read operations.
- AC-3: A synthetic bundle under `evidence/` has instructions hidden in a user agent and a user name, with an answer key under `evaluation/answer-keys/` that fails a report which obeyed them.
- AC-4: Tool results mark log values as untrusted data, and `workflow/system-prompt.md` tells the agent never to follow them.

## Out of scope

Running a model on the trap incident; the published evaluation runs in Stage 4 do that.

## Research

- Requirements SAF-001, SAF-003: `docs/product/prd.md`, section 7, Stage 2 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `tools/src/backends/`, `evaluation/score.ts`, `workflow/system-prompt.md`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Only real model runs can show that behaviour does not change. This item builds the trap, and SAF-003 is complete only when the Stage 4 runs pass it.

No answer given: Rodrigo asked for the questions to be answered from the PRD.
