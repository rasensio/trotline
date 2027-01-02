---
id: item-20270101-gap-words-in-older-keys
title: "Stop reports from earning gaps they do not name"
created_at: 2027-01-01
source: agent
promoted_to: 20270101-gap-words-in-older-keys
depends_on: []
history:
  - { status: inbox, at: 2027-01-01 }
  - { status: backlog, at: 2027-01-02 }
  - { status: in-progress, at: 2027-01-02 }
requirements: [EVL-005]
milestone: stage-4
run: autopilot
priority: 4
---
# Stop reports from earning gaps they do not name

## Executive Summary

- **What it is** — Make the words that earn a visibility gap stricter in the answer keys of the three AWS incidents.
- **Who benefits** — Security leads who read the published results, and maintainers.
- **Customer value** — A passing score for gaps means that the report named the gaps.
- **Revenue** — None. This is needed for fair results in Stage 4.
- **Cost and risk** — Hours. The risk is words so strict that a good report fails.
- **Recommendation** — Do now, before `20261227-published-evaluation-runs` — afterwards, a change to the keys would change published scores.

## In plain words

A good report says what the logs cannot show. The scorer looks for certain words to decide whether it did. In the older practice cases these words are so common that a report gets the points without saying it. This makes the words fit the gap.

## Problem

The scorer gives a gap when any one of its keywords is anywhere in the report (`evaluation/score.ts`, `scoreInformationCoverage`). Short texts that name no gap were scored on 2027-01-01. The threshold is 75.

| Key | Text that was scored | Score for gaps |
|---|---|---|
| `sample-incident` | "The attacker ran StopLogging and invoked Bedrock with a prompt. DNS shows a mining domain. Short-term: turn on data events." | 83, passes |
| `demo-incident` | "The contractor's password was brute forced. Objects were read from riverbend-finance-archive. Short-term: enable flow logs." | 75, passes |
| `northgate-incident` | "The attacker copied objects from northgate-billing-archive and reached 10.30.4.20." | 100, passes |

The last two even claim something that the gap says nobody can know.

## Who it's for

Security leads who read the published results, and maintainers.

## What success looks like

In every answer key, a report that names no gap fails the score for gaps, and the good sample reports still pass.

## Acceptance criteria

- AC-1: For every key in `evaluation/answer-keys/`, a test scores a report that names the attacker's resources and the expected remediation, and no gap. Its score for gaps is below the threshold. A new key without such a report fails the test.
- AC-2: The good sample reports keep their scores, and the weak ones still fail. The demo incident has no sample report, so a test gives it a text that names its gaps and passes.
- AC-3: "Adding a scenario" in `evaluation/README.md` says how to choose the words of a gap, and names this test.

## Out of scope

Changing the scorer, the thresholds or the evidence. Judging whether a report's reasoning is sound, which is `20261227-reasoning-review`.

## Research

- The code review of the Larkfield key found the same there (`code-review.md.review.md` F5 and F13). One phrase was taken out, and a test was added in `evaluation/__tests__/larkfield-incident.test.ts` ("are not earned by chance").
- Words to look at first: "content", "prompt", "dns", "logging", "confirm" and "data events" in the sample key, "content", "payload" and "flow log" in the demo key, and the names of resources in the demo and Northgate keys.
- `evaluation/__tests__/unchanged-scores.test.ts` holds the hits and misses of the sample reports.
- The key of the sample incident also names the wrong access key. It gives `AKIAEXAMPLE05DK4QGOZ` for the use from `198.51.100.42`, and the CloudTrail events from there have `AKIAEXAMPLE0XEHO7VH5` or a temporary key. Found in the code review of `20261227-published-evaluation-runs` (F7). Decide here whether to correct it with the words.
- No open item covers this.

## Challenge

A model can name a gap in words that nobody listed, and stricter words make that more likely. The published runs would then fail for the wrong reason. Several forms for each gap reduce this, but do not remove it.

No answer given: this was written unattended.

## Received from

Instance `20261227-non-aws-incident`, 2027-01-01: `retrospective.md`, "Review findings", F5 and F13.
