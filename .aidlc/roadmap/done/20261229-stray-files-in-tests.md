---
id: item-20261229-stray-files-in-tests
title: "Keep three tests from failing on a stray .DS_Store"
created_at: 2026-12-29
source: agent
promoted_to: 20261229-stray-files-in-tests
depends_on: []
history:
  - { status: inbox, at: 2026-12-29 }
  - { status: backlog, at: 2027-01-01 }
  - { status: in-progress, at: 2027-01-01 }
  - { status: done, at: 2027-01-01 }
requirements: []
milestone: none
run: autopilot
priority: 36
---
# Keep three tests from failing on a stray .DS_Store

## Executive Summary

- **What it is** — Make three tests ignore the hidden file that macOS leaves in folders.
- **Who benefits** — Maintainers who work on a Mac.
- **Customer value** — A failing test means that something is wrong.
- **Revenue** — None. This is upkeep.
- **Cost and risk** — Under an hour. The risk is a filter so wide that a test misses a real file.
- **Recommendation** — Do later — nobody has reported it, and deleting the file helps.

## In plain words

The Mac file browser can leave a hidden file in a folder that somebody opens. Three tests list everything in a folder and fail when they find it, although nothing is wrong. This makes them skip it.

## Problem

The review of `20261227-current-tactics` found this fault in its own new test and fixed it there. On 2026-12-29 an empty `.DS_Store` was put into ten folders of a copy of `main`, and the tests that list folders were run. Three fail, and pass in a copy without the files:

| Test | Folder | What it reports |
|---|---|---|
| `tools/src/__tests__/workflow-safeguards.test.ts` | `workflow/schemas/` | one file more than expected |
| `tools/src/__tests__/generated-prompts.test.ts`, "has one adapter, for Claude Code" | `adapters/` | `[".DS_Store"]` where nothing is expected |
| `evaluation/__tests__/reference-results.test.ts`, "writes the same files again and removes leftover ones" | `evaluation/reference-results/` | one result more than expected |

Git ignores `.DS_Store`, so `git status` does not show the cause, and CI never fails.

## Who it's for

Maintainers who work on macOS.

## What success looks like

All tests pass with a `.DS_Store` in any of these folders, and still fail for any other unexpected file.

## Acceptance criteria

- AC-1: Each of the three tests (`tools/src/__tests__/workflow-safeguards.test.ts`, `tools/src/__tests__/generated-prompts.test.ts` and `evaluation/__tests__/reference-results.test.ts`) passes with a `.DS_Store` in its folder.
- AC-2: Each still fails when another unexpected file is there, such as a second adapter or a leftover result.

## Out of scope

Other tests that list folders. Those that were tried pass.

## Research

- `tools/src/__tests__/current-tactics.test.ts`, `keysAmong`: the fix made for F2. It keeps only `.json` files, which would be too narrow for `adapters/`.
- `.gitignore` lists `.DS_Store` and `Thumbs.db`.
- No open item covers this.

## Challenge

A test that lists a folder is meant to notice anything new. Skipping one name is safe, but a general rule for hidden files could hide something that matters.

No answer given: this was written unattended.

## Received from

Instance `20261227-current-tactics`, 2026-12-29: `code-review.md.review.md` F2, and `retrospective.md`, "Review findings".
