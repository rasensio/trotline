---
id: item-20261227-dependency-advisories
title: "Update the two packages with known security advisories"
created_at: 2026-12-27
source: agent
promoted_to: 20261227-dependency-advisories
depends_on: []
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
  - { status: in-progress, at: 2026-12-28 }
  - { status: done, at: 2026-12-28 }
requirements: []
milestone: none
run: autopilot
priority: 1
---
# Update the two packages with known security advisories

## Executive Summary

- **What it is** — Update `vite` and `hono` in `package-lock.json` to versions without the advisories that `npm audit` reports.
- **Who benefits** — Maintainers, and anyone who installs the project.
- **Customer value** — A security audit of the project no longer shows a critical advisory.
- **Revenue** — None. This is upkeep.
- **Cost and risk** — Probably under an hour. The main risk is a newer version that breaks the tests, which the pull request check would show.
- **Recommendation** — Do soon — one advisory is critical and `npm audit` says a fix is available.

## In plain words

Two packages this project installs have publicly known security problems, one of them rated critical. Newer versions fix both. This updates them and confirms that everything still works.

## Problem

`npm audit` reports two advisories on `main`:

- **`vite` 8.3.5, critical:** a development server exposed to the network permits remote code execution (GHSA-p4f5-76q4-ffq7). It is installed through `vitest`, the test runner.
- **`hono` 4.13.21, low:** path confusion from the `Host` header in the AWS Lambda adapters (GHSA-fchq-xxfc-3c5m). It is installed through `@modelcontextprotocol/sdk`.

Whether this project uses the affected parts of either package has not been checked.

## Who it's for

Maintainers, and anyone who installs the project.

## What success looks like

`npm audit` reports neither advisory, and `npm ci`, `npm run build` and `npm test` pass on Node 22.

## Acceptance criteria

- AC-1: `package-lock.json` resolves `vite` and `hono` to versions with neither advisory, and `npm audit` reports neither GHSA-p4f5-76q4-ffq7 nor GHSA-fchq-xxfc-3c5m.
- AC-2: `npm ci`, `npm run build` and `npm test` pass on Node 22, and the pull request check is green.
- AC-3: `package.json` changes only where an existing version range or override would block a fixed version.

## Out of scope

Automatic dependency updates, and adding an audit to the pull request check.

## Received from

Instance `20261227-automated-checks`, 2026-12-27. Its testing phase found both advisories (`test-results.md`, "Dependency audit") and left them because updating packages was outside that item. `npm audit` still reported both during the retrospective.
