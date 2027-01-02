---
id: item-20261227-non-aws-incident
title: "Create a synthetic incident with no AWS data"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-non-aws-incident
depends_on: [item-20261227-okta-source, item-20261227-neutral-scorer]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2027-01-01 }
  - { status: done, at: 2027-01-02 }
requirements: [EVL-001, EVL-002]
milestone: stage-4
run: autopilot
priority: 1
---
# Create a synthetic incident with no AWS data

## Executive Summary

- **What it is** — Create a realistic Okta-only incident and commit its answer key before the evidence and before any run.
- **Who benefits** — Maintainers and the security lead.
- **Customer value** — There is a fair test of whether the agent works without AWS.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 4.
- **Cost and risk** — Days. The main risk is an incident that is too easy.
- **Recommendation** — Do now — it is the PRD's success test.

## In plain words

To prove the tool works beyond Amazon we need a practice case with no Amazon data. This creates one, with an attacker, normal staff, a suspicious-looking innocent person and missing logs. The answers are written first.

## Problem

Both existing incidents are AWS, so nothing can show that the project is vendor-neutral.

## Who it's for

Maintainers and the security lead.

## What success looks like

A bundle and answer key exist that a careless agent would fail.

## Acceptance criteria

- AC-1: A bundle under `evidence/` with a manifest contains attacker activity, normal activity, failed attempts, one innocent user who looks suspicious, and at least three visibility gaps. It has no AWS data.
- AC-2: Its answer key under `evaluation/answer-keys/` is committed in an earlier commit than the evidence, and the pull request says to keep both commits.
- AC-3: A generator script produces the evidence, and running it again gives identical files.
- AC-4: Tests in `evaluation/__tests__/` check that each indicator in the key exists in the evidence, and that a good sample report passes and a weak one fails.
- AC-5: All identifiers are fictional, and addresses come from documentation ranges.

## Out of scope

Running the agent on it. Mixing in AWS data, which is the cross-source incident.

## Research

- Requirements EVL-001, EVL-002: `docs/product/prd.md`, section 7, Stage 4 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `demo/generate.mjs`, `evaluation/answer-keys/demo-incident.json`, `evaluation/__tests__/demo-incident.test.ts`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

The same kind of model writes the incident and later solves it, so it may be easier than a real one. A person should read the key before the published runs.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Merge method — a merge commit, not a squash, so the history shows the key came first
