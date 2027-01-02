---
id: item-20270101-repeat-slow-timings
title: "Measure a slow search again before its timing test fails"
created_at: 2027-01-01
source: agent
promoted_to: null
depends_on: []
history:
  - { status: inbox, at: 2027-01-01 }
  - { status: hold, at: 2027-01-02, reason: "parked — Rodrigo, 2027-01-02: set aside, not built for now." }
requirements: []
milestone: none
---
# Measure a slow search again before its timing test fails

## Executive Summary

- **What it is** — Let the timing tests measure a search again when it was too slow once, and fail only when it stays slow.
- **Who benefits** — Maintainers, and the agents that wait for the checks of a pull request.
- **Customer value** — None directly.
- **Revenue** — None. This is upkeep.
- **Cost and risk** — Hours. The main risk is a test that no longer finds a search that is really slow.
- **Recommendation** — Do later — no check on GitHub is known to have failed for this reason, but full runs on Linux do.

## In plain words

Some tests check that hostile text cannot make the search for secrets very slow. On a busy Linux machine, one of them sometimes fails although the code is right. The plan is then to run everything again, which also teaches people to ignore a real failure. This makes the test try the slow case again by itself, and fail only when it is slow each time.

## Problem

Full runs of `npm test` in Linux containers, with Node 22 and 4 processors, during `20270101-secrets-after-markdown-names`:

| Code | Runs with a failure |
|---|---|
| `main` (`9d7403f`), testing phase | 1 of 12 |
| Branch with `main` merged, testing phase | 4 of 11 |
| `main` (`9d7403f`), review phase | 1 of 10 |
| Final branch with `main` merged, review phase | 0 of 10 |

- Each failure in the testing phase was a limit of `expectSteadySearch`, each time in a different test, also in tests from before that branch. The one in the review phase was a limit of a timing test too.
- Alone, the two test files failed in 0 of 6 runs. One of the failing searches took about 75 ms alone, on old and new code.
- `20261227-okta-source` saw the same once: 376 ms against a limit of 320 ms.
- The release plan of the instance says to run the job again when only such a limit fails.

`expectSteadySearch` in `tools/src/__tests__/search-growth.ts` takes the best of three times for the two shorter texts. The full length is measured once, and the middle length is first judged on one measurement. So one slow measurement is enough to fail. Why a measurement is sometimes slow was not found out: it counts processor time, which other work should hardly change.

## Who it's for

Maintainers, and the agents that build and merge roadmap items.

## What success looks like

One slow measurement does not fail a timing test, and a search that is really slow still does.

## Acceptance criteria

- AC-1: In `tools/src/__tests__/search-growth.test.ts`, a search that is too slow only the first time at the full length passes, and so does one that is too slow only the first time at the middle length.
- AC-2: The existing tests in `tools/src/__tests__/search-growth.test.ts` stay as they are and pass: a quadratic search, a search that is slow only at the full length, and a steady search of more than 2 seconds still fail.
- AC-3: The limits in `tools/src/__tests__/search-growth.ts` do not change, and no timing test is removed.
- AC-4: Ten full runs on Linux with Node 22 have no failure from `expectSteadySearch`. The record gives the result of each run.

## Out of scope

Making the search for secrets faster. Other time limits. Changing what CI runs.

## Research

- `tools/src/__tests__/search-growth.ts`: `MOST_GROWTH` 64 and `LEAST_MS` 5 give the limit of 320 ms when the middle length takes 5 ms or less.
- `vitest.config.ts` already uses one process for each test file, so other test files do not count.
- `20261229-tests-on-a-busy-machine` is done. It brought in this check.
- `20261229-home-server-test-runners` is about where tests run, and leaves the tests as they are.

## Challenge

The final branch had no failure in 10 runs, and "Build and test" on GitHub passed for both commits of pull request #49. Ten clean runs prove little when about one in ten fails. A second measurement can also hide a slowdown that comes only sometimes. Finding the cause first would be better if it is cheap.

No answer given: this was written unattended.

## Received from

Instance `20270101-secrets-after-markdown-names`, 2027-01-01: `retrospective.md`, "What took longer than expected?".
