---
id: item-20261229-changed-feature-guidance
title: "Extend the removal guidance to features that change"
created_at: 2026-12-29
source: agent
promoted_to: 20261229-changed-feature-guidance
depends_on: []
history:
  - { status: inbox, at: 2026-12-29 }
  - { status: backlog, at: 2026-12-29 }
  - { status: in-progress, at: 2026-12-29 }
  - { status: done, at: 2026-12-29 }
requirements: []
milestone: none
run: autopilot
priority: 43
---
# Extend the removal guidance to features that change

## Executive Summary

- **What it is** — Make the one-page guidance on removing a feature also apply when a feature is replaced or changes what it covers.
- **Who benefits** — Maintainers, and the agents that build roadmap items.
- **Customer value** — Guides and the agent's instructions do not describe how a tool used to work.
- **Revenue** — None. This is upkeep.
- **Cost and risk** — Under an hour. The main risk is that the page is still not read at the right moment.
- **Recommendation** — Do now — the next Stage 2 items change the tools and the prompt again.

## In plain words

We have a short page on how to remove a feature without leaving old instructions behind. It does not mention features that stay but start to work differently. Two recent changes of that kind left outdated text in the manual, the agent's instructions and other documents. This adds that case to the page.

## Problem

`.aidlc/guidance/removing-a-feature.md` says to read it "when a feature is removed or renamed". Two changes were of another kind, and left outdated text that only the review found:

- `20261227-typed-scopes` replaced a check with a wider one. The manual described the old check until the fifth review pass.
- `20261227-neutral-tools` made two tools cover seven classes of event in place of one log. Its requirements allowed only new names in the prompt, so the prompt still called one of them a CloudTrail search. A sentence shared by all tools also became untrue for these two, and its copies were found over two review passes.

## Who it's for

Maintainers, and the agents that build roadmap items.

## What success looks like

Requirements for a change in what a feature does list every text that describes it, and allow the meaning of those texts to be corrected.

## Acceptance criteria

- AC-1: The description and the opening of `.aidlc/guidance/removing-a-feature.md` say to read it when a feature is removed, renamed, replaced, or changes what it covers.
- AC-2: The page says that a criterion for the affected texts covers what they say, not only the names in them.
- AC-3: The page says to check text that several features share when only some of them change.
- AC-4: The file keeps its name and its entry in `.aidlc/guidance/index.yaml`, and still fits on one page. `tools/src/__tests__/guidance.test.ts` checks the new instructions and passes.

## Out of scope

Correcting any guide, prompt or tool description. A general test that a document is true.

## Research

- `tools/src/__tests__/guidance.test.ts` limits the page to 50 lines and 450 words, and checks some phrases and the description word for word. The page has 45 lines and 325 words today.
- `20261228-feature-removal-guidance` (done) wrote the page. No open item covers it.
- `20261227-compact-results`, `20261227-list-sources` and `20261227-neutral-workflow` are the next items that change the tools or the prompt.

## Challenge

The page existed during both changes and did not prevent the mistakes, so more text may not help either. The records of `20261227-neutral-tools` do not mention it before the review. But its description did not name this kind of change, and the reviewer did use it to find the leftover text.

No answer given: this was written unattended.

## Received from

Instance `20261227-neutral-tools`, 2026-12-29: `code-review.md.review.md` F6, F7, F19, F25 and F26. Its retrospective matched them with a lesson from `20261227-typed-scopes`.
