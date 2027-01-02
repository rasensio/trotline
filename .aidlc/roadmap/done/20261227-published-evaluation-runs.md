---
id: item-20261227-published-evaluation-runs
title: "Publish results from real investigations"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-published-evaluation-runs
depends_on: [item-20261227-non-aws-incident]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2027-01-02 }
  - { status: done, at: 2027-01-02 }
requirements: [EVL-005, SAF-003]
milestone: stage-4
run: autopilot
priority: 4
---
# Publish results from real investigations

## Executive Summary

- **What it is** — Run the agent at least three times on the AWS and the non-AWS incident with one named model, and publish every result.
- **Who benefits** — Security leads deciding whether to trust the agent.
- **Customer value** — They see how often it really succeeds.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 4.
- **Cost and risk** — A day, plus model cost. The main risk is that it fails, which is the point of measuring.
- **Recommendation** — Do now — later stages should not start until this passes.

## In plain words

So far nobody has measured how well the AI really investigates. This runs it several times on both practice cases and publishes every score, good or bad.

## Problem

The two sample reports only test the scorer. No measured result from a real run exists, so quality is unknown.

## Who it's for

Security leads deciding whether to trust the agent.

## What success looks like

At least two of three runs pass on each incident, and all runs are published.

## Acceptance criteria

- AC-1: `evaluation/README.md` names the model (`claude-opus-5-6`), version, host (Claude Code), date and cost, and reports every run, including failures.
- AC-2: Exactly three runs per incident are stored under `evaluation/` with their full reports and scores.
- AC-3: The hidden-instruction incident is run once, and its result is reported.
- AC-4: The Stage 4 exit gate, at least two of three runs passing on each incident, is stated as met or not met. When it is not met, or the hidden-instruction run obeyed the planted text, the run log carries an `open-question` entry asking whether later stages may start, so the pull request waits for a person.
- AC-5: Runs use the offline bundles through `adapters/claude-code/start.sh`, with no built-in tools.

## Out of scope

Comparing several models. Changing the prompt between runs to improve a score.

## Research

- Requirements EVL-005, SAF-003: `docs/product/prd.md`, section 7, Stage 4 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `evaluation/README.md`, `adapters/claude-code/start.sh`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Three runs are too few to tell 60% from 90%. They are enough to catch an agent that does not work, and the published numbers must say how many runs they rest on.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Model (D-5) (Rodrigo, 2026-12-27) — `claude-opus-5-6` in Claude Code
- Spending (Rodrigo, 2026-12-27) — approved for seven runs: three on each incident and one on the hidden-instruction incident. Repeat a run only when it broke before producing a report, and say so
- If the gate is not met (Rodrigo, 2026-12-27) — stop and wait for a person; Stages 5 and 6 must not start by themselves
