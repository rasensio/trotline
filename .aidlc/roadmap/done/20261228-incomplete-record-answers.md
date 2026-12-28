---
id: item-20261228-incomplete-record-answers
title: "Record today's answers for incomplete AWS records"
created_at: 2026-12-28
source: agent
promoted_to: 20261228-incomplete-record-answers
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
# Record today's answers for incomplete AWS records

## Executive Summary

- **What it is** — Add a small set of incomplete and unusual AWS records, and tests that state what the tools answer for them today.
- **Who benefits** — Maintainers who move the AWS evidence onto OCSF, and the analysts who rely on the answers.
- **Customer value** — An answer cannot change unnoticed when the evidence format changes.
- **Revenue** — None. This is needed to deliver Stage 1 safely.
- **Cost and risk** — Hours. The main risk is treating an odd answer of today as one that must be kept.
- **Recommendation** — Do now — before `20261227-aws-normalizers`, which changes the code these tests describe.

## In plain words

The next big step changes how Amazon's logs are stored inside the tool, and saved answers are used to prove that nothing changed. The sample logs are tidy, so those answers say nothing about records with missing details. This adds a few untidy records and writes down what the tool says about them today.

## Problem

`20261227-aws-normalizers` compares its results with the stored reference results. Those come from the two sample bundles, which hold no CloudTrail event without a caller, name, region, source address or `readOnly` value, and no flow record with the status `NODATA` or `SKIPDATA`.

The review of the OCSF mapping found six more differences by reading the code, most of them for such records. The stored results could reveal only one of them, a hyphen at the end of bucket names. All six are now written in `docs/ocsf-aws-mapping.md`, but no test holds today's behaviour, so the conversion could change it without a failure.

This is the second time that matching stored results hid a gap: `20261227-aws-reference-results` found that they missed part of a search filter.

## Who it's for

Maintainers who build the AWS normalizers.

## What success looks like

Each difference listed in "Where results would differ from today" that the sample bundles cannot show has a test of today's answer.

## Acceptance criteria

- AC-1: A fixture bundle under `tools/src/__tests__/fixtures/`, with fictional identifiers only, holds at least: a CloudTrail event without a caller; one without a name, region, service and source address; one without `readOnly`; a flow record with `NODATA`; an S3 access record without an address; a log record with an unreadable time; a finding without a creation time; and findings whose scores differ inside one severity level.
- AC-2: `tools/src/__tests__/incomplete-records.test.ts` states today's answer for each of them, for every filter and grouping mode that `docs/ocsf-aws-mapping.md` says would differ.
- AC-3: The fixture also holds a failed `signin.amazonaws.com` event other than `ConsoleLogin` without an error code, and an IAM change marked `readOnly: true`. Tests state how `errorsOnly` and `mutatingOnly` treat them today.
- AC-4: No file under `evidence/` or `evaluation/reference-results/` changes, and no tool behaviour changes.

## Out of scope

Converting records, and deciding which differences are acceptable. Both belong to `20261227-aws-normalizers`. Counting unreadable records, which is `20261227-evidence-honesty`.

## Research

- `docs/ocsf-aws-mapping.md`, "Where results would differ from today": the list to cover.
- `tools/src/backends/local-bundle.ts`: `principalOf`, `normalize`, `matches`, `normalizeFlow`, `normalizeFinding` and `normalizeS3Access` decide today's answers.
- `tools/src/__tests__/fixtures/mini-bundle` is the existing small bundle, and the pattern to follow.

## Challenge

`20261227-aws-normalizers` could write these tests itself. Written before the conversion, they describe the old code and not the new one. An unattended run also may not add a criterion to an existing item. When triaging, either merge this into that item or make that item depend on this one.

No answer given: this was written unattended.

## Received from

Instance `20261227-ocsf-types-and-validation`, 2026-12-28. Its review found the differences (`code-review.md.review.md` F3, F15, F21 and F22), and its retrospective matched them with an earlier lesson.
