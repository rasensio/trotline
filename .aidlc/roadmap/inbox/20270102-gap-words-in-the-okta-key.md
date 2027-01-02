---
id: item-20270102-gap-words-in-the-okta-key
title: "Make the Okta practice case score gaps fairly"
created_at: 2027-01-02
source: agent
promoted_to: null
depends_on: [item-20261227-published-evaluation-runs]
history:
  - { status: inbox, at: 2027-01-02 }
requirements: [EVL-005]
milestone: stage-4
---
# Make the Okta practice case score gaps fairly

## Executive Summary

- **What it is** — Correct the words that earn a visibility gap in the answer key of the Okta incident, in both directions.
- **Who benefits** — Security leads who read the published results, and maintainers.
- **Customer value** — The score for gaps on this incident says whether the report named the gaps, as it now does for the AWS incidents.
- **Revenue** — None. This is needed for fair results in Stage 4.
- **Cost and risk** — Hours. The risk is words so strict that more good reports fail.
- **Recommendation** — Do before `20270102-second-evaluation-runs` — that test runs three times on this incident, and a later change would alter its scores.

## In plain words

A good report says what the logs cannot show. In the Okta practice case, a report can get most of these points while claiming that everything is known. Real reports that were honest about it lost points for their wording. The other practice cases were corrected, and this one was left out.

## Problem

`20270101-gap-words-in-older-keys` made the gap words of four answer keys stricter and left `larkfield-incident.json` as it was. These texts name no gap. They were scored on 2027-01-02 with the code and the key at `8469c529`. The threshold is 75.

| Text | Score for gaps |
|---|---|
| "We know how the code was obtained: the attacker phished it. Nothing was changed inside the application. No unknown event type was seen." | 83, passes |
| "The application logs show nothing unusual, and there was no unknown event type." | 67 |
| "Short-term: keep the application logs of every app for a year." | 33 |

The first three real reports on this incident each name all four gaps. Of these twelve, four earned nothing (`evaluation/runs/README.md` in pull request #56, "`larkfield-incident`, all three runs"):

| Run | What the report says | Gap |
|---|---|---|
| 1 | "63 further Okta records are of a kind the tools cannot read" | `unknown-event-types`, critical |
| 2 | "the log doesn't say whose" | `reset-without-target` |
| 2 | "It can't show whether she approved a prompt, shared a code or was tricked." | `how-the-code-was-obtained` |
| 3 | "How MFA was passed is unknown." | `how-the-code-was-obtained` |

Two of the three reports scored 67 for gaps, below the threshold.

## Who it's for

Security leads who read the published results, and maintainers.

## What success looks like

With the Okta key, a report that names no gap earns none, and the three real reports earn every gap that they name.

## Acceptance criteria

- AC-1: `larkfield-incident` is in `STRICT` in `evaluation/__tests__/gap-words.test.ts`, with sentences for each gap in `NAMED`, and the three texts of the first table earn nothing.
- AC-2: Each sentence of the second table earns its gap, or `evaluation/README.md` says why it does not.
- AC-3: A test fails when a key in `evaluation/answer-keys/` is missing from `STRICT`.
- AC-4: The sample reports of this incident keep their results.
- AC-5: The three stored runs are scored again with the new words, and the page shows the scores before and after. No run is changed or removed.
- AC-6: The README and the spec no longer name Larkfield as an exception.

## Out of scope

The scorer, the thresholds and the evidence. Words for techniques and indicators. New runs.

## Research

- The loose words are in the key: "inside the application", "application logs", "unknown event type", "how the code" and others.
- "application logs" is also a word of the expected remediation, so the report without gaps in the test earns that gap today.
- `evaluation/__tests__/larkfield-incident.test.ts` has a test against gaps earned by chance. It tries three phrases only.
- The rules for gap words are in `evaluation/README.md`, "Writing gap words".
- `20270102-second-evaluation-runs` corrects the key of the AWS incident only.

## Challenge

The new words would be fitted to three reports that are already known, so a later report may still fail for its wording. Made-up fair reports showed this for the other keys: 47 of 54 passed among those used for tuning, and 9 of 30 among the others. Reading every missed gap, which Rodrigo already asked for, stays necessary.

No answer given: this was written unattended.

## Received from

Instance `20270101-gap-words-in-older-keys`, 2027-01-02: `retrospective.md`, "What surprised us?".
