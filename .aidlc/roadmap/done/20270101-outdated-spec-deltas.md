---
id: item-20270101-outdated-spec-deltas
title: "Fail the tests when a spec delta is out of date"
created_at: 2027-01-01
source: agent
promoted_to: 20270101-outdated-spec-deltas
depends_on: []
history:
  - { status: inbox, at: 2027-01-01 }
  - { status: backlog, at: 2027-01-01 }
  - { status: in-progress, at: 2027-01-02 }
  - { status: done, at: 2027-01-02 }
requirements: []
milestone: none
run: autopilot
priority: 35
---
# Fail the tests when a spec delta is out of date

## Executive Summary

- **What it is** — Add a test that finds a planned change to a spec that was written against an older text of it.
- **Who benefits** — Maintainers who merge several changes on one day.
- **Customer value** — A pull request shows the problem before the merge, not after it.
- **Revenue** — None. This is upkeep.
- **Cost and risk** — Hours. The main risk is a test that fails for items that are already finished.
- **Recommendation** — Do later — it happened once, and the repair by hand was small.

## In plain words

Each change says how it will update the files that state what the system does. When another change updates the same paragraph first, that plan is out of date. Today this shows only after the merge, when the change is being closed, and someone has to repair it by hand on the main branch. This makes the tests report it earlier.

## Problem

`20261227-okta-source` and `20261229-correct-aws-event-names` both changed the requirement "Link events to techniques in mapping packs" in `.aidlc/specs/technique-catalog.md`.

1. The review of Okta ran `aidlc spec fold --dry-run`, and all entries applied.
2. The other item was merged and closed, which changed the requirement.
3. `main` was merged into the Okta branch (`fbb720f`), with the new text. Git reported no conflict there, because the delta is in another file. The session ran the build and the tests, which passed, and not the dry run.
4. The pull request was merged two hours later. Autopilot could not close the item: "was written against 86db6de5, but it is now 22d888eb".
5. The delta was rewritten on `main` (`148050e`), and the item was closed by hand (`9e0a5c2`).

## Who it's for

Maintainers, and the agents that merge `main` into a branch.

## What success looks like

After such a merge, `npm test` fails and names the requirement that has to be written again.

## Acceptance criteria

- AC-1: For each instance that is not complete, a test in `tools/src/__tests__/spec-deltas.test.ts` compares the `Base:` of every MODIFIED and REMOVED entry in its spec delta with the current text of that requirement.
- AC-2: When they differ, the test names the instance, the requirement and both revisions.
- AC-3: Put into a copy of `fbb720f`, the test fails for "Link events to techniques in mapping packs". It passes on `main`.
- AC-4: The test needs no `aidlc` command, because CI does not install it.

## Out of scope

Changing `aidlc` or autopilot. Finding statements in the specs that are untrue.

## Research

- For this requirement, the revision is the first 8 characters of the SHA-256 of its text, without the heading and the line "Last changed by". This was calculated for one requirement only, and gave `22d888eb`. `aidlc` could change it.
- `.github/workflows/ci.yml` runs only `npm ci`, the build and `npm test`.
- The lesson in `.aidlc/guidance/lessons.md` names the new test as `tools/src/__tests__/spec-deltas.test.ts`.
- No open item covers this.

## Challenge

A pull request is not tested again when `main` changes after its last run, so the test does not find every case. It would have found this one, because the merge came after the other item was closed. Running the dry run in autopilot after each merge would be the better place, but autopilot is not part of this repository.

No answer given: this was written unattended.

## Received from

Instance `20261227-okta-source`, 2027-01-01: `retrospective.md`, "What surprised us?".
