---
id: item-20270101-new-source-fails-tests
title: "Let a new source be added without failing tests about older changes"
created_at: 2027-01-01
source: agent
promoted_to: 20270101-new-source-fails-tests
depends_on: [item-20261227-okta-source]
history:
  - { status: inbox, at: 2027-01-01 }
  - { status: backlog, at: 2027-01-01 }
  - { status: in-progress, at: 2027-01-01 }
  - { status: done, at: 2027-01-01 }
requirements: [SRC-002]
milestone: stage-4
run: autopilot
priority: 1
---
# Let a new source be added without failing tests about older changes

## Executive Summary

- **What it is** — Change the tests that fail only because one more log source exists, so that they still check what they were written for.
- **Who benefits** — Maintainers, and whoever adds the next source.
- **Customer value** — A new source needs its own files and registration, as the project promises.
- **Revenue** — None. This is upkeep for Stage 4.
- **Cost and risk** — Hours. The main risk is loosening a test so far that it misses a real change.
- **Recommendation** — Do now — the Okta source is next, and it may change only its own files.

## In plain words

The project promises that a new kind of log can be added without touching the rest. Today, adding one makes 30 tests fail. Some of them should, because a guide or a stored answer needs the new name. Others fail only because they expect exactly today's list. This separates the two.

## Problem

On 2027-01-01, a second source `okta` was registered in a copy of `main` at `f2d1347`, in `tools/src/types.ts` and `tools/src/backends/sources.ts` only. It reused the format of `ocsf`, and nothing else was added. 30 tests in 10 files failed. All tests in these files pass without it. `npx tsc --noEmit` also failed, in `filter-values.test.ts` and `list-sources.test.ts`.

| Test file | Failures |
|---|---|
| `evaluation/__tests__/before-bundle-manifest.test.ts` | 3 |
| `evaluation/__tests__/reference-results.test.ts` | 7 |
| `tools/src/__tests__/list-sources.test.ts` | 7 |
| `tools/src/__tests__/guidance-for-sources.test.ts` | 5 |
| `tools/src/__tests__/bundle-manifest-docs.test.ts` | 2 |
| `tools/src/__tests__/hide-answers.test.ts` | 2 |
| `bundle-manifest`, `manifest-loading`, `scope-docs`, `start-server` (all `.test.ts` in `tools/src/__tests__/`) | 1 each |

- `before-bundle-manifest.test.ts` compares today's answers with digests from before the manifest. It leaves out only the entry named `ocsf`, so the entry of any later source counts as a change. No command makes the digests again.
- Three tests use `okta` as their example of an unknown source, so they fail for that name only.
- Others rightly ask for work: the guides must name the source, and the stored `list_sources` results must be updated.

`20261227-okta-source` says in AC-4 that its pull request changes only the source's own files, its test data and its registration, and lists any other change as a design fault.

## Who it's for

Maintainers, and whoever adds the next source.

## What success looks like

Registering a source fails only the tests that name something its author has to write or update.

## Acceptance criteria

- AC-1: With a made-up source registered as above, `before-bundle-manifest.test.ts` passes. It still fails when an answer about a source from before the manifest changes.
- AC-2: The examples of an unknown source use a name that no source will have.
- AC-3: Each test that still fails with the made-up source is listed in a document for people who add a source, with what to do.

## Out of scope

Adding Okta. Changing how sources are registered.

## Research

- `tools/src/backends/sources.ts` says at the top how a source is added, and that no tool has to change.
- `evaluation/__tests__/before-bundle-manifest.test.ts`, `withoutNewSource`: the place that names `ocsf`.
- `20261227-add-a-source-guide` is in the backlog and could hold the list of AC-3.

## Challenge

`20261227-okta-source` could correct these tests itself and list them as design faults, which is what its AC-4 provides for. That saves an item, but it mixes changes to shared tests into the pull request that is meant to show that none are needed.

No answer given: this was written unattended.

## Received from

Instance `20261227-bundle-manifest`, 2027-01-01: `retrospective.md`, "What surprised us?".
