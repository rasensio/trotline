---
id: item-20261228-aws-event-names
title: "Check AWS events against the official OCSF names"
created_at: 2026-12-28
source: agent
promoted_to: 20261228-aws-event-names
depends_on: [item-20261227-aws-normalizers, item-20261228-ocsf-value-names]
history:
  - { status: inbox, at: 2026-12-28 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-28 }
  - { status: done, at: 2026-12-28 }
requirements: []
milestone: stage-1
run: autopilot
priority: 48
---
# Check AWS events against the official OCSF names

## Executive Summary

- **What it is** — Make the tests of converted AWS records compare each OCSF number with its official name, as the Okta tests already do.
- **Who benefits** — Maintainers who change an AWS normalizer, and the analysts who will rely on its events.
- **Customer value** — An AWS event that says "write" when the record says "read" is caught by a test, also when the expected number is wrong.
- **Revenue** — None. This supports Stage 1.
- **Cost and risk** — Hours. Only tests change, unless a wrong number turns up. The main risk is copying the names from the output instead of writing them by hand.
- **Recommendation** — Do now — before Stage 2 returns these events to analysts.

## In plain words

The common event format uses numbers for actions, and the same number can mean different things in different kinds of event. The tests for Amazon records check the numbers, but their meaning stands only in comments, which no test reads. This makes the tests compare the official names too.

## Problem

`20261228-ocsf-value-names` stored the official names and left the check of AWS events to `20261227-aws-normalizers`. The two were built at the same time, and the AWS item's requirements did not name the check. It was not done: only `okta-normalizer.test.ts` and `ocsf-names.test.ts` use `namesIn`.

The AWS tests state each expected number, some with the name in a comment. If the code and the test hold the same wrong number, everything passes. During implementation the numbers were compared with the OCSF source by hand, so no wrong number is known today.

## Who it's for

Maintainers who write or review a normalizer.

## What success looks like

A test fails when a converted AWS record holds a valid number whose official name is not the expected one.

## Acceptance criteria

- AC-1: For each of the five AWS sources, the tests in `tools/src/__tests__/aws-*.test.ts` compare `namesIn(event)` with names written by hand for at least one complete record. Together they cover every event class that the AWS normalizers produce.
- AC-2: Each activity, status, severity, action and DNS result that an AWS normalizer can give is compared with its official name at least once in `tools/src/__tests__/`.
- AC-3: Changing a number in a normalizer to another valid one, together with the expected number in its test, fails a test. This is tried once for each source.
- AC-4: No answer of a tool changes, and `npm test` passes. A wrong number found on the way is corrected in the normalizer and in `docs/ocsf-aws-mapping.md`.

## Out of scope

Comparing the numbers written in `docs/ocsf-aws-mapping.md` with the names, long descriptions, and any change to a tool.

## Research

- `tools/src/__tests__/ocsf/names.ts`: `namesIn` lists the names of the numbers in an event, except the category and the type, which follow from the class and the activity.
- `tools/src/__tests__/okta-normalizer.test.ts`: shows how to compare them with names written by hand.
- `.aidlc/roadmap/done/20261228-ocsf-value-names.md`, "Out of scope": leaves this check to the AWS item.

## Challenge

The numbers were already compared with the OCSF source by hand, and most have the name in a comment, so this may find nothing. It is still worth hours, because comments do not fail when someone changes a number later. A name also has limits: "Create" does not say what was created.

No answer given: this was written unattended.

## Received from

Instance `20261227-aws-normalizers`, 2026-12-28. Its retrospective found that the check handed over by `20261228-ocsf-value-names` had not been done, and matched this with an earlier lesson from `20261227-remove-live-aws`.
