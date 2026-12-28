---
id: item-20261228-ocsf-value-names
title: "Check what OCSF numbers mean, not only that they exist"
created_at: 2026-12-28
source: agent
promoted_to: 20261228-ocsf-value-names
depends_on: []
history:
  - { status: inbox, at: 2026-12-28 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-28 }
  - { status: done, at: 2026-12-28 }
requirements: []
milestone: stage-1
run: autopilot
priority: 1
---
# Check what OCSF numbers mean, not only that they exist

## Executive Summary

- **What it is** — Keep the official name of each OCSF number in the stored schema, and use the names in the tests of converted events.
- **Who benefits** — Maintainers who write or review a normalizer, and the analysts who rely on its events.
- **Customer value** — An event that says "update" when the record says "read" is caught by a test.
- **Revenue** — None. This supports Stage 1.
- **Cost and risk** — Hours. The main risk is a larger schema file, and names in it that mention vendors.
- **Recommendation** — Do now — before `20261227-aws-normalizers`, which will write many of these numbers.

## In plain words

The common event format uses numbers for actions, such as 6 for locking an account. Our stored copy of the format lists the allowed numbers but not their meaning. A wrong but allowed number passes every check, and a reviewer has to look it up elsewhere. This keeps the official names next to the numbers, so that a test can compare them.

## Problem

`third_party/ocsf/schema.json` leaves out all captions and descriptions, because no check needed them when it was made. Since then the gap has been found twice:

- In `20261227-ocsf-types-and-validation`, the mapping document used valid numbers with the wrong meaning. The same number meant "read" in one event class and "update" in another.
- In `20261227-normalizer-interface`, the reviewer could not confirm in the repository that activity 6 of User Management means Lock. A comment now cites the OCSF source for that one number.

## Who it's for

Maintainers who write or review a normalizer.

## What success looks like

A test fails when a converted event uses a valid number whose official name is not the expected one.

## Acceptance criteria

- AC-1: `third_party/ocsf/schema.json` holds the official caption of each enumeration value in the eight event classes and the objects they use. It is written by `npm run ocsf:update` from the commit already pinned, and `third_party/ocsf/README.md` and `NOTICE` describe the change.
- AC-2: The Okta trial test in `tools/src/__tests__/okta-normalizer.test.ts` states the expected name of each activity, status and severity, and compares it with the caption of the number in the event. Changing a number to another valid one, together with its expected number, fails the test.
- AC-3: The validator accepts and refuses the same events as before, and `tools/src/ocsf/types.ts` does not change.
- AC-4: The running server still does not load the schema copy.

## Out of scope

Long descriptions, a new OCSF version, and any change to a tool or its answers. Checking the AWS events by name belongs to `20261227-aws-normalizers`.

## Research

- `tools/src/__tests__/ocsf/build-schema.ts`, `toAttribute`: keeps only the keys of each enumeration and drops the captions.
- `third_party/ocsf/README.md`, "What was changed" and "Rebuild it": the rebuild needs a clone of the OCSF repository, so a network connection.
- `.aidlc/state/20261227-ocsf-types-and-validation/design.md`: captions were left out for size, because no check needed them, and because some name vendors. The generated types should stay without them. `schema.json` is 336 KB today.

## Challenge

A caption is one or two words. It would show "read" against "update", but not that "create" means creating the user and not the key, which was also found. A person still has to read the description for such cases. The AWS item could also cite the source in comments, as the Okta trial does now, but no test can check a comment.

No answer given: this was written unattended.

## Received from

Instance `20261227-normalizer-interface`, 2026-12-28. Its review raised the point (`code-review.md.review.md` F5), and its retrospective matched it with an earlier lesson from `20261227-ocsf-types-and-validation`.
