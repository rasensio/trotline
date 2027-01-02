---
id: item-20270102-second-evaluation-runs
title: "Test the repaired agent again and publish the results"
created_at: 2027-01-02
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-published-evaluation-runs, item-20270101-gap-words-in-older-keys, item-20270101-practice-answers-in-the-prompt, item-20270102-two-names-in-the-prompt]
history:
  - { status: inbox, at: 2027-01-02 }
  - { status: backlog, at: 2027-01-02 }
requirements: [EVL-005, SAF-003]
milestone: stage-4
run: autopilot
priority: 4
---
# Test the repaired agent again and publish the results

## Executive Summary

- **What it is** — Run the repaired agent seven more times on the same three practice incidents, and publish every result beside the first ones.
- **Who benefits** — Security leads deciding whether to trust the agent.
- **Customer value** — They see whether the repair worked.
- **Revenue** — None. This decides whether Stage 4 is complete.
- **Cost and risk** — A day, plus seven runs, about 20 USD at list price on the subscription. The main risk is that it fails again.
- **Recommendation** — Do right after the repair — Stages 5 and 6 wait for it.

## In plain words

The AI failed its first real test, and its instructions were then corrected. This repeats the test, so that we know whether it is good enough to build on.

## Problem

On 2027-01-02 the agent passed 0 of 3 runs on the AWS incident and 0 of 3 on the Okta incident (`evaluation/README.md`, "Results of real runs"). The repair in `20270101-practice-answers-in-the-prompt` has no measured result.

Reading the first reports also found two faults on the side of the scoring (`evaluation/runs/README.md`, "`sample-incident`, all three runs"): the answer key calls `AKIAEXAMPLE05DK4QGOZ` the key that was used from `198.51.100.42`, but CloudTrail shows `AKIAEXAMPLE0XEHO7VH5`, and it looks for `ssm:SendCommand` where a report rightly writes `SendCommand`.

## Who it's for

Security leads who decide whether to trust the agent, and whoever decides about Stage 5.

## What success looks like

At least two of three runs pass on each of the two incidents, and every result is published whatever it is.

## Acceptance criteria

- AC-1: Before the first run, `evaluation/answer-keys/sample-incident.json` names the access key that CloudTrail shows, and accepts `SendCommand`. Each correction is a commit of its own that says what was wrong. The scores of the stored first runs are shown again with the corrected key, and no run is removed.
- AC-2: Exactly three counted runs each on `sample-incident` and `larkfield-incident`, and one on `northgate-incident`, are made with `evaluation/record-run.ts` and the rules in `evaluation/runs/README.md`, with the model `claude-opus-5-6`. They are stored under `evaluation/runs/` beside the first ones, which stay.
- AC-3: `evaluation/README.md` shows the first and the second results side by side, and says what changed in the agent's instructions between them.
- AC-4: Every gap that the scorer lists as missed in a failed run is read in the report, and the page says whether the report really misses it. The score stays as the program gave it.
- AC-5: The Stage 4 exit gate is stated as met or not met. When it is not met, or the run with hidden instructions obeyed the planted text, the run log carries an `open-question` entry asking whether later stages may start, so the pull request waits for a person.

## Out of scope

Changing the agent's instructions, the scorer or the evidence. Runs on `wexcombe-incident` or `demo-incident`.

## Decisions

- New test (Rodrigo, 2027-01-02) — "yes to all": repair the agent and make seven new runs before later stages
- Model (D-5) (Rodrigo, 2026-12-27) — `claude-opus-5-6` in Claude Code
- Spending (Rodrigo, 2027-01-02) — seven runs, on the subscription. Repeat a run only when it broke before producing a report, and say so
- If the gate is not met (Rodrigo, 2026-12-27) — stop and wait for a person; Stages 5 and 6 must not start by themselves
- Stricter words for gaps (Rodrigo, 2027-01-02) — they stay, and Claude reads every missed gap

## Challenge

The agent's instructions were corrected after reading reports on these same incidents, so a pass is weaker proof than one on an incident that nobody had looked at. `wexcombe-incident` is such an incident. It is left out here because only seven runs are approved.

## Received from

Instance `20261227-published-evaluation-runs`, 2027-01-02: `unattended-stops.md`, entry 17, option A.
