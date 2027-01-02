---
id: item-20270101-design-in-change-guidance
title: "List the affected texts again when the design adds a step"
created_at: 2027-01-01
source: agent
promoted_to: null
depends_on: []
history:
  - { status: inbox, at: 2027-01-01 }
  - { status: hold, at: 2027-01-02, reason: "parked — Rodrigo, 2027-01-02: only the manual is fixed, this is set aside." }
requirements: []
milestone: none
---
# List the affected texts again when the design adds a step

## Executive Summary

- **What it is** — Make the guidance on changing a feature ask for the list of affected files again during the design.
- **Who benefits** — Maintainers, and the agents that build and review changes.
- **Customer value** — The documents stay true after a change.
- **Revenue** — None. This is upkeep.
- **Cost and risk** — Under an hour. The risk is one more sentence that nobody follows.
- **Recommendation** — Do later — the review found these errors, but it took two passes, and no behaviour was wrong.

## In plain words

When a feature changes, every text about it has to change too. A guidance page asks for a list of these texts at the start. The design comes later and can make other texts untrue, which are then not on the list. This asks for the list to be checked again once the design is known.

## Problem

`.aidlc/guidance/changing-or-removing-a-feature.md` says to read it "while you write the requirements, and again when you review the change". Step 1 asks for the list of files in the requirements. It does not mention the design.

In `20270101-okta-events-in-catalog-lookup`, the requirements followed it and listed the files that say how an event is written. The design then added `SERVICES` in `catalog/load.ts`, where a later source may need an entry. That made "a new pack needs only one line" untrue in seven places:

| Found in | Places |
|---|---|
| Implementation (`unattended-stops.md`, entry 8) | 1 |
| First review pass (`code-review.md.review.md` F6) | 4 |
| Second review pass (F11) | 2 |

## Who it's for

Maintainers, and the agents that design and review changes.

## What success looks like

A design that adds or changes a step, a setting or a rule names the files that describe it.

## Acceptance criteria

- AC-1: Step 1 of `.aidlc/guidance/changing-or-removing-a-feature.md` says to add to the list, in the design, the files that describe what the design itself adds or changes. The opening names the design as a time to read the page.
- AC-2: `tools/src/__tests__/guidance.test.ts` fails when either statement is missing, or when the first one is not in step 1.
- AC-3: The page keeps its limits of 50 lines and 450 words, and every instruction that `guidance.test.ts` checks today.

## Out of scope

Changing the AIDLC skills, which are generated. Finding such texts automatically.

## Research

- The page has 50 lines and 448 words on 2027-01-01, so something has to be shortened. The examples are the likely place.
- `20261229-knowledge-entries-in-guidance` and `20270101-specs-in-change-guidance` (both done) added places to the same list. Neither is about when the list is made.
- No open item changes this page.

## Challenge

The page has been extended three times, and texts were still missed after each time. Another sentence may not help either. The difference is that here the instruction was followed and still missed these files, because it came too early. If it happens again after this, more text is not the answer.

No answer given: this was written unattended.

## Received from

Instance `20270101-okta-events-in-catalog-lookup`, 2027-01-01: `retrospective.md`, "Review findings", F6 and F11.
