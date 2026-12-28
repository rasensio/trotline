---
id: item-20261228-feature-removal-guidance
title: "Write guidance for removing a feature"
created_at: 2026-12-28
source: agent
promoted_to: 20261228-feature-removal-guidance
depends_on: []
history:
  - { status: inbox, at: 2026-12-28 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-28 }
  - { status: done, at: 2026-12-28 }
requirements: []
milestone: none
run: autopilot
priority: 2
---
# Write guidance for removing a feature

## Executive Summary

- **What it is** — Add a one-page guidance file on how to remove a feature without leaving instructions for it behind.
- **Who benefits** — Maintainers, and the agents that build roadmap items.
- **Customer value** — Users are not told to do something the tool no longer supports.
- **Revenue** — None. This is upkeep.
- **Cost and risk** — Under an hour. The main risk is one more file that nobody reads.
- **Recommendation** — Do later — before the next item that removes or renames something, such as `20261227-neutral-tools`.

## In plain words

When a feature is removed, a word search finds only the leftovers someone thought to search for. This writes down a better way: list every file first, including the sources of generated files, and read the guides in full.

## Problem

The same kind of mistake has now happened twice: a check that looks for known bad text passes on everything nobody listed.

- `20261227-automated-checks` had it in a test of the CI settings. That was fixed by comparing with the whole expected text.
- `20261227-remove-live-aws` had it in the guide test. The agent prompt still told analysts to reconnect to an account, and its source, `workflow/system-prompt.md`, was not on the list of files to correct. A guide cannot be compared with one expected text, so the first fix does not apply.

## Who it's for

Maintainers, and the agents that build roadmap items.

## What success looks like

Requirements for a removal list every affected file, and leftover instructions are found before the review.

## Acceptance criteria

- AC-1: `.aidlc/guidance/removing-a-feature.md` exists, fits on one page and says: list the files that describe the feature, including the sources of generated files; read each one in full; compare with an expected or allowed list where one is possible, and otherwise treat a word search as a safety net only.
- AC-2: `.aidlc/guidance/index.yaml` lists the file as an on-demand layer, as it does `mermaid-diagrams.md`.

## Out of scope

Changing `tools/src/__tests__/guides.test.ts`. The general test for network calls, which `20261227-offline-safety-and-scale` covers.

## Received from

Instance `20261227-remove-live-aws`, 2026-12-28. Its review found the leftover instructions (`code-review.md.review.md` F3), and its retrospective matched them with an earlier lesson.
