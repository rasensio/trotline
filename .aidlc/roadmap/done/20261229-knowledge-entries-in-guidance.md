---
id: item-20261229-knowledge-entries-in-guidance
title: "Name the knowledge entries in the guidance on changing a feature"
created_at: 2026-12-29
source: agent
promoted_to: 20261229-knowledge-entries-in-guidance
depends_on: []
history:
  - { status: inbox, at: 2026-12-29 }
  - { status: backlog, at: 2026-12-29 }
  - { status: in-progress, at: 2026-12-29 }
  - { status: done, at: 2026-12-29 }
requirements: []
milestone: none
run: autopilot
priority: 41
---
# Name the knowledge entries in the guidance on changing a feature

## Executive Summary

- **What it is** — Add the project's knowledge entries to the list of texts to check when a feature changes or a statement about it is corrected.
- **Who benefits** — Maintainers, and the agents that read these entries before they build something.
- **Customer value** — None directly. The entries are for people and agents who work on the project.
- **Revenue** — None. This is upkeep.
- **Cost and risk** — Under an hour. The main risk is that the page is not read at the right moment.
- **Recommendation** — Do later — it has happened twice, and the review found it both times.

## In plain words

The project keeps short descriptions of its parts, which agents read before they change something. Twice, a fact was corrected in the guides but stayed wrong in one of these descriptions. Our page on changing a feature lists the texts to check, but not these. This adds them.

## Problem

Step 1 of `.aidlc/guidance/removing-a-feature.md` lists guides, prompts, messages, settings, tests and more. It does not name `.aidlc/knowledge/`. Two entries there were left wrong:

- `20261227-evidence-honesty` added a tool, and an entry still gave the old number of tools.
- `20261229-no-short-test-limits` corrected in `AGENTS.md` what a new check can find. The entry about the check kept the wider claim until the second review pass.

In the second case no feature had changed: a review finding had corrected a statement. The page does not mention that case either.

## Who it's for

Maintainers, and the agents that build roadmap items.

## What success looks like

Someone who changes a feature, or corrects a statement about one, is told to check the knowledge entries too.

## Acceptance criteria

- AC-1: The list in step 1 of the page names the entries in `.aidlc/knowledge/`.
- AC-2: The page says to look for other copies of a statement when it is corrected, also after a review finding.
- AC-3: `tools/src/__tests__/guidance.test.ts` checks both instructions in the step where they belong, and passes with its limits on length unchanged.

## Out of scope

Correcting any knowledge entry. A test that an entry is true.

## Research

- The page has 49 lines and 403 words. The test allows 50 lines and 450 words, so some text has to be joined or shortened.
- `tools/src/__tests__/evidence-honesty-docs.test.ts` checks the number of tools in several documents, but not in the knowledge entries.
- `20261229-changed-feature-guidance` (done) extended the page to features that change. No open item covers it.

## Challenge

The page was extended on the same day and this still happened, so another line may not help. The reviewer found both cases without it, and a wrong entry does not affect users.

No answer given: this was written unattended.

## Received from

Instance `20261229-no-short-test-limits`, 2026-12-29: `code-review.md.review.md` F2 and F8, and `retrospective.md`, "Review findings".
