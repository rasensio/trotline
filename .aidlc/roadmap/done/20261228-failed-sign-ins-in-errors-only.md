---
id: item-20261228-failed-sign-ins-in-errors-only
title: "Find failed sign-ins with the errors-only filter"
created_at: 2026-12-28
author: Rodrigo Asensio
source: agent
promoted_to: 20261228-failed-sign-ins-in-errors-only
depends_on: [item-20261227-aws-normalizers]
history:
  - { status: inbox, at: 2026-12-28 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-28 }
  - { status: done, at: 2026-12-28 }
requirements: []
milestone: stage-1
run: autopilot
priority: 2
---
# Find failed sign-ins with the errors-only filter

## Executive Summary

- **What it is** — Make `errorsOnly` in `evidence_search` and `evidence_aggregate` find every CloudTrail event that failed, including failed console sign-ins.
- **Who benefits** — Analysts, and the agent that searches for them.
- **Customer value** — Failed sign-ins, often the first sign of an attack, no longer go missing from a search for failures.
- **Revenue** — None directly. It makes the investigation results more trustworthy.
- **Cost and risk** — Hours. Stored reference results change on purpose, so every changed answer has to be checked.
- **Recommendation** — Do soon, straight after the AWS normalizers.

## In plain words

An analyst can ask for only the events that failed. Today that leaves out failed sign-ins to the Amazon console, because Amazon records them without an error code. This makes the filter include them.

## Problem

`errorsOnly` keeps an event only when it has an error code. A failed console sign-in often has only an error message, so the filter misses it: `demo-incident` holds 16 such events. `20261227-aws-normalizers` marks them as failures in the converted event, but keeps the filter's answer as it was, because its own goal is that no answer changes.

## Who it's for

Analysts who investigate with the tool, and the agent that works for them.

## What success looks like

A search for failures returns the failed console sign-ins together with the calls that have an error code.

## Acceptance criteria

- AC-1: In `evidence_search` and `evidence_aggregate`, `errorsOnly: true` returns every event whose converted `status_id` is Failure (2). A test shows that this includes the 16 failed console sign-ins in `demo-incident`.
- AC-2: Every event that `errorsOnly: true` returned before is still returned. Successful sign-ins, and sign-in events whose result is unknown, are not returned.
- AC-3: The stored reference results are updated with `npm run reference:update`. Only results of queries that use `errorsOnly` change, and every added event is a failed sign-in. The deployment record lists the changed files.
- AC-4: The tool's description of `errorsOnly`, `docs/ocsf-aws-mapping.md` and `tools/src/__tests__/incomplete-records.test.ts` state the new behaviour.
- AC-5: No file under `evidence/` changes, and `npm test` passes.

## Out of scope

`errorsOnly` in `s3_access_search`, which already works from the HTTP error. Any other difference listed in `docs/ocsf-aws-mapping.md`.

## Research

- `docs/ocsf-aws-mapping.md`, "What `status_id` says" and "Where results would differ from today".
- `tools/src/backends/local-bundle.ts`, `matches`: the filter as it was before the AWS normalizers.
- `evaluation/README.md`, "Reference results": how to update them and check the difference.

## Decisions

- Rodrigo approved this change of answers, and the update of the stored results, on 2026-12-28.

## Received from

Instance `20261227-aws-normalizers`, 2026-12-28 (`unattended-stops.md`, entry 2), which kept today's answer.
