---
id: item-20261229-no-short-test-limits
title: "Fail when a test has a shorter time limit than the common one"
created_at: 2026-12-29
source: agent
promoted_to: 20261229-no-short-test-limits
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
# Fail when a test has a shorter time limit than the common one

## Executive Summary

- **What it is** — Add a test that finds time limits shorter than the common 2 minutes, and remove the two that are left.
- **Who benefits** — Maintainers, and the agents that build roadmap items.
- **Customer value** — None directly. A failed test more surely means a fault.
- **Revenue** — None. This is upkeep.
- **Cost and risk** — Hours. The main risk is a check that also reports limits a test needs.
- **Recommendation** — Do now — the same mistake was made in two items on the same day, and the written rule did not prevent it.

## In plain words

Every test may take two minutes, so that a busy computer does not make correct code fail. New tests still sometimes get a shorter limit of their own. This adds a check that reports such a limit at once, instead of leaving it to a reviewer.

## Problem

`vitest.config.ts` sets one limit of 2 minutes for all tests. `20261229-tests-on-a-busy-machine` introduced it and gave two of its own tests 15 seconds. `20261227-host-adapters`, built at the same time, gave five tests 30 seconds. A reviewer found both. All tests passed, because such a limit only fails under load.

## Who it's for

Maintainers, and the agents that build roadmap items.

## What success looks like

`npm test` fails and names the file and line when a test or its setup has a shorter limit than the common one.

## Acceptance criteria

- AC-1: A test fails for a planted test and a planted setup function with a limit below `testTimeout` or `hookTimeout` in `vitest.config.ts`, given as a number or as a constant in the same file. It names the file and line.
- AC-2: The two limits that are left are gone: `start-server.test.ts:516` (30 seconds) and `workflow-safeguards.test.ts:126` (60 seconds).
- AC-3: Limits of a program that a test starts, such as `RUN_LIMIT_MS`, and limits inside `vi.waitFor` are not reported.

## Out of scope

Changing the common limit, the limit of the whole run, or what a test checks.

## Research

- Both places were found on `main` at `060180b` by searching for a number or an `_MS` constant after the closing brace of a test.
- `LISTING_LIMIT_MS` in `start-server.test.ts` is 2 minutes, the same as the common limit, so it can be removed too.
- `run-tests.test.ts` writes test files with short limits on purpose, to test the script that stops a run.
- No open roadmap item covers this. `20261229-home-server-test-runners` leaves time limits out.

## Challenge

Only two short limits are left, and removing them takes minutes. A check that reads source text can miss a limit written in another way. It is still worth having, because the rule in `AGENTS.md` depends on each author having read its latest version.

No answer given: this was written unattended.

## Received from

Instance `20261227-host-adapters`, 2026-12-29: `code-review.md.review.md` F8 and `retrospective.md`, "Review findings".
