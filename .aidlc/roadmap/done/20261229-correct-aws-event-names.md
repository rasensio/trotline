---
id: item-20261229-correct-aws-event-names
title: "Correct the AWS links whose event names CloudTrail does not use"
created_at: 2026-12-29
source: agent
promoted_to: 20261229-correct-aws-event-names
depends_on: []
history:
  - { status: inbox, at: 2026-12-29 }
  - { status: backlog, at: 2027-01-01 }
  - { status: in-progress, at: 2027-01-01 }
  - { status: done, at: 2027-01-01 }
requirements: []
milestone: none
run: autopilot
priority: 1
---
# Correct the AWS links whose event names CloudTrail does not use

## Executive Summary

- **What it is** — Correct at least eight event names in the AWS mapping pack, so that lookups for the real events find their technique.
- **Who benefits** — Incident analysts.
- **Customer value** — Looking up a deleted log group gives the technique for disabling logs, instead of "no mapping".
- **Revenue** — None. This corrects existing data.
- **Cost and risk** — Hours. The main risk is replacing one wrong name with another, so each needs a source.
- **Recommendation** — Do now — the tool says "no mapping" for events that the pack means to cover.

## In plain words

A list says which recorded AWS action suggests which kind of attack. Some actions in it have a name that AWS does not use in its records, so they are never found. One of them is deleting logs, which attackers do to hide. This corrects the names.

## Problem

`catalog_lookup` compares whole event names, service included. These links in `catalog/packs/aws.json` have a name that a CloudTrail record probably never gives:

| In the pack | Probably right | Why |
|---|---|---|
| `cloudwatch:DeleteLogGroup`, `cloudwatch:DeleteLogStream`, `cloudwatch:PutRetentionPolicy` | `logs:` | CloudWatch Logs calls are recorded under `logs.amazonaws.com`, also in the sample evidence |
| `cognito:SignUp`, `cognito:ForgotPassword` | `cognito-idp:` | User pool events are recorded under `cognito-idp.amazonaws.com` |
| `sso-directory:CreatePermissionSet` | `sso:` | AWS lists this call under `sso.amazonaws.com` |
| `rds:CopySnapshot` | `rds:CopyDBSnapshot` | RDS has no call `CopySnapshot`, and the guidance in `ttc.json` names `rds:CopyDBSnapshot` |
| `sts:SwitchRole` | `signin:SwitchRole` | STS has no such call. The console sign-in records role switches |

The names come from the Threat Technique Catalog for AWS. `20261227-mapping-packs` moved them unchanged, because correcting links was out of its scope.

## Who it's for

Incident analysts who look up events from CloudTrail.

## What success looks like

Every event in the AWS pack has the name that CloudTrail records, and looking it up gives the technique it gave under the old name.

## Acceptance criteria

- AC-1: The names of all 130 events, service included, are compared with the AWS documentation. The result says which were wrong and which could not be confirmed.
- AC-2: `catalog_lookup` gives `T1685.002` for `logs:DeleteLogGroup`, and the matching technique for each other corrected name.
- AC-3: `tools/src/__tests__/aws-pack-event-names.test.ts` fails when an event has a service name that is not in a checked list, or one of the wrong names comes back.
- AC-4: The comparison with the old links in `mapping-packs.test.ts` still covers every link, with the corrected names listed one by one.
- AC-5: `catalog/README.md` says that some names differ from the Threat Technique Catalog, and gives the right number of events.

## Out of scope

Linking more events. Deciding whether a link fits its technique. Changing how events are matched.

## Research

- `catalog/load.ts`, `eventKey`: only letter case and blanks are ignored.
- `evaluation/reference-results/demo-incident/evidence_search/all.json` has records of `logs.amazonaws.com`.
- User pool events: https://docs.aws.amazon.com/cognito/latest/developerguide/understanding-amazon-cognito-entries.html. For sign-up in the hosted page it shows other event names, such as `Signup_GET`, so check whether `SignUp` and `ForgotPassword` are recorded at all.
- Identity Center events: https://docs.aws.amazon.com/singlesignon/latest/userguide/sso-info-in-cloudtrail.html
- `signin:SwitchRole` is already in the pack, linked to `T1538`. It would then have two techniques.
- The reasons for `rds:CopySnapshot` and `sts:SwitchRole` explain the wrong name and have to change with it.
- `20261227-sigma-import` and `20261227-current-tactics` are in progress and also work in `catalog/`. No open item covers these names.

## Challenge

The pack says that its links are those of a published catalog. With corrected names, it differs from the page that each link refers to, and a later snapshot could bring the wrong names back. Reporting the names to the authors of that catalog would correct them for everyone, but nobody can say when.

No answer given: this was written unattended.

## Received from

Instance `20261227-mapping-packs`, 2026-12-29: `code-review.md`, "For a later item"; `requirements.md`, "Risks"; `code-review.md.review.md` F2 and F9; and `retrospective.md`, "What surprised us?".
