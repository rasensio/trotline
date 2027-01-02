---
id: item-20270102-link-in-a-fixed-place
title: "Ask for the link between two names in a fixed place of the report"
created_at: 2027-01-02
source: agent
promoted_to: null
depends_on: [item-20270102-two-names-in-the-prompt]
history:
  - { status: inbox, at: 2027-01-02 }
requirements: [EVL-006]
milestone: stage-4
---
# Ask for the link between two names in a fixed place of the report

## Executive Summary

- **What it is** — Let the report say in one fixed table which names belong to one person, and let the scorer read that table.
- **Who benefits** — Security leads who read the results, and analysts who read a report.
- **Customer value** — A pass or a failure says whether the agent found the link, and not which words it chose.
- **Revenue** — None. This is needed for fair results.
- **Cost and risk** — A day or two. The agent's instructions change, so results from before and after cannot be compared.
- **Recommendation** — Do before an agent is first run on `wexcombe-incident` — no such run is planned yet. Do not do it between runs that are compared.

## In plain words

In one practice case, a person has a different name in each of two products. A report passes only if it says that both names are the same person. The scorer looks for listed phrases. The list was just doubled, and most other normal phrases still fail, while a sentence that only compares two addresses passes. A fixed table in the report would make this clear for people and for the scorer.

## Problem

`20270102-more-ways-to-state-a-link` added 15 link words to the 14 in `evaluation/answer-keys/wexcombe-incident.json`. On 2027-01-02, other sentences were given to `missingLinks` at `1bbdf7bb`.

**Fair sentences still fail.** Of 18 new ones, 3 counted as stated. The same 3 count with the 14 old words alone. Among the 15 that are missing:

- "`imogen.tarrant` is known in AWS as `wx20417`."
- "`imogen.tarrant` (AWS session `wx20417`) opened the port."
- "`imogen.tarrant`, who appears in AWS as `wx20417`, opened the port."
- "`wx20417` is the AWS username of `imogen.tarrant`."

**A comparison passes.** "The source address of `wx20417` corresponds to `imogen.tarrant`'s sign-in address in Okta." counts as stated, and did not before. Added to `evaluation/samples/wexcombe-incident-no-link.md`, which fails, it makes the report pass with 100.

## Who it's for

Security leads who decide whether to trust the agent, and maintainers who read a failed run.

## What success looks like

A report that links the two names in the fixed place passes, in whatever words the rest is written. A report that leaves the link out, denies it, or only compares addresses fails.

## Acceptance criteria

- AC-1: A format in `workflow/schemas/` has a place for the names of one person in each source, with the evidence and how sure it is. It names no person or other indicator of a practice incident.
- AC-2: `evaluation/links.ts` accepts a link that stands in this place, and not one that is marked there as unconfirmed or ruled out. `evaluation/README.md` says whether sentences elsewhere still count.
- AC-3: A test in `evaluation/__tests__/wexcombe-incident.test.ts` adds the comparison above to the sample report without the link, and the report still fails.
- AC-4: A test in `evaluation/__tests__/links.test.ts` passes the link in the fixed place together with sentences that no link word matches.
- AC-5: The result of each sample report in `evaluation/samples/` stays the same. A sample that needs the new table gets it in a commit of its own.

## Out of scope

A tool that matches identities between products. Judging whether the reason is right, which is `20261227-reasoning-review`. Running an agent.

## Research

- The 18 sentences were written by an agent that knew the list, so 3 of 18 is no measure of real reports. No real report on this incident exists.
- The comparison is an accepted risk of the code review (`code-review.md.review.md` F18). `evaluation/README.md` does not name it.
- `20270102-more-ways-to-state-a-link` named a fixed place as an alternative and left it out of scope, because it changes the report format and the prompt.
- `workflow/schemas/indicator-matrix.md` already has a row for each account. `adapters/claude-code/compose-prompt.sh` builds the prompt from these files.
- `20270102-two-names-in-the-prompt` tells the agent to look for a second name, but not where to write it. A person can add this to it instead.

## Challenge

A table with a place for a second name tells the agent that there may be one. Then the incident no longer shows whether it thinks of this by itself. Keeping the sentences and reading each report by hand costs nothing until somebody runs the incident.

No answer given: this was written unattended.

## Received from

Instance `20270102-more-ways-to-state-a-link`, 2027-01-02: `retrospective.md`, "What surprised us?" and "Review findings", F18.
