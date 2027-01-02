---
id: item-20261227-cross-source-incident
title: "Create an incident that crosses two sources"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-cross-source-incident
depends_on: [item-20261227-non-aws-incident]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2027-01-02 }
  - { status: done, at: 2027-01-02 }
requirements: [EVL-006]
milestone: stage-4
run: autopilot
priority: 3
---
# Create an incident that crosses two sources

## Executive Summary

- **What it is** — Create a synthetic incident where one stolen identity is used first in Okta and then in AWS.
- **Who benefits** — Incident analysts.
- **Customer value** — The agent is tested on the case the project exists for: one attacker across two products.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 4.
- **Cost and risk** — Days. The main risk is making the link between accounts too obvious.
- **Recommendation** — Do now — Stage 7 reuses it.

## In plain words

Real attacks move between products. This creates a practice case where someone steals a sign-in and then uses it in the Amazon cloud, to test whether the tool connects the two.

## Problem

No test incident needs evidence from two vendors to be joined.

## Who it's for

Incident analysts.

## What success looks like

A report passes only if it links the same person's activity in both sources.

## Acceptance criteria

- AC-1: A bundle under `evidence/` contains Okta and AWS evidence for one incident with two scopes, plus unrelated normal activity in both.
- AC-2: Its answer key under `evaluation/answer-keys/` is committed before the evidence, and requires the link between the two identities.
- AC-3: Tests in `evaluation/__tests__/` show that a sample report without the link fails.
- AC-4: One search by actor finds the person's activity in both sources, or the documentation explains which second search is needed.

## Out of scope

Automatic identity matching between products.

## Research

- Requirements EVL-006: `docs/product/prd.md`, section 7, Stage 4 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `evidence/`, `evaluation/answer-keys/`, `demo/generate.mjs`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Okta and AWS name the same person differently. If the agent cannot join them, that is a product gap to record, not a reason to make the names match.

No answer given: Rodrigo asked for the questions to be answered from the PRD.
