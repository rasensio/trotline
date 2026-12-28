---
id: item-20261227-detection-rules
title: "Detect with tested Sigma rules"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-rolling-event-store]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [DET-001, DET-002, DET-004]
milestone: stage-7
run: autopilot
priority: 42
---
# Detect with tested Sigma rules

## Executive Summary

- **What it is** — Evaluate every stream event with Sigma rules, without a model, and enable only rules that have passing tests.
- **Who benefits** — Teams with no detection product.
- **Customer value** — They get known detections that work even when the AI is unavailable.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 7.
- **Cost and risk** — A week or more. The main risk is a rule that is only partly supported and silently misses events.
- **Recommendation** — Do later — only if Stage 7 is approved.

## In plain words

Simple, tested rules will watch every event and decide when something looks wrong. The AI is called only after a rule fires, which keeps it fast and affordable.

## Problem

Sending every event to a model would be slow and expensive, and there are no rules today.

## Who it's for

Teams with no detection product.

## What success looks like

A documented set of rules runs on the stream with the model unavailable.

## Acceptance criteria

- AC-1: A rule engine in `service/` evaluates every event for the classes in PRD section 6 and calls no model. A test runs it with the model unavailable.
- AC-2: A documented set of Sigma rules runs. A rule that uses an unsupported feature is refused with the reason, never partly applied.
- AC-3: A rule cannot be enabled without at least one event that must match and one that must not. A test enforces it.
- AC-4: `NOTICE` attributes any bundled rules under the Detection Rule License 1.1.

## Out of scope

Rules that count or link events, which come next. Writing new detections.

## Research

- Requirements DET-001, DET-002, DET-004: `docs/product/prd.md`, section 7, Stage 7 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `service/`, `catalog/`, `NOTICE`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

An existing Sigma engine may do this better than new code. The design must look for one with a suitable licence before writing its own.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Rule selection — a small set for Okta and AWS that covers the test incidents
