---
id: item-20261227-analyst-review
title: "Let an analyst confirm, reject or correct a finding"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-finding-format]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [RES-004]
milestone: stage-6
run: autopilot
priority: 35
---
# Let an analyst confirm, reject or correct a finding

## Executive Summary

- **What it is** — Add a command to list cases and record an analyst's decision on a finding, with the person and the reason.
- **Who benefits** — Incident analysts.
- **Customer value** — They can turn an AI finding into a reviewed one, or say why it was wrong.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 6.
- **Cost and risk** — Days. The main risk is reviews being skipped because they take effort.
- **Recommendation** — Do now — the quality decision depends on these records.

## In plain words

A person must have the last word. This lets an analyst accept, reject or fix what the AI found, and keeps who decided and why.

## Problem

There is no way to record that a person agreed or disagreed with a finding.

## Who it's for

Incident analysts.

## What success looks like

Every decision is stored with the case, and the label follows it.

## Acceptance criteria

- AC-1: A command in `service/` lists cases, shows a finding with its evidence, and records confirm, reject or correct with person and reason.
- AC-2: A correction keeps the original finding, and both can be read.
- AC-3: The "not reviewed" label changes only through this decision. A test shows that the agent cannot record one.
- AC-4: Rejections can be counted by source and alert type. `docs/reviewing-findings.md` explains the command.

## Out of scope

A web page. Buttons in Slack.

## Research

- Requirements RES-004: `docs/product/prd.md`, section 7, Stage 6 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `service/`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

A command line is a poor place to review findings, and some teams will not use it. The PRD excludes a web interface, and Slack buttons can come later if reviews are missing.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Who the reviewer is — a name given in configuration or with the command; the service trusts the machine's users
