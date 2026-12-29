---
id: item-20261227-host-adapters
title: "Update the Claude Code adapter"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-host-adapters
depends_on: [item-20261227-neutral-workflow]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-29 }
  - { status: done, at: 2026-12-29 }
requirements: [WRK-005, SAF-006]
milestone: stage-2
run: autopilot
priority: 2
---
# Update the Claude Code adapter

## Executive Summary

- **What it is** — Update the Claude Code adapter to the new tools, and tell users where tool results are sent.
- **Who benefits** — Analysts who run the agent in Claude Code.
- **Customer value** — The adapter works with the new tools, and users know their log data reaches a model provider.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 2.
- **Cost and risk** — Hours. The main risk is an old tool name left in the adapter.
- **Recommendation** — Do now — an adapter that names old tools does not work.

## In plain words

Claude Code runs this agent, and its setup files use the old tool names. This updates them and adds a clear notice that log data goes to the AI provider.

## Problem

The adapter repeats AWS wording and lists the old tool names. No guide tells users that tool results leave their machine.

## Who it's for

Analysts who run the agent in Claude Code.

## What success looks like

The adapter's configuration matches the tools the server really offers.

## Acceptance criteria

- AC-1: The adapter in `adapters/claude-code/` allows exactly the tools the server registers. A test in `tools/src/__tests__/` compares them.
- AC-2: The Claude Code adapter starts and lists the new tools.
- AC-3: `README.md` and `adapters/claude-code/README.md` say that tool results are sent to Claude Code's model provider.

## Out of scope

Supporting a new host.

## Research

- Requirements WRK-005, SAF-006: `docs/product/prd.md`, section 7, Stage 2 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `adapters/`, `README.md`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

With one host left, this could be part of the neutral tools item. It stays separate because the notice to users and the start check are easy to forget there.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Hosts (Rodrigo, 2026-12-28) — Claude Code only; the Codex and Kiro Crew adapters are removed
