---
id: item-20270101-specs-in-change-guidance
title: "Name the specs in the guidance on changing a feature"
created_at: 2027-01-01
source: agent
promoted_to: 20270101-specs-in-change-guidance
depends_on: []
history:
  - { status: inbox, at: 2027-01-01 }
  - { status: backlog, at: 2027-01-01 }
  - { status: in-progress, at: 2027-01-01 }
  - { status: done, at: 2027-01-01 }
requirements: []
milestone: none
run: autopilot
priority: 35
---
# Name the specs in the guidance on changing a feature

## Executive Summary

- **What it is** — Add the spec files to the list of places to check when a feature changes.
- **Who benefits** — Maintainers, and the agents that build and review changes.
- **Customer value** — The description of what the system does stays true after a change.
- **Revenue** — None. This is upkeep.
- **Cost and risk** — Under an hour. The risk is one more line that nobody follows.
- **Recommendation** — Do later — the review found these errors, but it took two extra passes.

## In plain words

When a feature changes, every text about it has to change too. A guidance page lists where to look, but it leaves out the files that state what the system does today. Wrong statements there were found late, in two review passes. This adds them to the list.

## Problem

`.aidlc/guidance/removing-a-feature.md`, step 1, lists guides, prompts, help text, settings and knowledge entries. It does not name `.aidlc/specs/`. In `20261227-bundle-manifest`, the spec delta left three requirements untrue (`code-review.md.review.md` F15). After these were added, the next pass found two more statements that the change made untrue (F25). `20261229-spec-text-for-list-sources` was a whole item for one such sentence.

## Who it's for

Maintainers, and the agents that write requirements and review changes.

## What success looks like

Whoever changes a feature reads the specs about it in full while writing the spec delta.

## Acceptance criteria

- AC-1: Step 1 of `.aidlc/guidance/removing-a-feature.md` names `.aidlc/specs/`, and says that each requirement the change makes untrue belongs in the spec delta.
- AC-2: `tools/src/__tests__/guidance.test.ts` fails when that line is missing from step 1.

## Out of scope

Renaming the page, which is `20261229-name-for-change-guidance`. Checking specs against the code automatically.

## Research

- `20261229-knowledge-entries-in-guidance` (done) added the knowledge entries to the same list in the same way.
- `20261229-name-for-change-guidance` (backlog) changes the same page. It does not mention the specs.

## Challenge

The page already asks for every file that describes the feature, and the same kind of miss keeps coming back. One more line may not change that.

No answer given: this was written unattended.

## Received from

Instance `20261227-bundle-manifest`, 2027-01-01: `code-review.md.review.md` F15 and F25, and `retrospective.md`, "Review findings".
