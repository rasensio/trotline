---
id: item-20270102-two-names-in-the-prompt
title: "Tell the agent that one person can have two names"
created_at: 2027-01-02
source: agent
promoted_to: null
depends_on: [item-20270101-practice-answers-in-the-prompt]
history:
  - { status: inbox, at: 2027-01-02 }
  - { status: backlog, at: 2027-01-02 }
requirements: [EVL-006]
milestone: stage-4
run: autopilot
priority: 2
---
# Tell the agent that one person can have two names

## Executive Summary

- **What it is** — Correct the agent's instructions, which say that one search by name finds everything a person did.
- **Who benefits** — Incident analysts with logs from more than one product.
- **Customer value** — The agent looks for the same person under another name, and does not stop after the first search.
- **Revenue** — None.
- **Cost and risk** — Hours. The instructions change, so results from before and after cannot be compared.
- **Recommendation** — Do before the next evaluation runs (`20270102-second-evaluation-runs`), or wait until they are finished — not between them.

## In plain words

Okta and Amazon can name the same person differently. The AI is told that one search by name covers everything. With two names that is wrong, and it can miss half of an attack. This corrects the instruction and tells it how to look for the second name.

## Problem

`workflow/system-prompt.md`, at `evidence_search`, says: "One search by `actor` covers sign-ins, API calls and data access at once." The generated `adapters/claude-code/prompt.md` is built from it. That is true only when every log uses the same name.

In `evidence/wexcombe-incident`, a search for `imogen.tarrant` finds her events in Okta and none in AWS, where she is `wx20417`. A test shows this. `README.md` and `docs/ocsf-aws-mapping.md` made the same claim and were corrected. The prompt was out of scope there, so the fault is only recorded, in `evaluation/README.md`, "A gap of the product".

## Who it's for

Incident analysts who investigate an attack across two products.

## What success looks like

The agent's instructions are true for logs that name a person differently, and say how to find and confirm the second name.

## Acceptance criteria

- AC-1: The prompt says that one search by `actor` is enough only when the sources use the same name, and that a person can have another name in another source.
- AC-2: It says how to look for the other name, by address and time, and to confirm it with a second fact. It says that similar names are no proof.
- AC-3: It names no person, address or other indicator of a practice incident.
- AC-4: A test in `tools/src/__tests__/` fails when the prompt or its generated copy claims without a condition that one search by actor covers every source.
- AC-5: "A gap of the product" in `evaluation/README.md` says what is still missing: no tool joins the names.

## Out of scope

A tool that matches identities between products. Running an agent.

## Research

- `docs/ocsf-okta-mapping.md`, "Find the same person in AWS", has the steps.
- `.aidlc/guidance/changing-or-removing-a-feature.md` applies. `tools/src/__tests__/neutral-prompts.test.ts` checks the prompts.
- `20270101-practice-answers-in-the-prompt` also changes the agent's instructions, but not this sentence. A person can add this to it instead.

## Challenge

The agent may find the second name without being told, because both names share an address. Nobody has tried. A run on `wexcombe-incident` before the change would show whether it is needed.

No answer given: this was written unattended.

## Received from

Instance `20261227-cross-source-incident`, 2027-01-02: `retrospective.md`, "Review findings", F7 and F12.
