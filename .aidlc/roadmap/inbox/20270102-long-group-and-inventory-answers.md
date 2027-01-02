---
id: item-20270102-long-group-and-inventory-answers
title: "Keep group counts and inventory answers short enough to read"
created_at: 2027-01-02
source: agent
promoted_to: null
depends_on: []
history:
  - { status: inbox, at: 2027-01-02 }
requirements: []
milestone: stage-5
---
# Keep group counts and inventory answers short enough to read

## Executive Summary

- **What it is** — Limit the length of the answers of `evidence_aggregate` and `inventory_search`, and say what was left out.
- **Who benefits** — Analysts, and the agent that reads the results.
- **Customer value** — A log with many names, or with one very long name, cannot hide the overview of who did what.
- **Revenue** — None.
- **Cost and risk** — About a day. The risk is that the cut hides the rare groups, which are often the interesting ones.
- **Recommendation** — Do before live sources in Stage 5 — a live log can have thousands of users and addresses, and it also holds what an attacker sends.

## In plain words

One tool counts events per user or address, and another lists users and servers. Both always return everything. With a thousand users, or one user with a very long name, the answer is too long and the AI may not see it. The search tools already have limits. This gives these two tools limits as well.

## Problem

`docs/ARCHITECTURE.md`, "Compact results", says that Claude Code does not show an answer longer than about 50,000 characters. Measured on 2027-01-02 in a clone of `main` at `e4adfed1`, with made-up CloudTrail records and a changed copy of `evidence/sample-incident`:

| Evidence | Call | Length of the answer |
|---|---|---|
| One event whose actor has 200,000 characters | `evidence_aggregate`, mode `actor` | 200,995 characters |
| 1,000 events, each by another user with a short name | `evidence_aggregate`, mode `actor` | 86,813 characters |
| 5,000 such events | `evidence_aggregate`, mode `actor` | 434,813 characters |
| One user whose ID has 200,000 more characters | `inventory_search`, type `user` | 401,649 characters |

The second row needs no attacker and no long value. `limit` has no effect in `evidence_aggregate`: "every group is always returned". `inventory_search` has no `limit`.

The agent has a way out for some cases. `adapters/claude-code/prompt-preamble.md` tells it to narrow the filters of `evidence_aggregate` when an answer is not shown. That costs extra calls, and does not help when the events that match the filters include the long actor. For `inventory_search` it says nothing, and only asking for one exact ID makes the answer smaller.

## Who it's for

Analysts who investigate logs with many users or addresses, or logs that an attacker could write into.

## What success looks like

Both tools give an answer that the agent can read, whatever the evidence holds, and the agent knows what is missing and how to get it.

## Acceptance criteria

- AC-1: With 5,000 different actors, `evidence_aggregate` without `limit` answers in fewer than 50,000 characters. The answer gives the total number of groups, and a way to get the others.
- AC-2: With one actor of 200,000 characters, `evidence_aggregate` answers in fewer than 50,000 characters, and says that the key is shortened and how long it is. Two long keys with the same beginning stay two groups.
- AC-3: With one ID, name or attribute of 200,000 characters, `inventory_search` answers in fewer than 50,000 characters and says what was shortened. With 5,000 users, it does so too, and every user can still be reached.
- AC-4: A secret in a part that is left out is still reported.
- AC-5: Tests in `tools/src/__tests__/answer-size.test.ts` cover the four rows of the table.
- AC-6: No stored answer in `evaluation/reference-results/` changes.
- AC-7: The tool descriptions, `docs/ARCHITECTURE.md`, the spec and the agent's prompt describe the limits.

## Out of scope

`get_original`. Limiting the whole answer of a search tool when many events are each a little long.

## Research

- `20270101-very-long-values` shortened values in the five search tools only, and recorded these two tools as out of scope (`requirements.md`, "Out of scope"). No open item covers them.
- `tools/src/shorten.ts` shortens the texts of one event and the ID of its scope. It does not look into objects, and the `attributes` of an inventory record are one.
- `tools/src/paging.ts` makes the cursors of the search tools.
- `aggregateEvents` in `tools/src/backends/local-bundle.ts` sorts the groups by count, highest first. A plain cut would drop the rarest.
- `docs/ARCHITECTURE.md` already says that the answer grows with the number of groups, and names about 30 MB for 450,000 addresses. It says so as a question of speed and of the client's limit, not of what the agent can read.
- `answer-size.test.ts` checks both tools on three bundles in `evidence/` only, and these have few groups.

## Challenge

A cut list of groups can mislead more than a missing one: the agent may take the first part for everything and miss the one address that was seen once. When the answer is refused, the agent at least notices, and its prompt already tells it to narrow the search with a filter. So an answer that says how many groups there are, and asks for a filter, may be safer than a part of the list.

No answer given: this was written unattended.

## Received from

Instance `20270101-very-long-values`, 2027-01-02: `retrospective.md`, "What surprised us?".
