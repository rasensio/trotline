---
id: item-20270102-okta-in-the-other-pages
title: "Say in the other pages that Okta logs work today"
created_at: 2027-01-02
source: agent
promoted_to: 20270102-okta-in-the-other-pages
depends_on: [item-20261227-published-evaluation-runs]
history:
  - { status: inbox, at: 2027-01-02 }
  - { status: backlog, at: 2027-01-02 }
  - { status: in-progress, at: 2027-01-02 }
requirements: []
milestone: stage-4
run: autopilot
priority: 3
---
# Say in the other pages that Okta logs work today

## Executive Summary

- **What it is** — Correct the pages beside the manual that still describe Trotline as a tool for AWS logs only.
- **Who benefits** — People who decide from the README or the architecture page whether Trotline fits them.
- **Customer value** — Someone with Okta logs reads the same answer on every page.
- **Revenue** — None.
- **Cost and risk** — Hours. The risk is low, because only text and a test change.
- **Recommendation** — Do soon, after pull request #56 is merged — the README is the first page people see, and #56 changes it too.

## In plain words

Trotline can read the sign-in log of Okta. The manual now says so, but the first lines of the README, the architecture page and a few other places still speak only of Amazon logs. This corrects them. It also tells people who add another product to update the manual.

## Problem

Read on 2027-01-02 at `e3bfb81`:

| Place | What it says |
|---|---|
| `README.md:3` | "triages suspected AWS security events" |
| `README.md:52-54` | "a folder of your own exported AWS logs" |
| `README.md`, table of files and the text below it | `cloudtrail-mgmt.jsonl` is required. A later paragraph says that it is not with a manifest |
| `package.json:5` | "AWS security investigation", "over exported AWS logs" |
| `adapters/claude-code/README.md:3` | "AWS security investigation" |
| `AGENTS.md:5` | "an AWS incident response agent" |
| `docs/product/architecture.html`, introduction | "Today it works with exported AWS logs" |
| `docs/product/architecture.html`, heading of "Today" | "one analyst, ten tools, AWS evidence" |
| `docs/product/prd.md`, D-2 and D-4 | Proposals. The manual says that they are decided |

The manual links to the README and to the architecture page.

`docs/adding-a-source.md`, step 9, lists the documents to change for a new source. The manual is not among them, and the text below says to leave every other place that names Okta as it is. So the next source makes the manual's row "Evidence" outdated again.

## Who it's for

People who decide whether Trotline fits them, and contributors who add a source.

## What success looks like

Every page that says what evidence works today agrees with the manual, and the guide for a new source names the manual.

## Acceptance criteria

- AC-1: Each place in the table is corrected, or the requirements say why it stays. Where a page says that the Okta System Log works, it does not claim more than the manual, which says that no real export was tried.
- AC-2: The README says at the table of files that `cloudtrail-mgmt.jsonl` is required only without a manifest.
- AC-3: Step 9 of `docs/adding-a-source.md` names `docs/product/manual.html`, row "Evidence", among the documents that no test asks for.
- AC-4: `tools/src/__tests__/guides.test.ts` fails when the introduction of `README.md`, the description in `package.json` or the "Today" part of `architecture.html` does not name a source outside AWS.
- AC-5: D-2 and D-4 read the same in the PRD and in the manual. A person confirms both decisions first.

## Out of scope

The name of the package. New sections or a new design for any page. The manual, except its two sentences about D-2 and D-4.

## Research

- `deployment-record.md` of `20270101-okta-in-the-manual`, "Known after the release", lists most of these places. `AGENTS.md` and the heading in `architecture.html` were found for this item.
- `guides.test.ts` already reads the README, `package.json` and the "Today" part of `architecture.html`.
- Pull request #56 (`20261227-published-evaluation-runs`) is open and changes `README.md` and `docs/product/prd.md`.
- `.aidlc/guidance/changing-or-removing-a-feature.md` applies.
- No open item covers this.

## Challenge

This is the second item for the same statement. Each page repeats what the others say, so they will differ again. One page that lists the sources, with links from the others, may be the better answer.

No answer given: this was written unattended.

## Received from

Instance `20270101-okta-in-the-manual`, 2027-01-02: `retrospective.md`, "Review findings", F8 and F9.
