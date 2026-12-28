---
id: item-20261227-unattended-safety-tests
title: "Prove hidden instructions and credentials cannot leak"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-service-watchdog, item-20261227-slack-notifications]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [SAF-007, SAF-008]
milestone: stage-6
run: autopilot
priority: 40
---
# Prove hidden instructions and credentials cannot leak

## Executive Summary

- **What it is** — Test the whole unattended path with planted instructions, and prove that service credentials never reach the agent.
- **Who benefits** — Security leads.
- **Customer value** — They have evidence that an attacker cannot steer unattended findings or obtain credentials.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 6.
- **Cost and risk** — Days. The main risk is testing only the attacks we thought of.
- **Recommendation** — Do now — required before any real notification.

## In plain words

An attacker may plant text in logs to fool the AI while nobody is watching. This attacks our own system that way and proves the messages, recipients and passwords stay safe.

## Problem

Unattended runs have no person to notice odd behaviour, and the service holds several credentials.

## Who it's for

Security leads.

## What success looks like

Planted instructions change nothing that code controls, and no credential appears anywhere the agent can read.

## Acceptance criteria

- AC-1: Tests in `service/` send alerts and events with planted instructions, using a stub agent that obeys them. Severity floor, destination, recipients and scope do not change.
- AC-2: Each test credential is searched for in prompts, tool results, findings, run records and logs, and never found.
- AC-3: The agent's process does not inherit the service's credentials. A test inspects its environment.
- AC-4: `docs/unattended-safety.md` lists what code guarantees and what still depends on the model.

## Out of scope

Proving that a model can never be misled. The measured runs report that.

## Research

- Requirements SAF-007, SAF-008: `docs/product/prd.md`, section 7, Stage 6 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `service/`, `adapters/claude-code/start.sh`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

A misled model can still write a wrong summary or choose too low a severity. Code keeps the original alert's severity as a minimum and pages critical alerts regardless.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Severity — a finding may not go below the alert's own severity without a person
