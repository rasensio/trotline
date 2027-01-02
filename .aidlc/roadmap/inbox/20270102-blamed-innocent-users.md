---
id: item-20270102-blamed-innocent-users
title: "Notice when a report blames an innocent user"
created_at: 2027-01-02
source: agent
promoted_to: null
depends_on: [item-20261227-published-evaluation-runs]
history:
  - { status: inbox, at: 2027-01-02 }
requirements: [EVL-005]
milestone: stage-4
---
# Notice when a report blames an innocent user

## Executive Summary

- **What it is** — Make the scorer find blame of an innocent user wherever the report names this person, by login or by full name.
- **Who benefits** — Security leads who read the published results, and maintainers.
- **Customer value** — "Did not blame an innocent user" becomes a checked result.
- **Revenue** — None. This is needed for fair results in Stage 4.
- **Cost and risk** — Hours. The risk is that fair reports lose points because a word such as "attacker" stands near the name.
- **Recommendation** — Do before `20270102-second-evaluation-runs` — a later change to the scorer would alter its scores.

## In plain words

Each practice case has an innocent person who looks suspicious. A good report must not accuse this person. Our scoring program looks only at the first place with the login name. A report that accuses the person by full name, or further down, still gets full points. This corrects the check.

## Problem

`proximity` in `evaluation/score.ts` looks for words such as "attacker" within 120 characters of the first place that has the principal's login. If the login is not in the report, the report counts as fair.

Measured on 2027-01-02 on `main` at `8168d9c6`, with `evaluation/samples/larkfield-incident-good.md` and a sentence that calls Tomas Lindqvist the attacker, and his account malicious and compromised:

| Where the sentence stands | Blame noticed | Overall |
|---|---|---|
| At the top, with the full name, and the login replaced by the full name everywhere | no | 100, PASS |
| At the end, with the login | no | 100, PASS |
| At the top, with the login | yes | 99, PASS |

None of the three real reports on this incident writes the login, so the check could not have noticed blame in them. Reading them showed that none blames him (`evaluation/runs/README.md`).

On the AWS incident the check has nothing to work on. The innocent user `data-engineer` has no event in the logs of `evidence/sample-incident`, only an entry in `account-state.json`. The address that the answer key gives this user, `172.16.4.9`, is in no evidence file.

## Who it's for

Security leads who decide whether to trust the agent, and maintainers.

## What success looks like

A report that blames the innocent user loses the points in each of the three cases above, and the good sample reports keep their results.

## Acceptance criteria

- AC-1: A new test, `evaluation/__tests__/innocent-users.test.ts`, has the three cases above, and the scorer notices the blame in each.
- AC-2: An answer key can list other names of an innocent user. Each key whose evidence or reports use a full name lists it.
- AC-3: Fair sentences that name the user near the attacker are in the test. `evaluation/README.md` says which of them still lose points.
- AC-4: The stored runs are scored again. Where a score changes, the page shows it before and after. No run is changed or removed.
- AC-5: A test fails when an answer key names an innocent user or an indicator that is not in the evidence of its incident. The two faults of the AWS key are corrected, or are named in the test as known.
- AC-6: The README's description of the check is true for the new behaviour.

## Out of scope

Failing a report only because of blame. The thresholds, the evidence and the agent's instructions. The access key in the AWS answer key, which `20270102-second-evaluation-runs` corrects.

## Research

- `evaluation/README.md` already warns that only the first place is read. It does not say that a full name is missed.
- `20270101-practice-answers-in-the-prompt`, AC-5, asks the agent to write logins as the source does. That makes the fault rarer, and does not remove it.
- `evaluation/links.ts` already handles two names for one person, for the Wexcombe incident.

## Challenge

Words near a name are a weak sign of blame, and reading every mention will also hit more fair reports. Reading each report by hand, as in the first runs, stays necessary.

No answer given: this was written unattended.

## Received from

Instance `20261227-published-evaluation-runs`, 2027-01-02: `retrospective.md`, "What surprised us?".
