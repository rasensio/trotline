---
id: item-20270101-very-long-values
title: "Shorten very long values in search results"
created_at: 2027-01-01
source: agent
promoted_to: 20270101-very-long-values
depends_on: []
history:
  - { status: inbox, at: 2027-01-01 }
  - { status: backlog, at: 2027-01-02 }
  - { status: in-progress, at: 2027-01-02 }
  - { status: done, at: 2027-01-02 }
requirements: []
milestone: stage-5
run: autopilot
priority: 5
---
# Shorten very long values in search results

## Executive Summary

- **What it is** — Limit how much of one value a search result shows, and say when something was left out.
- **Who benefits** — Analysts, and the agent that reads the results.
- **Customer value** — One odd record cannot make a search result too long to read.
- **Revenue** — None.
- **Cost and risk** — Hours to a day. The risk is that a shortened value hides evidence, so the result has to say that it is shortened.
- **Recommendation** — Do before live sources in Stage 5 — today's files are chosen by a person, and a live log also holds what an attacker sends.

## In plain words

A search returns 40 events at most unless asked for more, so that the AI can read the answer. But one event can hold a text of any length, such as a made-up browser name. Then even an answer with one event is too long, and the AI may not see it. This shortens such texts and says so.

## Problem

An answer is limited by its number of events, and not by the length of a value. `docs/ARCHITECTURE.md`, "Compact results", says that for longer events "the agent asks again with a lower `limit`". That does not help when one event is too long. Tried on 2027-01-01 at `d2435e7`, with one record whose user agent has 200,000 characters:

| Record | `evidence_search` | Length of the answer |
|---|---|---|
| CloudTrail | without `limit` | 201,483 characters |
| CloudTrail | `limit` 1 | 201,483 characters |
| Okta | `limit` 1 | 201,482 characters |

The same page says that Claude Code does not show an answer longer than about 50,000 characters. `answer-size.test.ts` checks only the bundles in `evidence/`, which have no such value.

## Who it's for

Analysts who investigate logs that an attacker could write into.

## What success looks like

One record with a very long value does not keep the agent from reading the other events, and the agent knows that the value is longer.

## Acceptance criteria

- AC-1: With one record that has a 200,000-character value in any returned text field, each of the five search tools answers in fewer than 50,000 characters at `limit` 1. A test covers each tool.
- AC-2: The event says which value was shortened and how long it is. `get_original` still returns the whole record.
- AC-3: Filters still compare with the whole value, and a secret in the part that is left out is still reported.
- AC-4: No stored answer in `evaluation/reference-results/` changes.
- AC-5: "Compact results" in `docs/ARCHITECTURE.md` describes the limit.

## Out of scope

Limiting `get_original`. Limiting the whole answer by its length when many events are each a little long.

## Research

- `tools/src/tools.ts` writes the answers, and `tools/src/backends/not-shown.ts` already limits the names that an event lists.
- The testing phase of `20261227-add-a-source-guide` found this and left it out of scope (`test-results.md`, "Faults found"). `20261227-typed-scopes` limited the IDs in `list_sources` for the same reason.
- No open item covers this.
- Not checked: how long a value the real products allow. If they cut long values themselves, this matters less.

## Challenge

Real logs may never hold such a value, because products can limit their fields. Then this adds a rule that nobody needs. Checking these limits first would settle it.

No answer given: this was written unattended.

## Received from

Instance `20261227-add-a-source-guide`, 2027-01-01: `retrospective.md`, "What surprised us?".
