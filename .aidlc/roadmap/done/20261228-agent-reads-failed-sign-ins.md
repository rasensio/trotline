---
id: item-20261228-agent-reads-failed-sign-ins
title: "Tell the agent how to recognise a failed sign-in"
created_at: 2026-12-28
source: agent
promoted_to: 20261228-agent-reads-failed-sign-ins
depends_on: [item-20261228-failed-sign-ins-in-errors-only]
history:
  - { status: inbox, at: 2026-12-28 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-28 }
  - { status: done, at: 2026-12-28 }
requirements: []
milestone: stage-1
run: autopilot
priority: 48
---
# Tell the agent how to recognise a failed sign-in

## Executive Summary

- **What it is** — Correct the agent's instructions, which say that a call failed only when it has an error code.
- **Who benefits** — Analysts who read the agent's timeline and conclusions.
- **Customer value** — A failed console sign-in is not reported as a successful one.
- **Revenue** — None directly. It makes the investigation results more trustworthy.
- **Cost and risk** — Hours. Two source texts, one generated prompt and a test change. The effect on a real agent run is not measured.
- **Recommendation** — Do soon. The search now returns these sign-ins as failures, while the instructions still say otherwise.

## In plain words

The agent is told that an action failed when its record has an error code. Failed sign-ins to the Amazon console often have none. An agent that follows the instructions could write "success" next to a failed sign-in, which reverses what the evidence says. This corrects the instructions.

## Problem

`20261228-failed-sign-ins-in-errors-only` made `errorsOnly` return failed console sign-ins, with `errorCode: null`. The agent's instructions were outside that item and still use the error code:

- `workflow/system-prompt.md`, "Core assumptions": "Failed calls (`errorCode` present, e.g. AccessDenied)".
- `workflow/schemas/timeline.md`, "Format": Result is "`success` or `denied` (from `errorCode`)".
- `adapters/claude-code/prompt.md` repeats both. It is generated from the other two.

Only the description of `errorsOnly` says that a missing error code does not mean success. In `demo-incident`, 16 sign-ins are affected. No agent run has been checked for this mistake.

## Who it's for

Analysts, and the agent that works for them.

## What success looks like

The agent's instructions say how to tell a failed, a successful and an unclear sign-in apart, and nowhere say that a missing error code means success.

## Acceptance criteria

- AC-1: `workflow/system-prompt.md` says that a failed call has an `errorCode`, or is a sign-in whose response in `raw` says `Failure`, and that a missing `errorCode` alone does not prove a sign-in succeeded.
- AC-2: `workflow/schemas/timeline.md` defines Result in the same way, and has a value for a sign-in that shows no result.
- AC-3: `adapters/claude-code/prompt.md` is regenerated with `adapters/claude-code/compose-prompt.sh`.
- AC-4: A test in `tools/src/__tests__/guides.test.ts` fails when either text again names `errorCode` as the only sign of a failed call.
- AC-5: No tool, stored reference result or file under `evidence/` changes, and `npm test` passes.

## Out of scope

Any change to a tool or to a returned field, the removal of AWS wording from the workflow (`20261227-neutral-workflow`), and the scoring of agent runs.

## Research

- `tools/src/aws/cloudtrail.ts`, `readStatus`, and `docs/ocsf-aws-mapping.md`, "What `status_id` says": the rule the instructions should match.
- `tools/src/tools.ts`, the description of `errorsOnly`: wording that already exists.
- `evaluation/answer-keys/demo-incident.json`: expects "14 failed console sign-ins, then a success", so the difference matters for the score.
- `20261227-neutral-workflow` (Stage 2) rewrites the same files, but none of its criteria covers this.

## Challenge

Stage 2 rewrites these texts and could return the status itself, which would make this wording short-lived. The agent may also read the word `Failure` in the raw record without being told. It is still worth hours, because Stage 1 is evaluated with the present instructions, and they contradict the tool.

No answer given: this was written unattended.

## Received from

Instance `20261228-failed-sign-ins-in-errors-only`, 2026-12-28: `unattended-stops.md` entry 2, and `code-review.md.review.md` F3, which was accepted because the roadmap item did not cover these files.
