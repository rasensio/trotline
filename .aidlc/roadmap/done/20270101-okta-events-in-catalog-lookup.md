---
id: item-20270101-okta-events-in-catalog-lookup
title: "Find the techniques of an Okta event in the form the tool asks for"
created_at: 2027-01-01
source: agent
promoted_to: 20270101-okta-events-in-catalog-lookup
depends_on: []
history:
  - { status: inbox, at: 2027-01-01 }
  - { status: backlog, at: 2027-01-01 }
  - { status: in-progress, at: 2027-01-01 }
  - { status: done, at: 2027-01-02 }
requirements: []
milestone: stage-4
run: autopilot
priority: 34
---
# Find the techniques of an Okta event in the form the tool asks for

## Executive Summary

- **What it is** — Make the technique lookup find an Okta event when the agent asks for it the way the tool describes.
- **Who benefits** — Incident analysts who investigate Okta exports.
- **Customer value** — A known link from an Okta event to an attack technique is not reported as missing.
- **Revenue** — None. This is needed for a fair Stage 4 test.
- **Cost and risk** — Hours. The main risk is changing answers about AWS events.
- **Recommendation** — Do now — the first test incident without AWS data comes next and depends on this lookup.

## In plain words

The agent can ask which attack technique fits an event. The tool tells it to give the service and the event together. That works for Amazon events. For Okta only the event name alone works, and the other form gets the answer that no technique is known. The agent can then miss a link that exists. This makes both forms work.

## Problem

Tried on `main` at `a3a5164` on 2027-01-01, with `lookUpEvent` in `catalog/lookup.ts`:

| `event` | Techniques |
|---|---|
| `user.session.start` | T1078.004, T1110 |
| `Okta:user.session.start` | none, with `noMapping` |
| `user.mfa.factor.reset_all` | T1556.006 |
| `okta:user.mfa.factor.reset_all` | none, with `noMapping` |
| `iam:CreateUser` | T1136.003 |

- The argument is described as "Service and operation of a recorded API call, e.g. signin:ConsoleLogin" (`tools/src/tools.ts:617`). An Okta event is returned with the service `Okta` and the operation `user.session.start`, so an agent that follows the description asks in the form that fails.
- The people's guide says that the event type is given as it is (`docs/ocsf-okta-mapping.md`), but the agent does not get that page.
- `20261227-okta-source` documented this and left it, because its AC-18 allowed no change to a tool description.
- `workflow/README.md:68` still says that the lookup resolves "observed CloudTrail events".

Whether an agent really asks in this form has not been tried.

## Who it's for

Incident analysts who investigate Okta exports.

## What success looks like

An agent that follows the tool description gets the techniques of every linked Okta event.

## Acceptance criteria

- AC-1: For every event in `catalog/packs/okta.json`, `catalog_lookup` gives the same techniques for the event type alone and for `Okta:<event type>`, without regard to letter case.
- AC-2: The description of the argument `event` is true for AWS and for Okta.
- AC-3: Answers about AWS events and the stored reference results do not change.
- AC-4: `docs/ocsf-okta-mapping.md` and `workflow/README.md` say what the lookup does now. The test in `okta-pack.test.ts` that expects `noMapping` for `Okta:user.session.start` is changed with them.

## Out of scope

New links. Advice for the agent on reading Okta logs. Single sign-on events, whose service is the name of the application: `user.authentication.sso` has to be looked up by its type.

## Research

- `catalog/load.ts:52`, `eventKey`, and `catalog/lookup.ts`, `lookUpEvent`: the whole text is compared.
- `20261227-okta-source`, `code-review.md.review.md` F9.
- No open item covers this. `20261227-non-aws-incident` is in the backlog and would use the lookup.

## Challenge

Changing only the description would be cheaper and would leave the lookup as it is. But the agent sees the service and the operation as two fields for every source, and a wrong form gives an answer that looks like a real "no".

No answer given: this was written unattended.

## Received from

Instance `20261227-okta-source`, 2027-01-01: `retrospective.md`, "Review findings", F9.
