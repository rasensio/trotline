---
id: item-20261228-launcher-eval
title: "Stop the server launcher from running shell code in USER"
created_at: 2026-12-28
author: Rodrigo Asensio
source: agent
promoted_to: 20261228-launcher-eval
depends_on: []
history:
  - { status: inbox, at: 2026-12-28 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-28 }
  - { status: done, at: 2026-12-28 }
requirements: []
milestone: none
run: autopilot
priority: 3
---
# Stop the server launcher from running shell code in USER

## Executive Summary

- **What it is** — Remove the `eval` from `bin/sec-tools-server.sh`, which runs any shell code found in the `USER` variable when `HOME` is missing.
- **Who benefits** — Everyone who starts the tool server through the launcher.
- **Customer value** — A security tool does not run text from its environment as a command.
- **Revenue** — None. This is upkeep.
- **Cost and risk** — Under an hour. The risk is that the home folder is no longer found in a host that omits `HOME`, so that case needs a test.
- **Recommendation** — Do soon, after the two small documentation items. The severity is low.

## In plain words

When a host starts the server without saying where the home folder is, the launcher works it out from the user name. It does so in a way that would also run a command hidden in that name. This looks the folder up without running anything.

## Problem

`bin/sec-tools-server.sh` runs `eval echo "~${USER}"` when `HOME` is unset or is not a folder. A value of `USER` that contains shell code is executed. Whoever sets it already controls the environment that starts the server, so this crosses no permission boundary, but it is unnecessary.

## Who it's for

People who run the tool server, and reviewers who check it before they adopt it.

## What success looks like

The launcher finds the home folder as it does today, and never executes the content of `USER`.

## Acceptance criteria

- AC-1: `bin/sec-tools-server.sh` contains no `eval`, and no other construct that executes the content of `USER`.
- AC-2: A test starts the launcher with `HOME` unset and a `USER` value that contains shell code which would create a file, and shows that the file is not created.
- AC-3: With `HOME` unset and `USER` set to the current user, the launcher still resolves that user's home folder on macOS and on Linux. A test covers the platform it runs on.
- AC-4: `npm test` passes.

## Out of scope

Changing how the launcher finds Node. Other scripts.

## Received from

Instance `20261227-remove-live-aws`, 2026-12-28: its testing phase reported the line and left it unchanged as out of scope (`unattended-stops.md`, entry 12). Rodrigo approved adding this item on 2026-12-28.
