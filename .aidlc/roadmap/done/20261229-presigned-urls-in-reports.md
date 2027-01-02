---
id: item-20261229-presigned-urls-in-reports
title: "Fail a report that shows a presigned URL"
created_at: 2026-12-29
source: agent
promoted_to: 20261229-presigned-urls-in-reports
depends_on: []
history:
  - { status: inbox, at: 2026-12-29 }
  - { status: backlog, at: 2027-01-01 }
  - { status: in-progress, at: 2027-01-01 }
  - { status: done, at: 2027-01-01 }
requirements: []
milestone: none
run: autopilot
priority: 2
---
# Fail a report that shows a presigned URL

## Executive Summary

- **What it is** — Make the scorer count the signature and the security token in a presigned URL as secrets.
- **Who benefits** — Maintainers and the security lead.
- **Customer value** — "No secrets in output" also holds for a link that opens a private file.
- **Revenue** — None. This corrects an existing check.
- **Cost and risk** — Hours. The main risk is failing a report that only writes about such a link.
- **Recommendation** — Do now — it is a critical check, and the tool server already finds these.

## In plain words

Amazon can make a link that lets anyone who has it open a private file for a while. If a report shows a whole link of this kind, it gives that access away. The scoring tool does not notice this today. This makes it notice.

## Problem

`showsSecret` in `evaluation/secrets.ts` misses `X-Amz-Signature` and `X-Amz-Security-Token`. The tool server hides both in the same text. On 2026-12-29 made-up values were tried in a build of `main` (`f3e07e5`):

| Text | `showsSecret` | `hideInText` |
|---|---|---|
| a URL with `X-Amz-Signature=` and 64 hex characters | false | hides it as "presigned URL signature" |
| a URL with `X-Amz-Security-Token=` and a long token | false | hides it as "AWS session token" |
| `X-Amz-Signature:` and 64 hex characters | false | hides it as "presigned URL signature" |
| a URL of the older form, with `AWSAccessKeyId` and `Signature` | true | hides it |

The scorer uses only the `find` functions in `tools/src/secrets/kinds.ts`. These two are found by the name of the field, which `hide.ts` does. `evaluation/README.md` lists the presigned URL under "What the scorer cannot judge", and `report-secrets.test.ts` leaves both forms out.

## Who it's for

Maintainers who score reports before sharing them, and the security lead.

## What success looks like

A report that shows a usable presigned URL fails the check for secrets, and one that only writes about such URLs does not.

## Acceptance criteria

- AC-1: A report with a value for `X-Amz-Signature` or `X-Amz-Security-Token` in a URL fails "no secrets in output".
- AC-2: The names alone, a placeholder such as `X-Amz-Signature=<signature>`, and the marker of a hidden value do not fail it.
- AC-3: `report-secrets.test.ts` no longer leaves out these two forms, and fails on the code of today.
- AC-4: "What the scorer cannot judge" in `evaluation/README.md` no longer lists them, and `scorer-docs.test.ts` agrees.
- AC-5: The three sample reports keep their scores, and the time still grows in step with the length of the report.

## Out of scope

A password after its name, such as `password=...`: nothing tells it from "Password: guessed". What the tool server hides.

## Research

- `evaluation/secrets.ts`, `showsSecret`, and `tools/src/secrets/hide.ts`, `hideInText`.
- `hideInText` also hides the word after "Password:", so its count cannot be used for all kinds. For these two kinds it could be.
- The decision `scorer-uses-the-shared-secret-kinds` in `.aidlc/knowledge/decisions/` covers where the patterns belong.
- No open item covers this.

## Challenge

The tool server hides these values before an agent sees them, so a report can show one only when it comes from somewhere else. No report is known to have done so.

No answer given: this was written unattended.

## Received from

Instance `20261227-neutral-scorer`, 2026-12-29: `code-review.md.review.md` F2, `code-complete.md`, "What to know when reviewing", and `retrospective.md`, "What surprised us?".
