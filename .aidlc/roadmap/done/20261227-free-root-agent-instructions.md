---
id: item-20261227-free-root-agent-instructions
title: "Free the root agent instructions"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-free-root-agent-instructions
depends_on: [item-20261227-automated-checks]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-28 }
  - { status: done, at: 2026-12-28 }
requirements: [FND-001, FND-002, FND-005]
milestone: stage-0
run: autopilot
priority: 2
---
# Free the root agent instructions

## Executive Summary

- **What it is** — Move the investigator instructions out of the root `AGENTS.md`, and make sure no script overwrites a file AIDLC manages.
- **Who benefits** — Anyone developing this project with a coding agent.
- **Customer value** — A coding agent opened in the repository gets development instructions instead of being told to act as a read-only investigator.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 0.
- **Cost and risk** — Hours. The main risk is breaking the Codex investigation flow, which finds its instructions by file location.
- **Recommendation** — Do now — unattended agents work in this repository, and today's file tells them not to write files.

## In plain words

The file that coding agents read first tells them to investigate incidents and never write files. That is wrong for anyone building the project. This moves those instructions to the Codex adapter and adds a check that generated prompts match their source.

## Problem

`adapters/codex/compose-agents.sh` writes the whole root `AGENTS.md` from `workflow/system-prompt.md`. Any agent that reads it is told to behave as an investigator, and AIDLC's Codex setup would lose its managed block each time the script runs. Nothing detects a generated prompt that is out of date.

## Who it's for

Anyone developing this project with a coding agent.

## What success looks like

Opening a coding agent at the root gives development instructions, the Codex investigation still works from its documented new location, and a stale generated prompt fails the tests.

## Acceptance criteria

- AC-1: The root `AGENTS.md` holds development instructions only: how to build, test and contribute. It contains no investigator role.
- AC-2: `adapters/codex/compose-agents.sh` writes its output under `adapters/codex/`, and `adapters/codex/README.md` documents how to start an investigation from there.
- AC-3: Running all three compose scripts leaves `AGENTS.md`, `CLAUDE.md` and everything under `.aidlc/` and `.claude/` unchanged. A test proves it.
- AC-4: A test in `tools/src/__tests__/` fails when a generated prompt differs from what its compose script would produce, for the Codex, Claude Code and Kiro Crew prompts.
- AC-5: References to the old location in `README.md`, `adapters/claude-code/start.sh` and `CONTRIBUTING.md` are correct.

## Out of scope

Rewriting the investigation method. Running the checks on pull requests, which is the automated checks item.

## Research

- Requirements FND-001, FND-002, FND-005: `docs/product/prd.md`, section 7, Stage 0 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `adapters/codex/compose-agents.sh`, `adapters/claude-code/compose-prompt.sh`, `adapters/kiro-crew/compose-prompt.sh`, `AGENTS.md`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Codex reads `AGENTS.md` from the repository root down to the working folder, so an investigation started in a subfolder may load the development instructions too. The design must show that the investigator instructions win, or start Codex from a folder where the root file is not read.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Order — after the automated checks, because autopilot waits for a check on every pull request and there is none before that item
- Where the Codex instructions go — under `adapters/codex/`; the exact file is a design choice
