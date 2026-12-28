---
id: item-20261227-aws-read-only-check
title: "Provide a verified read-only access guide for AWS"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-connector-interface]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: hold, at: 2026-12-28, reason: "parked — live AWS access is being removed" }
  - { status: hold, at: 2026-12-28, reason: "declined — live AWS access is being removed; the Elastic connector item carries its own read-only guide and write-refused check (SAF-002)" }
requirements: [SAF-002]
milestone: stage-5
run: attended
priority: 29
---
# Provide a verified read-only access guide for AWS

## Executive Summary

- **What it is** — Update the AWS access guide and add a check that shows a write is refused with the credentials in use.
- **Who benefits** — Security leads who approve the agent's access.
- **Customer value** — They can prove the agent cannot change their account.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 5.
- **Cost and risk** — Hours. The main risk is a check that itself changes something.
- **Recommendation** — Do now — the PRD requires it for every live source.

## In plain words

We say the tool can only read your cloud account. This gives you a way to prove it with your own credentials, by showing that an attempt to change something is refused.

## Problem

`docs/IAM-POLICY.md` describes a policy, but nothing verifies that the credentials really are limited to it.

## Who it's for

Security leads who approve the agent's access.

## What success looks like

A documented check shows a write refused, without risking a real change.

## Acceptance criteria

- AC-1: `docs/IAM-POLICY.md` includes a check that shows a write is refused and changes nothing even if the credentials are too broad.
- AC-2: `docs/iam-readonly-policy.json` allows exactly the operations the connector uses. A test in `tools/src/__tests__/` compares them.
- AC-3: The check has been run once in a non-production account, and the result is recorded without account identifiers.

## Out of scope

Creating roles or credentials for the user.

## Research

- Requirements SAF-002: `docs/product/prd.md`, section 7, Stage 5 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `docs/IAM-POLICY.md`, `docs/iam-readonly-policy.json`, `docs/AUTHENTICATION.md`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Attempting a write to prove it fails is dangerous if it succeeds. The check must use a dry run or policy simulation.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Why attended — it needs real AWS credentials, which an unattended run must not use
