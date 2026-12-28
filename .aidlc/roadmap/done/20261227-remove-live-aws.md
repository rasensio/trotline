---
id: item-20261227-remove-live-aws
title: "Remove live AWS access and keep exported AWS logs"
created_at: 2026-12-27
author: Rodrigo Asensio
source: agent
promoted_to: 20261227-remove-live-aws
depends_on: [item-20261227-aws-reference-results, item-20261227-free-root-agent-instructions]
history:
  - { status: inbox, at: 2026-12-27 }
  - { status: backlog, at: 2026-12-27 }
  - { status: in-progress, at: 2026-12-28 }
  - { status: done, at: 2026-12-28 }
requirements: [FND-007]
milestone: stage-0
run: autopilot
priority: 2
---
# Remove live AWS access and keep exported AWS logs

## Executive Summary

- **What it is** — Delete the live AWS backend, its credentials handling and its access guides. Exported AWS log files stay supported.
- **Who benefits** — Maintainers, and security leads who approve what the tool can reach.
- **Customer value** — The tool holds no path into a cloud account, and later work does not carry a backend the project no longer wants.
- **Revenue** — None. The PRD sets no revenue goal; this is needed to deliver Stage 0.
- **Cost and risk** — Hours to a day. The main risk is removing something offline mode also uses.
- **Recommendation** — Do now — every later item is smaller without the live backend.

## In plain words

The tool can connect directly to an Amazon account today. The project no longer wants that. This removes the connection and keeps the ability to read Amazon log files that someone exported.

## Problem

Live AWS is the only live connection, and the project's first live connector will be Elastic instead. Keeping both means converting, testing and securing a backend nobody plans to use.

## Who it's for

Maintainers, and security leads who approve what the tool can reach.

## What success looks like

No code, setting or guide connects to AWS, and both AWS sample incidents give the same results as before.

## Acceptance criteria

- AC-1: `tools/src/backends/aws-readonly.ts` is deleted, `package.json` has no `@aws-sdk` dependency, and a test in `tools/src/__tests__/` fails if any source file imports one.
- AC-2: Setting `SEC_BACKEND=aws` stops the server with a message that live AWS was removed and that exported files still work. A test covers it.
- AC-3: The live AWS options are gone from `adapters/claude-code/start.sh`, and `bin/sec-tools-server.sh` no longer reads AWS configuration or looks for the `aws` command.
- AC-4: `docs/IAM-POLICY.md`, `docs/iam-readonly-policy.json` and `docs/AUTHENTICATION.md` are deleted. No link to them remains, and `README.md`, `docs/ARCHITECTURE.md` and the Claude Code adapter guide describe offline use only.
- AC-5: The Stage 0 reference results still match for both bundles under `evidence/`. Only tests of the live backend are removed; the offline cases in the same test files stay.

## Out of scope

The AWS samples, exported AWS log support and AWS technique links, which all stay. The connector interface and the Elastic connector, which are Stage 5.

## Research

- Requirements FND-007: `docs/product/prd.md`, section 7, Stage 0 and "Applies to every stage". The cross-cutting safety requirements there bind this item too.
- Start from: `tools/src/config.ts`, `tools/src/index.ts`, `tools/src/backends/aws-readonly.ts`, `bin/sec-tools-server.sh`, `adapters/`. Keep `tools/src/time-window.ts`: the offline backend uses it.

## Challenge

This removes a working feature, and until Stage 5 the tool has no live mode at all. That is accepted: the code stays in git history, and the connector interface item reuses its caching and limit behaviour.

## Decisions

- Scope (Rodrigo, 2026-12-27) — remove all live AWS access; keep the samples, exported log support and the AWS mapping pack as one source among several
- Deletions (Rodrigo, 2026-12-27) — the files named in the acceptance criteria are approved for deletion
