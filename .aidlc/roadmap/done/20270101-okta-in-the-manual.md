---
id: item-20270101-okta-in-the-manual
title: "Say in the manual that Okta logs work today"
created_at: 2027-01-01
source: agent
promoted_to: 20270101-okta-in-the-manual
depends_on: []
history:
  - { status: inbox, at: 2027-01-01 }
  - { status: backlog, at: 2027-01-02 }
  - { status: in-progress, at: 2027-01-02 }
  - { status: done, at: 2027-01-02 }
requirements: []
milestone: stage-4
run: autopilot
priority: 5
---
# Say in the manual that Okta logs work today

## Executive Summary

- **What it is** — Correct the statements in the manual that say Trotline reads only AWS logs.
- **Who benefits** — People who read the manual to decide whether Trotline fits them.
- **Customer value** — Someone with Okta logs learns that they can use them.
- **Revenue** — None.
- **Cost and risk** — About an hour. The risk is low, because only text changes.
- **Recommendation** — Do soon — the manual is wrong today, and no open item corrects it.

## In plain words

Trotline can read the sign-in log of Okta, and has a practice case for it. The manual still says that only Amazon logs work and that the rest is planned. This corrects it.

## Problem

`docs/product/manual.html` has not changed since 2026-12-29. Since then the Okta source, the bundle manifest and the Okta incident were added. Read on 2027-01-01:

| Place | What it says | What is true |
|---|---|---|
| "What it is", row "Evidence" | Today "AWS logs, from exported files". Planned: "starting with one non-AWS sign-in service" | An Okta System Log and OCSF files load through a manifest (`README.md`) |
| "If something goes wrong", `No cloudtrail-mgmt.jsonl` | "That file is required" | It is not required with a manifest (`README.md`) |
| "Decisions still open", D-5 | "Not decided" | Decided on 2026-12-27 (`docs/product/prd.md`) |

## Who it's for

People who read the manual to decide whether Trotline fits them.

## What success looks like

The manual says what evidence works today, and agrees with the README and the PRD.

## Acceptance criteria

- AC-1: The manual names the Okta System Log as evidence that works today, and says that it needs a manifest. It no longer says that a first source outside AWS is planned.
- AC-2: The manual says when `cloudtrail-mgmt.jsonl` is required, and gives the decision for D-5.
- AC-3: The manual is read in full, and every other outdated statement about evidence, sources and decisions is corrected.
- AC-4: A test in `tools/src/__tests__/` fails when the manual does not name a source outside AWS that the server can load.

## Out of scope

New sections or a new design for the manual. `docs/product/architecture.html`.

## Research

- `code-complete.md` and `deployment-record.md` of `20261227-non-aws-incident` name the first statement and leave it as out of scope.
- `.aidlc/guidance/changing-or-removing-a-feature.md` applies.
- No open item and no branch in progress changes the manual.

## Challenge

The manual repeats the README and the PRD, so it will become outdated again. A shorter manual that links to them may be the better answer.

No answer given: this was written unattended.

## Received from

Instance `20261227-non-aws-incident`, 2027-01-01: `retrospective.md`, "What would we do differently?".
