---
id: item-20261227-bundle-manifest
title: "Describe bundles with a manifest and accept OCSF files"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-bundle-manifest
depends_on: [item-20261227-current-tactics]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-29 }
  - { status: done, at: 2027-01-01 }
requirements: [SRC-003, SRC-004]
milestone: stage-4
run: autopilot
priority: 6
---
# Describe bundles with a manifest and accept OCSF files

## Executive Summary

- **What it is** — Let a bundle declare its files and sources in a manifest, and load files that already contain OCSF events.
- **Who benefits** — Incident analysts and integrators.
- **Customer value** — One case can mix sources, and tools that already export OCSF work with no translator.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 4.
- **Cost and risk** — Days. The main risk is breaking bundles that have no manifest.
- **Recommendation** — Do now — the non-AWS source needs a way to be loaded.

## In plain words

Today log files must have fixed Amazon file names. This adds a small contents file so a case can mix logs from several products, including logs already in the common format.

## Problem

`tools/src/backends/local-bundle.ts` looks for fixed CloudTrail file names, and `adapters/claude-code/start.sh` refuses a bundle without one.

## Who it's for

Incident analysts and integrators.

## What success looks like

A mixed bundle loads from its manifest, and today's bundles load unchanged.

## Acceptance criteria

- AC-1: A documented manifest names each file, its source and its scope. A test bundle under `tools/src/__tests__/fixtures/` mixes two sources.
- AC-2: Both bundles under `evidence/` still load without a manifest.
- AC-3: A valid OCSF 1.10.0 file loads with no normalizer. An older version is converted or refused with a message that names both versions.
- AC-4: A manifest cannot name a file outside its bundle folder, and a missing file is reported as a gap.
- AC-5: `adapters/claude-code/start.sh` accepts a bundle that has a manifest and no CloudTrail file.

## Out of scope

Reading compressed archives. Converting every older OCSF version.

## Research

- Requirements SRC-003, SRC-004: `docs/product/prd.md`, section 7, Stage 4 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `tools/src/backends/local-bundle.ts`, `tools/src/config.ts`, `adapters/claude-code/start.sh`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Detecting the format from the content would save the user from writing a manifest. Guessing wrongly would misread evidence silently, so the manifest states it.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Older OCSF versions — refuse them with a clear message at first; convert one when someone needs it
