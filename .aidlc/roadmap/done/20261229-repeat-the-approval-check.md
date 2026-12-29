---
id: item-20261229-repeat-the-approval-check
title: "Say how to check which tools Claude Code approves"
created_at: 2026-12-29
source: agent
promoted_to: 20261229-repeat-the-approval-check
depends_on: []
history:
  - { status: inbox, at: 2026-12-29 }
  - { status: backlog, at: 2026-12-29 }
  - { status: in-progress, at: 2026-12-29 }
  - { status: done, at: 2026-12-29 }
requirements: []
milestone: none
run: autopilot
priority: 42
---
# Say how to check which tools Claude Code approves

## Executive Summary

- **What it is** — Add steps to the adapter guide for checking that Claude Code refuses a tool that is not on our list.
- **Who benefits** — Maintainers who move to a new version of Claude Code.
- **Customer value** — Analysts can keep relying on the promise that an unlisted tool needs their approval.
- **Revenue** — None. This is upkeep.
- **Cost and risk** — Hours. The main risk is that nobody follows the steps when the version changes.
- **Recommendation** — Do later — the check passed on the version that the Docker image uses today.

## In plain words

Our setup tells Claude Code which tools it may use without asking. We checked once that it really refuses a tool that is not on the list. No automatic test can see this, and a new version of Claude Code could behave differently. This writes down how to repeat the check, and when.

## Problem

`npm test` compares the names in `start.sh` with the tools of the server. It uses a stand-in, so it cannot show what Claude Code approves. A normal start does not show it either: with one tool left out of the list, Claude Code still shows all ten and refuses only the call. The steps that do show it are only in the records of `20261227-host-adapters`.

## Who it's for

Maintainers of the Claude Code adapter.

## What success looks like

A maintainer who changes the version of Claude Code finds the check in the guide and can tell from its output whether the list still works.

## Acceptance criteria

- AC-1: `adapters/claude-code/README.md` has steps for two starts on the bundled sample: one with `start.sh` as it is, and one with a copy that lacks one tool. It says what each must show, and that the user's own settings must not allow the tool.
- AC-2: The comment at `CLAUDE_CODE_VERSION` in the `Dockerfile` points to these steps.
- AC-3: The steps were followed once as written, and the record gives the version and both results.

## Out of scope

Running Claude Code in the checks on GitHub. Changing the list of tools or the version.

## Research

- `test-results.md` of `20261227-host-adapters`, "A tool that is not on the list", has the command and both results for version 2.1.358.
- `Dockerfile:34` pins the same version. Outside Docker, users run the version they have installed.
- The two starts need a signed-in Claude Code and cost about 0.07 USD. They send only made-up sample data.
- `20261227-read-only-and-injection-tests` is about read-only tools and hidden instructions, not about approval.

## Challenge

All ten tools are read-only, so a list that stopped working would do little harm today. The steps matter more once a tool exists that should not be approved in advance, so this can wait until then.

No answer given: this was written unattended.

## Received from

Instance `20261227-host-adapters`, 2026-12-29: `code-review.md.review.md` F2, `design.md`, "Risks", and `retrospective.md`, "Review findings".
