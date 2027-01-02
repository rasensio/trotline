---
id: item-20261227-unattended-runner
title: "Run investigations with no one present"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-finding-format, item-20261227-alert-rules]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [RUN-001, RUN-002, RUN-003]
milestone: stage-6
run: autopilot
priority: 16
---
# Run investigations with no one present

## Executive Summary

- **What it is** — Run phases 1 to 5 automatically for a case in Claude Code, with only the investigation tools, and leave interactive use unchanged.
- **Who benefits** — On-call responders.
- **Customer value** — An investigation is already done when they look at the alert.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 6.
- **Cost and risk** — A week. The main risk is unattended behaviour leaking into interactive use.
- **Recommendation** — Do now — it is the heart of Stage 6.

## In plain words

This lets the AI investigate an alert by itself, day or night, and write up what it found. It can only read evidence, and the normal mode with a person stays exactly the same.

## Problem

The workflow stops for an analyst at several points, so nothing happens until someone is at the keyboard.

## Who it's for

On-call responders.

## What success looks like

A test alert becomes a finding with no keyboard input.

## Acceptance criteria

- AC-1: A runner in `service/` starts Claude Code for a case without input and stores the finding. The automated test uses a stub in place of the model.
- AC-2: Instead of waiting at a stop point, the unattended mode records what it would have asked and continues, or ends as "needs a person". Its instructions are separate from `workflow/system-prompt.md`.
- AC-3: A test shows that the interactive prompts and stop points are unchanged, and that unattended mode starts only when asked for explicitly.
- AC-4: A test confirms that the agent has the investigation tools and no shell, file, web or messaging tool.
- AC-5: One real run with a model is logged as a check by hand.
- AC-6: In unattended mode, the tool server itself withholds every record that is out of scope, or of unknown scope from a source that the server configuration does not accept. This holds for every tool, including `get_original` and the groups and counts of `evidence_aggregate`. Each answer says how many records were withheld, by source and status, and quotes nothing from them. The finding repeats these counts as a visibility gap.
- AC-7: Unattended mode does not start without scopes declared in the configuration. The agent cannot turn the withholding off or widen the scopes: no tool parameter, prompt or alert text does it. Tests use a stub agent that asks for such records in every tool.
- AC-8: Without unattended mode, the server returns out-of-scope and unknown evidence with its status, as today. A test proves it.

## Out of scope

Other agent hosts. Phase 6 documents. Limits and queueing, which come next.

## Research

- Requirements RUN-001, RUN-002, RUN-003: `docs/product/prd.md`, section 7, Stage 6 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `tools/src/scope.ts` for AC-6 to AC-8, and `adapters/claude-code/start.sh`, `adapters/claude-code/mcp.json`, `workflow/system-prompt.md`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

The stop points exist because the agent can be wrong, and this removes them. Every unattended finding is therefore labelled and checked, and none is sent before shadow mode is passed.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Agent host (D-9) — Claude Code, because its adapter already runs with only the investigation tools and it is in the Docker image
- Evidence outside the approved scopes — withheld by the server in unattended runs, not only flagged. Rodrigo decided this on 2026-12-29. In a session for `20261227-neutral-tools`, an agent that was told not to stop reported on records of unknown scope, although its instructions forbid it (`test-results.md`, session 1), and no person is there to notice. S3 access logs never name an account, so an administrator who wants them used has to accept that source in the configuration.
