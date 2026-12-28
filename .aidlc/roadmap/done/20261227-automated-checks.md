---
id: item-20261227-automated-checks
title: "Run build and tests on every pull request"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-automated-checks
depends_on: []
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-28 }
  - { status: done, at: 2026-12-28 }
requirements: [FND-003]
milestone: stage-0
run: autopilot
priority: 1
---
# Run build and tests on every pull request

## Executive Summary

- **What it is** — Add a GitHub Actions workflow that builds the project and runs the tests on every pull request.
- **Who benefits** — Maintainers reviewing pull requests, including those autopilot opens.
- **Customer value** — A broken change is visible before it is merged.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 0.
- **Cost and risk** — Hours. The main risk is a check that passes without running anything.
- **Recommendation** — Do now — autopilot waits for CI, and there is none.

## In plain words

Nothing checks a change automatically today. This runs the build and all tests on every pull request, so a broken change shows a red mark before anyone merges it.

## Problem

The repository has no CI. Autopilot opens pull requests and waits for checks, so without them its waiting proves nothing.

## Who it's for

Maintainers reviewing pull requests, including those autopilot opens.

## What success looks like

Every pull request shows a check that fails when the build or any test fails.

## Acceptance criteria

- AC-1: A workflow under `.github/` runs `npm ci`, `npm run build` and `npm test` on every pull request and on pushes to main, using the Node version required by `package.json`.
- AC-2: The workflow has read-only permissions, uses no secrets, and pins third-party actions to a commit.
- AC-3: The pull request description records evidence that a deliberately failing test failed the check.

## Out of scope

Publishing packages or images. Branch protection, which is a repository setting for the owner to change.

## Research

- Requirements FND-003: `docs/product/prd.md`, section 7, Stage 0 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `package.json`, `vitest.config.ts`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Without branch protection a red check does not stop a merge. The check is still useful because autopilot and reviewers read it.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- CI provider — GitHub Actions, because the repository is on GitHub
- Test matrix — one Node version on Linux; widen it when someone needs it
