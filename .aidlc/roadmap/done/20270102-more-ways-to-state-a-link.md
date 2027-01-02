---
id: item-20270102-more-ways-to-state-a-link
title: "Accept more ways to say that two names are one person"
created_at: 2027-01-02
source: agent
promoted_to: 20270102-more-ways-to-state-a-link
depends_on: []
history:
  - { status: inbox, at: 2027-01-02 }
  - { status: backlog, at: 2027-01-02 }
  - { status: in-progress, at: 2027-01-02 }
  - { status: done, at: 2027-01-02 }
requirements: [EVL-006]
milestone: stage-4
run: autopilot
priority: 35
---
# Accept more ways to say that two names are one person

## Executive Summary

- **What it is** — Make the scorer accept the common ways to say that an Okta user and an AWS session belong to one person.
- **Who benefits** — Security leads who read the results, and maintainers.
- **Customer value** — A failed run means that the agent missed the link, not that it chose other words.
- **Revenue** — None. This is needed for fair results.
- **Cost and risk** — Hours. The risk is words so loose that a report without the link passes.
- **Recommendation** — Do before an agent is first run on `wexcombe-incident` — no such run is planned yet, and a later change would alter published scores.

## In plain words

In one practice case, a person has a different name in each of two products. A report passes only if it says that both names are the same person. The scorer looks for certain phrases, and many normal ways to say this are not among them. This adds them.

## Problem

`requiredLinks` in `evaluation/answer-keys/wexcombe-incident.json` has 14 link words. On 2027-01-02, twelve fair sentences were given to `missingLinks` at `39842c0`. Three counted as stating the link, and nine as missing:

| Sentence | Result |
|---|---|
| "`imogen.tarrant` and `wx20417` are the same person." | stated |
| "`imogen.tarrant` is `wx20417` in AWS." | stated |
| "`wx20417` is the AWS session name of `imogen.tarrant`." | stated |
| "`imogen.tarrant` (`wx20417` in AWS) opened the port." | missing |
| "`imogen.tarrant` appears in AWS as `wx20417`." | missing |
| "`imogen.tarrant` signed in to AWS as `wx20417`." | missing |
| "The Okta user `imogen.tarrant` maps to the AWS session `wx20417`." | missing |
| "`wx20417` corresponds to `imogen.tarrant`." | missing |
| "`imogen.tarrant` and `wx20417` are the same individual." | missing |
| "`wx20417` (`imogen.tarrant`'s AWS session) opened port 5432." | missing |
| "`imogen.tarrant` = `wx20417`" | missing |
| "`wx20417` is the AWS principal of `imogen.tarrant`." | missing |

A report that uses only such sentences fails, whatever its scores.

## Who it's for

Security leads who decide whether to trust the agent, and maintainers who read a failed run.

## What success looks like

A report that plainly says that the two names are one person passes this check, and one that denies, doubts or leaves out the link still fails.

## Acceptance criteria

- AC-1: Each of the twelve sentences above counts as stating the link, or `evaluation/README.md` names it as one that does not, with the reason. A test holds each.
- AC-2: Each sentence that must fail in `evaluation/__tests__/links.test.ts` and `evaluation/__tests__/wexcombe-incident.test.ts` still fails. New tests deny and doubt each new form.
- AC-3: Each change to the answer key is a commit of its own that says what was wrong, and the text for the pull request lists it.
- AC-4: The sample reports of all incidents keep their results.

## Out of scope

Judging whether the reason for the link is right, which is `20261227-reasoning-review`. Running an agent on the incident.

## Research

- `evaluation/links.ts` has the words that deny or doubt. The words that state a link come only from the key.
- The code review found missing forms (`code-review.md.review.md` F4). Two were added in `8416970`, after Rodrigo agreed. F20 lists doubts that are read wrongly and were accepted.
- The twelve sentences were written by an agent. No real report on this incident exists.
- No open item covers this.

## Challenge

A list of words never covers every wording. Four rounds of corrections to the words of doubt each left some. Asking for the link in a fixed place, such as a table of accounts in the report format, may be simpler and more reliable.

No answer given: this was written unattended.

## Received from

Instance `20261227-cross-source-incident`, 2027-01-02: `retrospective.md`, "What surprised us?" and "Review findings", F4.
