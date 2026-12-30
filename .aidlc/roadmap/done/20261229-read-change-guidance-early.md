---
id: item-20261229-read-change-guidance-early
title: "Have the guidance on changing a feature read at the start of each phase"
created_at: 2026-12-29
source: agent
promoted_to: 20261229-read-change-guidance-early
depends_on: []
history:
  - { status: inbox, at: 2026-12-29 }
  - { status: backlog, at: 2026-12-30 }
  - { status: in-progress, at: 2026-12-30 }
  - { status: done, at: 2026-12-30 }
requirements: []
milestone: none
run: autopilot
priority: 1
---
# Have the guidance on changing a feature read at the start of each phase

## Executive Summary

- **What it is** — Make the page on changing a feature part of what agents always read, instead of a page they open only when they think of it.
- **Who benefits** — Maintainers, and the people who read the guides.
- **Customer value** — Fewer guides that describe how a feature worked before.
- **Revenue** — None. This is upkeep.
- **Cost and risk** — Under an hour. Each phase then reads about 2.7 KB more, also when no feature changes.
- **Recommendation** — Do later — the review has found these texts so far, but late.

## In plain words

We have a page that says how to change a feature without leaving outdated text behind. It asks for a full list of files at the start of the work. The records suggest that only the reviewer uses it, at the end. This makes agents read it at the start.

## Problem

`.aidlc/guidance/removing-a-feature.md` says to list every file that describes a feature while writing the requirements. In `.aidlc/guidance/index.yaml` it is marked `on_demand: true`, so a phase reads it only when it has a reason to.

`20261227-attack-catalog` replaced the technique catalog. Its requirements named four documents and did not mention the page. Three more texts were out of date or incomplete: `docs/product/architecture.html`, `tools/src/index.ts` and `evaluation/README.md`. The review phase found them.

Apart from the three items that wrote the page, no `requirements.md` or `design.md` in the repository names it. The review findings of several items do.

## Who it's for

Maintainers, and the agents that build roadmap items.

## What success looks like

An agent that writes requirements for a changed feature has read the page before it lists the files.

## Acceptance criteria

- AC-1: The entry for the page in `.aidlc/guidance/index.yaml` no longer has `on_demand: true`, so the always-read rule covers it.
- AC-2: `tools/src/__tests__/guidance.test.ts` expects the entry without `on_demand`, and fails when it is put back.
- AC-3: The knowledge entries under `.aidlc/knowledge/` that call the page on-demand say what is true after the change.

## Out of scope

Changing what the page says. A test that finds outdated text.

## Research

- `.aidlc/resources/rules/always-read.md`: a phase reads every layer in the index on entry, except those with `on_demand: true`.
- `tools/src/__tests__/guidance.test.ts:85` expects `on_demand: true` today.
- `.aidlc/knowledge/modules/feature-removal-guidance.yaml` calls the page an "on-demand guidance layer".
- `20261228-feature-removal-guidance`, `20261229-changed-feature-guidance` and `20261229-knowledge-entries-in-guidance` (all done) wrote and extended the page. No open item covers when it is read.
- Another way is a line in `AGENTS.md` that points to the page. It costs less to read, but an agent still has to decide to open the page.

## Challenge

The page was made on-demand to keep the always-read set small, and many items change no feature. `20261229-knowledge-entries-in-guidance` had the page in hand and still missed a copy, so reading it does not make sure that it is followed.

No answer given: this was written unattended.

## Received from

Instance `20261227-attack-catalog`, 2026-12-29: `code-review.md.review.md` F8, `unattended-stops.md` entry 13, and `retrospective.md`, "Review findings".
