---
id: item-20270101-secrets-after-markdown-names
title: "Hide a secret whose name has Markdown around it"
created_at: 2027-01-01
source: agent
promoted_to: 20270101-secrets-after-markdown-names
depends_on: []
history:
  - { status: inbox, at: 2027-01-01 }
  - { status: backlog, at: 2027-01-01 }
  - { status: in-progress, at: 2027-01-01 }
  - { status: done, at: 2027-01-01 }
requirements: []
milestone: none
run: autopilot
priority: 35
---
# Hide a secret whose name has Markdown around it

## Executive Summary

- **What it is** — Make the tool server also hide a password or signature when its name is written in bold or as code.
- **Who benefits** — Everyone who investigates logs that hold such text, and the security lead.
- **Customer value** — A known kind of secret does not reach the model provider only because of how its name is written.
- **Revenue** — None. This corrects an existing protection.
- **Cost and risk** — Hours. The main risk is hiding evidence that is no secret.
- **Recommendation** — Do later — the gap is real, but no log with such text is known.

## In plain words

Before log text goes to the AI, the tool replaces passwords and similar secrets with a marker. It finds many of them by the name in front, such as "password:". If that name is in bold or marked as code, as people write it in tickets and descriptions, the secret is not found and is sent on. This makes the tool find it there too.

## Problem

On 2027-01-01, made-up values were tried in a build of `main` (`fb2b2c9`), with `hideInText`, and with `hideInJson` where the text is a field of a record. Both gave the same result:

| Text before the value | `password`, `client_secret`, `X-Amz-Signature` | `aws_secret_access_key`, `aws_session_token` |
|---|---|---|
| `name: ` | hidden | hidden |
| `**name:** ` | **not hidden** | hidden |
| `**name**: ` | **not hidden** | hidden |
| `` `name`: `` | **not hidden** | hidden |
| `` `name`= `` | **not hidden** | hidden |

`X-Amz-Security-Token` was tried with `hideInText` only, as `**name:** ` and `` `name`: ``, and is not hidden either.

The cause: `BEFORE_VALUE` in `tools/src/secrets/hide.ts` allows only quotes and blanks between a name and `=` or `:`. The two AWS kinds in the last column also have a `find` function in `kinds.ts` that allows other signs there.

The README says under "Hidden secrets" that the value of such a name is known and hidden. It does not name this exception.

## Who it's for

Analysts whose logs hold text that people wrote, and the security lead.

## What success looks like

A value that is hidden after a plain name is also hidden when the name is in bold or in backticks.

## Acceptance criteria

- AC-1: For every name in `fields` of `SECRET_KINDS`, the value is hidden in each form of the table, in plain text and in a field of a JSON record.
- AC-2: What is hidden today stays hidden with the same marker, and the near matches in `hide-text.test.ts` stay readable.
- AC-3: The stored reference results do not change.
- AC-4: The time to search hostile text still grows in step with its length, tested with `expectSteadySearch`.

## Out of scope

New kinds of secret. What the scorer counts: it already reads these forms for the two names of a presigned URL, and leaves out passwords after a name on purpose.

## Research

- `tools/src/secrets/hide.ts`, `BEFORE_VALUE` and `secretSettings`.
- `evaluation/secrets.ts` has its own `BEFORE_VALUE`, which allows asterisks and backticks with a limit of 40.
- No open item covers this.

## Challenge

Logs are written by machines and rarely hold Markdown. It can appear in text that people write, such as a description, a ticket or a chat message, and sources of that kind are only planned. Naming the exception in the README would be cheaper, but the secret would still be sent.

No answer given: this was written unattended.

## Received from

Instance `20261229-presigned-urls-in-reports`, 2027-01-01: `retrospective.md`, "What surprised us?".
