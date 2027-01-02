---
id: item-20261227-okta-source
title: "Support Okta System Log exports"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-okta-source
depends_on: [item-20261227-bundle-manifest]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2027-01-01 }
  - { status: done, at: 2027-01-01 }
requirements: [SRC-001, SRC-002]
milestone: stage-4
run: autopilot
priority: 1
---
# Support Okta System Log exports

## Executive Summary

- **What it is** — Add Okta as the first non-AWS source: a normalizer, a mapping pack and a field-mapping document.
- **Who benefits** — Incident analysts whose incidents start at the identity provider.
- **Customer value** — They can investigate sign-ins and account changes in Okta exports.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 4.
- **Cost and risk** — Days. The main risk is discovering that the core still assumes AWS.
- **Recommendation** — Do now — it tests the central claim of the project.

## In plain words

This adds the first product that is not Amazon: Okta, which many companies use for sign-in. It must fit without changing the core, which proves the redesign worked.

## Problem

The design claims that a new source needs only its own files. Nothing has tested that.

## Who it's for

Incident analysts whose incidents start at the identity provider.

## What success looks like

Okta exports load, validate and map to techniques, with no change to the core.

## Acceptance criteria

- AC-1: An Okta normalizer under `tools/src/` converts sign-in, multi-factor, user, credential, role and application events, and every result validates.
- AC-2: An Okta mapping pack under `catalog/` covers the events the test incident will need, each with a reason and reference.
- AC-3: `docs/ocsf-okta-mapping.md` maps each field used and gives a reason for each one that is not.
- AC-4: Outside `.aidlc/`, the pull request changes only the source's own files, its test data and its registration. Any other change is listed in `docs/ocsf-okta-mapping.md` as a design fault.
- AC-5: Test data is synthetic, and all identifiers are fictional.

## Out of scope

A live Okta connection. The full test incident, which is the next item.

## Research

- Requirements SRC-001, SRC-002: `docs/product/prd.md`, section 7, Stage 4 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `tools/src/`, `catalog/`, `tools/src/__tests__/fixtures/`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Synthetic events follow the public documentation, and real exports may differ. The first real export someone supplies is the true test, so unknown event types must be counted, not dropped.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Source (D-2) — Okta System Log
