---
id: item-20261227-aws-normalizers
title: "Move all AWS evidence onto OCSF with matching results"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-normalizer-interface]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [NOR-002, NOR-005, NOR-009, NOR-010]
milestone: stage-1
run: autopilot
priority: 6
---
# Move all AWS evidence onto OCSF with matching results

## Executive Summary

- **What it is** — Convert CloudTrail, GuardDuty, DNS, flow-log and S3 records to OCSF through shared normalizers, in both the offline and the live backend.
- **Who benefits** — Incident analysts using the tool on AWS today.
- **Customer value** — They see the same answers while the tool becomes able to hold other vendors' events.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 1.
- **Cost and risk** — Days. The main risk is a silent change in filtering, order or totals.
- **Recommendation** — Do now — it is the core of Stage 1.

## In plain words

This switches all the Amazon evidence to the common format. Nothing should look different to the analyst, and the recorded answers from before are used to prove it.

## Problem

The two backends convert records separately and into AWS-only types, so the tools cannot read anything else.

## Who it's for

Incident analysts using the tool on AWS today.

## What success looks like

Both backends produce OCSF events through the same normalizers, and results match the stored reference.

## Acceptance criteria

- AC-1: AWS normalizers under `tools/src/` implement the interface for CloudTrail, GuardDuty, DNS, flow logs and S3 access logs, and both files in `tools/src/backends/` use them.
- AC-2: Every event from `evidence/sample-incident/` and `evidence/demo-incident/` validates against the pinned OCSF schema in tests.
- AC-3: Both bundles load with no change to their files.
- AC-4: Event counts, order, filter matches and group totals match the Stage 0 reference results. Every difference is listed with its reason in `docs/ocsf-aws-mapping.md`.
- AC-5: `evaluation/samples/sample-incident-good.md` still passes and `evaluation/samples/sample-incident-weak.md` still fails.

## Out of scope

Renaming tools or filters, which is Stage 2. Testing against a live AWS account; the live path is tested with stubbed responses.

## Research

- Requirements NOR-002, NOR-005, NOR-009, NOR-010: `docs/product/prd.md`, section 7, Stage 1 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `tools/src/backends/local-bundle.ts`, `tools/src/backends/aws-readonly.ts`, `tools/src/tools.ts`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Keeping today's output shape while changing what is underneath means temporary translation code that Stage 2 deletes. It is worth it: without it nothing separates an intended change from a mistake.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Live backend checking — stubbed AWS responses, because an unattended run must not use real credentials
