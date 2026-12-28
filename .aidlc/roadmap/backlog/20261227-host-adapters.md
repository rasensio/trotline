---
id: item-20261227-host-adapters
title: "Update every agent host adapter"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-neutral-workflow]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [WRK-005, SAF-006]
milestone: stage-2
run: autopilot
priority: 14
---
# Update every agent host adapter

## Executive Summary

- **What it is** — Update the Claude Code, Codex and Kiro Crew adapters and the Kiro Crew bot, and tell users where tool results are sent.
- **Who benefits** — Analysts who run the agent in any of the three hosts.
- **Customer value** — Every host works with the new tools, and users know their log data reaches a model provider.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 2.
- **Cost and risk** — Hours to a day. The main risk is a host nobody can test here.
- **Recommendation** — Do now — adapters that name old tools do not work.

## In plain words

Three different apps can run this agent, and each has its own setup files with the old tool names. This updates them all and adds a clear notice that log data goes to the AI provider.

## Problem

Adapters repeat AWS wording and list the old tool names. No guide tells users that tool results leave their machine.

## Who it's for

Analysts who run the agent in any of the three hosts.

## What success looks like

Each adapter's configuration matches the tools the server really offers.

## Acceptance criteria

- AC-1: Each adapter under `adapters/` lists exactly the tools the server registers. A test in `tools/src/__tests__/` compares them.
- AC-2: `adapters/kiro-crew/bot/incident-response-agent.kirobot` is rebuilt with `adapters/kiro-crew/bot/build-bot.py`.
- AC-3: The Claude Code adapter starts and lists the new tools. For any host that is not installed where this is built, the pull request says it was checked by configuration only.
- AC-4: `README.md` and each adapter guide say that tool results are sent to the agent host's model provider.

## Out of scope

Supporting a new host.

## Research

- Requirements WRK-005, SAF-006: `docs/product/prd.md`, section 7, Stage 2 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `adapters/`, `README.md`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Kiro Crew and Codex may not be installed where autopilot runs, so "starts" cannot be fully proven for them. The item reports that instead of claiming it.

No answer given: Rodrigo asked for the questions to be answered from the PRD.
