---
id: item-20261227-offline-safety-and-scale
title: "Redact secrets, stay offline and handle large bundles"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-offline-safety-and-scale
depends_on: [item-20261227-evidence-honesty]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-28 }
  - { status: done, at: 2026-12-28 }
requirements: [SAF-004, SAF-005, NFR-001]
milestone: stage-1
run: autopilot
priority: 1
---
# Redact secrets, stay offline and handle large bundles

## Executive Summary

- **What it is** — Hide known credential formats in every tool result, prove offline mode opens no connection, and load 500,000 events quickly.
- **Who benefits** — Security leads and incident analysts.
- **Customer value** — They can use real exported logs without leaking secrets or waiting minutes.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 1.
- **Cost and risk** — Days. The main risk is a redaction rule that hides useful evidence.
- **Recommendation** — Do now — tool results go to a model provider, so secrets must be removed first.

## In plain words

Real logs can contain passwords and keys, and can be very large. This hides secrets before the AI sees them, proves offline mode never touches the network, and keeps big log files fast.

## Problem

Original records are now retrievable, so a secret in a log would be returned as is. Nothing tests the offline promise, and the loader has only been used on bundles of a few hundred events.

## Who it's for

Security leads and incident analysts.

## What success looks like

Known secret formats never leave the tool server, offline runs make no connections, and a 500,000-event bundle is usable.

## Acceptance criteria

- AC-1: Known credential formats, including AWS secret keys, session tokens, private keys, bearer tokens and passwords in URLs, are redacted in every tool result and in original records. The redaction is visible. Tests are in `tools/src/__tests__/`.
- AC-2: Access key IDs, user names and addresses are not redacted, because they are evidence.
- AC-3: A test fails if an offline run through `tools/src/index.ts` opens a network connection.
- AC-4: A script under `evaluation/` generates a 500,000-event bundle and measures it: loading under 60 seconds and searches under 2 seconds. The machine and the results are recorded in `docs/ARCHITECTURE.md`.

## Out of scope

Finding secrets of unknown formats. Running the large benchmark on every pull request.

## Research

- Requirements SAF-004, SAF-005, NFR-001: `docs/product/prd.md`, section 7, Stage 1 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `tools/src/tools.ts`, `tools/src/index.ts`, `evaluation/score.ts`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Pattern-based redaction gives false comfort because it misses formats nobody listed. The documentation must say so, and the list must be easy to extend.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Performance target — the PRD's proposed 500,000 events
- Access key IDs — kept, because they identify the actor
