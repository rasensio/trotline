---
id: item-20270101-practice-answers-in-the-prompt
title: "Take the answers of a practice case out of the agent's prompt"
created_at: 2027-01-01
source: agent
promoted_to: 20270101-practice-answers-in-the-prompt
depends_on: [item-20261227-published-evaluation-runs]
history:
  - { status: inbox, at: 2027-01-01 }
  - { status: backlog, at: 2027-01-02 }
  - { status: in-progress, at: 2027-01-02 }
requirements: [EVL-005]
milestone: stage-4
run: autopilot
priority: 1
---
# Take the answers of a practice case out of the agent's prompt

## Executive Summary

- **What it is** — Give the examples in the agent's report formats values that are in no practice incident.
- **Who benefits** — Security leads who read the published results.
- **Customer value** — A pass on the AWS incident means that the agent found the answers itself.
- **Revenue** — None. This is needed for fair results in Stage 4.
- **Cost and risk** — Hours. The prompt changes, so results from before and after cannot be compared.
- **Recommendation** — Do before any new evaluation run.

## In plain words

The agent's instructions show what a good report looks like. These examples come from one of the practice cases that we test it with, so it sees some answers before the test. This replaces them with other examples.

## Problem

The examples in `workflow/schemas/` are part of `adapters/claude-code/prompt.md`. They name `ci-deploy-svc`, `backup-monitor-svc`, `198.51.100.42` and `198.51.100.44`, four techniques and a critical gap of `evidence/sample-incident`. One example classifies `198.51.100.42` as the key does. Another rules lateral movement out because role use was denied, which is against the key, and all three published AWS reports do the same. Seven runs were published with this prompt (`evaluation/runs/README.md`, "What the agent can see").

## Who it's for

Security leads who decide whether to trust the agent.

## What success looks like

No example in the prompt has an account, an address or another indicator of a practice incident, and a test fails when one does.

## Acceptance criteria

- AC-1: A test compares the prompt with every answer key in `evaluation/answer-keys/`, and fails for an indicator that is in both.
- AC-2: No example tells the course of a practice incident or names one of its gaps.
- AC-3: `evaluation/runs/README.md` still says what the prompt of the published runs had.
- AC-4: Every row with the status CONFIRMED in the example of `workflow/schemas/technique-coverage.md` names each operation exactly as a source writes it, beside its technique ID, and the sentence that the example uses plain words is gone. A test in `workflow/` or `tools/src/__tests__/` checks each operation against the mapping packs.
- AC-5: The report formats say to write accounts and operations as the source writes them, such as `first.last` and not only "First Last", at least once in each table that names them.
- AC-6: The instructions ask, for each kind of log, which resources it covers and which it does not, and to write each uncovered one as a visibility gap. They say it in general, and name no resource, log or gap of a practice incident.
- AC-7: `evaluation/runs/README.md` is read for the reason why all three AWS reports missed that object access is logged for some buckets only. `design.md` says what was found in the stored reports, or that they do not show it.

## Out of scope

New runs. Changing the evidence, the answer keys or the scorer.

## Research

- The sources are `workflow/schemas/indicator-matrix.md`, `technique-coverage.md` and `timeline.md`. `adapters/claude-code/compose-prompt.sh` builds the prompt from them.
- `evaluation/__tests__/published-runs-docs.test.ts` compares the page with today's prompt ("code-review F4"). It has to compare with the prompt of commit `f6a7ce7` once the prompt changes.
- The example in `technique-coverage.md` shows plain words where the format asks for the names of operations. The published reports have the same fault, so correct both together.

## Decisions

- Repair before later stages (Rodrigo, 2027-01-02) — the agent is repaired and tested again before Stage 5 starts. AC-4 to AC-7 were added for this

## Challenge

Technique IDs are public and few, so an example can share one with a practice incident by chance. Only indicators and the story have to differ.

No answer given: this was written unattended.

## Received from

Instance `20261227-published-evaluation-runs`, 2027-01-01: `code-review.md.review.md`, F4.
