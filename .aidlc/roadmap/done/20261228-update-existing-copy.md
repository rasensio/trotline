---
id: item-20261228-update-existing-copy
title: "Tell people with an existing copy to rebuild it"
created_at: 2026-12-28
source: agent
promoted_to: 20261228-update-existing-copy
depends_on: []
history:
  - { status: inbox, at: 2026-12-28 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-28 }
  - { status: done, at: 2026-12-28 }
requirements: []
milestone: none
run: autopilot
priority: 1
---
# Tell people with an existing copy to rebuild it

## Executive Summary

- **What it is** — Add a short section to `README.md` on updating an existing copy, including what to clean up after the removal of live AWS access.
- **Who benefits** — Anyone who installed the tool before 2026-12-28, above all those who connected it to AWS.
- **Customer value** — They know that the old AWS access stays in place until they rebuild, and how to remove it.
- **Revenue** — None. This is upkeep.
- **Cost and risk** — Under an hour. Only text changes, so the risk is very low.
- **Recommendation** — Do now — until they rebuild, a copy that was set up for AWS can still reach the account.

## In plain words

The tool no longer connects to Amazon accounts, but a copy installed earlier keeps doing so until it is rebuilt. Nothing that users read says this. This adds the update steps to the main guide.

## Problem

The launcher runs whatever was last built in `dist/`. After `git pull` alone, that is the old server, which still connects to AWS when `SEC_BACKEND=aws` is set. The message that refuses live AWS appears only after a rebuild.

The steps are written in `.aidlc/state/20261227-remove-live-aws/deployment-record.md`, "After the merge", which users do not read. They were meant to go in the description of pull request #7, but they are not there. `README.md` explains only a first install.

## Who it's for

People who already have a copy of the repository.

## What success looks like

Someone who reads `README.md` can update an existing copy and knows that the old AWS access stays until they do.

## Acceptance criteria

- AC-1: `README.md` gives the update steps in order: `git pull`, `npm ci`, `npm run clean`, `npm run build`. It says that the old server keeps running until the rebuild.
- AC-2: `README.md` says that a copy set up for AWS before 2026-12-28 can still reach the account until it is rebuilt. It says which settings to remove from the MCP host (the backend, region and profile settings), and that an AWS role, policy, profile or access key made only for this tool can be deleted.
- AC-3: `npm test` passes. `tools/src/__tests__/guides.test.ts` rejects wording such as "live AWS" and the names of the old settings in `README.md`, so the text avoids them or the test allows this one section.

## Out of scope

Making the launcher detect an old build. Changing the description of pull request #7, which a person can still do.

## Received from

Instance `20261227-remove-live-aws`, 2026-12-28. Its review found the gap (`code-review.md.review.md` F5 and F12) and closed it with a step in the release plan. The retrospective found that the step was not carried out.
