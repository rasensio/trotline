---
id: item-20261229-tests-on-a-busy-machine
title: "Stop correct code from failing the tests on a busy machine"
created_at: 2026-12-29
source: agent
promoted_to: 20261229-tests-on-a-busy-machine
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
# Stop correct code from failing the tests on a busy machine

## Executive Summary

- **What it is** — Make `npm test` give the same result on a busy computer as on an idle one.
- **Who benefits** — Maintainers, and the agents that build roadmap items.
- **Customer value** — None directly. A failed test means a fault again, so real faults are not dismissed.
- **Revenue** — None. This is upkeep.
- **Cost and risk** — Hours. The main risk is a limit so generous that a test which hangs or has become slow goes unnoticed.
- **Recommendation** — Do now — every item runs these tests, and several items are often built at the same time.

## In plain words

Some of our tests must finish within a few seconds. When the computer is busy with other work, they run out of time and fail although nothing is wrong. People and agents then run them again and may stop trusting a failure. This makes the tests pass or fail because of the code, not because of how busy the computer is.

## Problem

While `20261227-list-sources` was tested on a laptop with load averages of 30 to 47, three of five full runs with the normal limit had two to five failures. The same code passed with `--testTimeout=60000`. Full runs also failed in implementation and in review, and the names of some failed tests were not kept.

The failures seen were in:

- `evaluation/__tests__/reference-results.test.ts`: `classes` and `limit`
- `tools/src/__tests__/answer-size.test.ts`: `evidence_search` on both bundles
- `tools/src/__tests__/hide-json.test.ts`: a search that must end within two seconds

## Who it's for

Maintainers, and the agents that build roadmap items.

## What success looks like

`npm test` passes on correct code while other work uses the processor, and still fails when a test hangs.

## Acceptance criteria

- AC-1: Five full runs of `npm test` in a row, without extra options and at a load average of at least 30 on the laptop, have no failure caused by a time limit. The record gives the load and the result of each run.
- AC-2: A test that never ends still fails, and does so within the 10 minutes that CI allows.
- AC-3: The check in `hide-json.test.ts` still fails when the search for secrets becomes very slow for the text that it plants.
- AC-4: No test is removed or skipped, and no stored result changes.

## Out of scope

Making the server or its tools faster. The targets of `npm run benchmark`. Changing what CI runs.

## Research

- `vitest.config.ts` sets no time limit, so the Vitest default of 5 seconds applies.
- `tools/src/__tests__/hide-json.test.ts:138` compares the time that passed with 2000 ms. That is a limit of its own, which a longer Vitest limit does not change.
- The `classes` test took 0.7 to 4.8 seconds before `20261227-list-sources` and 0.6 to 4.7 seconds after it, so that change is not the cause.
- "Build and test" on GitHub passed for pull request #24 with the normal limit. Its test step reported 50 seconds.
- A search of the roadmap for time limits of tests found no other item.

## Challenge

GitHub decides whether a change is merged, and it has not been seen to fail this way. A laptop run can be repeated with a longer limit at no cost. But each repeat takes time in every phase of every item, and a habit of repeating failed tests can hide a real fault.

No answer given: this was written unattended.

## Received from

Instance `20261227-list-sources`, 2026-12-29: `test-results.md`, "Findings"; `code-complete.md`, "What was checked"; `code-review.md`, "Checks on the final code".
