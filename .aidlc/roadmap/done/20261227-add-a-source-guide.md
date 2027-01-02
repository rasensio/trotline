---
id: item-20261227-add-a-source-guide
title: "Publish a guide for adding a log source"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-add-a-source-guide
depends_on: [item-20261227-okta-source]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2027-01-01 }
  - { status: done, at: 2027-01-02 }
requirements: [SRC-005]
milestone: stage-4
run: autopilot
priority: 2
---
# Publish a guide for adding a log source

## Executive Summary

- **What it is** — Write a step-by-step guide for adding a source, checked by adding a small test source using only the guide.
- **Who benefits** — Integrators outside the project.
- **Customer value** — They can add their own log source without help.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 4.
- **Cost and risk** — Hours to a day. The main risk is a guide that assumes knowledge the reader lacks.
- **Recommendation** — Do now — the steps are fresh once Okta is done.

## In plain words

Other people should be able to connect their own products. This writes clear instructions and tests them by following them exactly to add a small example.

## Problem

How to add a source is known only from reading the Okta code.

## Who it's for

Integrators outside the project.

## What success looks like

Someone who did not build the project can follow it.

## Acceptance criteria

- AC-1: `docs/adding-a-source.md` covers the normalizer, mapping pack, field mapping, manifest, test data and checks, with commands that work as written.
- AC-2: A small test source under `tools/src/__tests__/fixtures/` was built by following only the guide, and every gap found that way is fixed in it.
- AC-3: `CONTRIBUTING.md` links to the guide.
- AC-4: A trial by a person who did not build the project is logged as a check by hand, with what it should show.

## Out of scope

Live connectors, which have their own interface in Stage 5.

## Research

- Requirements SRC-005: `docs/product/prd.md`, section 7, Stage 4 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `CONTRIBUTING.md`, `docs/`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Only a person new to the project can really test the guide. The agent's trial finds missing steps, and the check by hand completes the requirement.

No answer given: Rodrigo asked for the questions to be answered from the PRD.
