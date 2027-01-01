---
id: item-20261227-service-watchdog
title: "Package the service with a watchdog and a stop switch"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: null
depends_on: [item-20261227-run-limits-and-records, item-20261227-critical-paging]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-28 }
requirements: [OPS-001, OPS-002]
milestone: stage-6
run: autopilot
priority: 22
---
# Package the service with a watchdog and a stop switch

## Executive Summary

- **What it is** — Run intake, runner and notifier as one deployable service, notify a person when any part stops, and add one switch that stops unattended runs.
- **Who benefits** — Administrators who operate the service.
- **Customer value** — They learn about a failure from the service, not from a missed incident, and can stop the AI at once.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 6.
- **Cost and risk** — Days. The main risk is a watchdog that fails together with what it watches.
- **Recommendation** — Do now — unattended work needs both before it is trusted.

## In plain words

If the system breaks quietly, people will think all is well. This raises an alarm when any part stops working, and adds one switch to turn off the AI while alarms still get through.

## Problem

A stopped service looks exactly like a quiet day.

## Who it's for

Administrators who operate the service.

## What success looks like

Stopping each part raises a notification by another path, and the switch stops runs immediately.

## Acceptance criteria

- AC-1: A service in `compose.yaml` runs intake, runner and notifier together, and `docs/running-the-service.md` explains setup, upgrade and backup.
- AC-2: Stopping intake, the runner and delivery one at a time in a test raises a notification through a path that does not depend on the stopped part.
- AC-3: One switch stops new runs at once and survives a restart. Alerts are still recorded, and critical pages still go out.
- AC-4: The guide explains how an outside monitor detects that the whole machine is down.

## Out of scope

High availability. Operating the service for users.

## Research

- Requirements OPS-001, OPS-002: `docs/product/prd.md`, section 7, Stage 6 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `compose.yaml`, `Dockerfile`, `demo/entrypoint.sh`. Paths under folders that do not exist yet are created by the items this one depends on.

## Challenge

Nothing on one machine can report that the machine is off. An outside heartbeat is required for that, so the guide must say so plainly.

No answer given: Rodrigo asked for the questions to be answered from the PRD.

## Decisions

- Whole-service failure — a regular heartbeat to an address the administrator sets
