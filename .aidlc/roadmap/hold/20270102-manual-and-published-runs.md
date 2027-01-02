---
id: item-20270102-manual-and-published-runs
title: "Keep the manual true when the real runs are published"
created_at: 2027-01-02
source: agent
promoted_to: null
depends_on: [item-20261227-published-evaluation-runs]
history:
  - { status: inbox, at: 2027-01-02 }
  - { status: hold, at: 2027-01-02, reason: "declined — Done inside pull request 56: the manual links to the published results and says the agent did not pass, and a test checks it" }
requirements: [EVL-005]
milestone: stage-4
---
# Keep the manual true when the real runs are published

## Executive Summary

- **What it is** — Make the manual say what the published test runs showed, and add a test for it.
- **Who benefits** — People who read the manual to decide whether to trust the agent.
- **Customer value** — The manual does not say that results are missing when they are there, and were not good.
- **Revenue** — None.
- **Cost and risk** — Under an hour. The risk is low, because one sentence and one test change.
- **Recommendation** — Do inside pull request #56 if possible — its conflict in the manual has to be solved by hand anyway. Otherwise do right after it.

## In plain words

The manual now says that the results of test investigations are not published yet. Another change that is waiting to be merged publishes them, and the agent did not pass. After that merge the sentence is wrong, and no test notices. This corrects the sentence and adds the test.

## Problem

`docs/product/manual.html`, "The plan", Stage 4, says since pull request #57: "Results of test investigations are not published yet, so this stage is not finished."

Pull request #56 (`20261227-published-evaluation-runs`) publishes seven real runs. None of three passed on the AWS incident, and none of three on the Okta incident. It was opened before the manual was changed in #57, and it changes the same line of the manual, for D-5. On 2027-01-02, GitHub reports #56 as conflicting.

Its test for statements that the runs made untrue, in `evaluation/__tests__/published-runs-docs.test.ts`, looks in the manual only for the old text of D-5. So it passes when the conflict is solved and the sentence about Stage 4 stays.

## Who it's for

People who read the manual to decide whether to trust the agent.

## What success looks like

The manual and `evaluation/README.md` say the same about the real runs.

## Acceptance criteria

- AC-1: The row of Stage 4 says that results are published, that the agent did not pass on the two incidents, and that the stage is not finished. It links to "Results of real runs" in `evaluation/README.md`.
- AC-2: D-5 keeps the date of the decision from #57 and the link to the results from #56.
- AC-3: `evaluation/__tests__/published-runs-docs.test.ts` fails when the manual says that no results are published, or has no link to them.

## Out of scope

Other pages. New runs.

## Research

- A trial merge of `main` at `e3bfb81` with `895369c` has conflicts in `docs/product/manual.html`, `README.md`, `evaluation/README.md` and one roadmap item.
- If a person corrects the sentence while solving the conflict, only AC-3 is left.
- No open item covers this.

## Challenge

Whoever solves the conflict may see the sentence and correct it. Then this item is hardly worth its own pull request, and the test can be added in #56.

No answer given: this was written unattended.

## Received from

Instance `20270101-okta-in-the-manual`, 2027-01-02: `retrospective.md`, "What surprised us?".
