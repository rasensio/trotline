---
id: item-20261229-home-server-test-runners
title: "Run the tests on runners on the home server"
created_at: 2026-12-29
source: user
promoted_to: null
depends_on: []
history:
  - { status: inbox, at: 2026-12-29 }
  - { status: backlog, at: 2026-12-29 }
requirements: []
milestone: none
run: attended
priority: 36
---
# Run the tests on runners on the home server

## Executive Summary

- **What it is** — Run the project's GitHub Actions checks on one to three runners on Rodrigo's home server.
- **Who benefits** — Maintainers, and the agents that build roadmap items.
- **Customer value** — None directly.
- **Revenue** — None. This is upkeep.
- **Cost and risk** — Hours, with Rodrigo present. The main risk is security: this repository is public, and a runner executes the code of a pull request on the home network.
- **Recommendation** — Do later — the checks on GitHub's machines work today.

## In plain words

Several items are often built at the same time on one laptop, and their tests slow each other down. This moves test runs to a server at home that has room for them, started by GitHub in the same way as today's checks.

## Problem

Full test runs compete for the laptop. At load averages of 30 to 47, correct code failed by time limits (`20261229-tests-on-a-busy-machine`). The checks on GitHub do not have this problem, but they run only for a pull request or for `main`.

## Who it's for

Maintainers, and the agents that build roadmap items.

## What success looks like

Test runs finish on the home server without slowing the laptop, and nobody but the maintainer can get code to run there.

## Acceptance criteria

- AC-1: One to three runners on the home server take jobs of this repository, and the number can be changed.
- AC-2: Code from a fork never runs on the home server. A test pull request from a fork shows it.
- AC-3: Each job starts in a clean, disposable environment without root rights, and cannot reach other devices of the home network or any credential.
- AC-4: When the home server is off, a pull request can still be checked and merged.
- AC-5: A guide says how to add, update and remove a runner.

## Out of scope

Hosting the Trotline service. Changing the tests or their time limits, which is `20261229-tests-on-a-busy-machine`.

## Research

- `.github/workflows/ci.yml` runs one job, "Build and test", on `ubuntu-26.04`, for each pull request and for `main`.
- The repository is public. GitHub's setting for pull requests from forks asks for approval only for first-time contributors, so a returning contributor's code would start without a question.
- Autopilot waits for the check "Build and test" before it merges.

## Open questions

- Do the runners replace GitHub's machines for the check that decides a merge, or add to them?
- Should the agents' own test runs, before a pull request exists, go there too? Those are the runs that slow the laptop, and moving only the pull request check would not help them.
- Which system does the home server run, and are containers or virtual machines available on it?

## Challenge

The checks on GitHub cost nothing for a public repository and took under a minute for the tests. Runners at home add upkeep and a way into the home network. They are worth it only if they also take the agents' own test runs.

## Received from

Rodrigo, 2026-12-29, in answer to where `20261229-tests-on-a-busy-machine` should go.
