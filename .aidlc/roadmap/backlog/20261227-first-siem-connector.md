---
id: item-20261227-first-siem-connector
title: "Connect Elastic as the first live source"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-connector-interface]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [CON-003, SAF-002]
milestone: stage-5
run: autopilot
priority: 28
---
# Connect Elastic as the first live source

## Executive Summary

- **What it is** — Build a live, read-only connector to Elasticsearch, with an access guide and a check that shows a write is refused.
- **Who benefits** — Incident analysts whose logs are already collected in Elastic.
- **Customer value** — They can investigate without exporting files, and prove the agent cannot change anything.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 5.
- **Cost and risk** — A week or more. The main risk is that real deployments store events in shapes the test setup does not have.
- **Recommendation** — Do now — it is the only live source, and it can be tested on one machine.

## In plain words

Many companies already gather their logs in Elastic. This connects the tool directly to it, with permission to read only, and proves that permission by showing that an attempt to write is refused.

## Problem

After live AWS access was removed, the tool can only read exported files.

## Who it's for

Incident analysts whose logs are already collected in Elastic.

## What success looks like

An investigation completes against a live, non-production Elastic with verified read-only access.

## Acceptance criteria

- AC-1: A connector under `tools/src/` implements the interface for Elasticsearch, and unit tests use recorded or stubbed responses.
- AC-2: One documented command starts a pinned Elasticsearch version in Docker on localhost, loads the Okta test incident from `evidence/`, and creates a read-only API key at run time. No key is committed.
- AC-3: Against that container, a test shows that every tool returns the same events as the offline bundle, and that a write with the same key is refused. It runs apart from `npm test`, so the ordinary tests need no Docker.
- AC-4: `docs/elastic-access.md` describes the least-privilege role, how to create the key, and the check that shows a write is refused.
- AC-5: Records keep their original source record and pass through the existing normalizers. Documents without one are counted and reported as a gap, never dropped silently.
- AC-6: `docs/elastic-access.md` states the connector's time, volume and cost limits.
- AC-7: One full investigation with a model against the container is logged as a check by hand, with what it should show.

## Out of scope

A second connector. Storing or forwarding logs. Elastic Cloud, and any real or production cluster. Alerts, which are Stage 6.

## Research

- Requirements CON-003, SAF-002: `docs/product/prd.md`, section 7, Stage 5 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `tools/src/backends/`, `compose.yaml`, `docs/`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

No user has asked for Elastic, and the PRD preferred to wait for one. Elastic is chosen because its access can be tested honestly on one machine, without a cloud account or a real credential.

## Decisions

- Product (D-3) (Rodrigo, 2026-12-27) — Elastic, in place of any AWS service
- Test environment — a local container with keys created at run time; they are throwaway test keys, not real credentials
- Event format — read the original record from the document, usually `event.original`, and use the existing normalizers; the design may choose otherwise
- Elastic's image is pulled, never bundled; the guide names its licence
