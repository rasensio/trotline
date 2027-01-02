---
id: item-20270101-docker-image-in-ci
title: "Build the Docker image in CI"
created_at: 2027-01-01
source: agent
promoted_to: null
depends_on: []
history:
  - { status: inbox, at: 2027-01-01 }
  - { status: hold, at: 2027-01-02, reason: "parked — Rodrigo, 2027-01-02: set aside, not built for now." }
requirements: []
milestone: none
---
# Build the Docker image in CI

## Executive Summary

- **What it is** — Let the checks on GitHub build the demo image and run its tour, for each pull request and for `main`.
- **Who benefits** — People who try the project for the first time, and maintainers.
- **Customer value** — The first command in `README.md` keeps working.
- **Revenue** — None. This is upkeep.
- **Cost and risk** — Hours. The main risk is a check that fails for reasons outside the code, such as a registry that cannot be reached.
- **Recommendation** — Do later — the image builds today, and a test already finds the one cause seen so far.

## In plain words

`README.md` tells new people to start the demo with Docker. No automatic check tries that. A change broke it on 2027-01-01 and every check passed; a reviewer noticed it by reading. This makes the checks try it.

## Problem

- `.github/workflows/ci.yml` runs `npm ci`, `npm run build` and `npm test`. It never builds the image.
- The image compiles with only the files that the `Dockerfile` copies. In `20270101-new-source-fails-tests`, a new test imported `vitest.config.ts`, which is not among them. `npm run build` and all tests passed at `a23cb66`, and `docker build --target build .` failed with TS2307.
- It was corrected before the merge. `tools/src/__tests__/docker-build.test.ts` now finds such an import. It does not find other causes, such as a file that is missing when the demo runs, or one that `.dockerignore` keeps out.

## Who it's for

People who try the demo, and whoever changes the code, the `Dockerfile` or the demo.

## What success looks like

A pull request that breaks the demo image or its tour does not pass the checks.

## Acceptance criteria

- AC-1: For each pull request and for `main`, CI builds the `demo` stage of the `Dockerfile` and runs its tour without a network. A failure of either fails the check.
- AC-2: In a trial, the check fails when a compiled file imports one that the image does not have, and when a file that the tour needs is not copied.
- AC-3: The check needs no secret, has only read access and publishes no image. Each action it uses is pinned to a commit, as in `ci.yml` today.
- AC-4: The record gives the time that the check takes on GitHub.

## Out of scope

The `agent` stage, which installs Claude Code and needs a sign-in to be of use. Publishing an image. Running the tests in the image.

## Research

- `Dockerfile`: the stages `build`, `demo` and `agent`. `compose.yaml` starts the tour with no network and a read-only file system.
- On 2027-01-01, `docker build --target demo .` on `main` at `710c12d` took 7 seconds on a laptop that may have had earlier layers stored. The tour ended with exit code 0 without a terminal.
- Autopilot waits for the check "Build and test" before it merges. A job with another name might not stop a merge.
- `tools/src/__tests__/ci-workflow.test.ts` tests the workflow file.
- `20261229-home-server-test-runners` is about where the checks run, not about what they check.

## Challenge

The image was broken once, for a cause that a test now finds, and never on `main` as far as the records show. Reviews have built it by hand when it mattered. A further check makes each pull request wait longer and can fail when a registry is down. It is worth it if the demo is how most people meet the project.

No answer given: this was written unattended.

## Received from

Instance `20270101-new-source-fails-tests`, 2027-01-01: `retrospective.md`, "What surprised us?".
