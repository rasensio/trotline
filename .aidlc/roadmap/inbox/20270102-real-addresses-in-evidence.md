---
id: item-20270102-real-addresses-in-evidence
title: "Check the AWS sample for real internet addresses"
created_at: 2027-01-02
source: agent
promoted_to: null
depends_on: []
history:
  - { status: inbox, at: 2027-01-02 }
requirements: []
milestone: none
---
# Check the AWS sample for real internet addresses

## Executive Summary

- **What it is** — Decide what to do with internet addresses in the AWS sample that are not reserved for examples, and correct the page that says there are none.
- **Who benefits** — Anyone whose address may be in the sample, and the project owner.
- **Customer value** — The repository does not tie a possibly real home connection to an attack story, and its statement about the data is true.
- **Revenue** — None.
- **Cost and risk** — Hours to a day. Replacing addresses changes stored tool answers and published reports.
- **Recommendation** — Decide soon — the repository is public, and the next runs will repeat the address in new reports.

## In plain words

The AWS practice case says that all its internet addresses are placeholders. They are not. One looks like somebody's home connection, with provider and city. Nobody knows whether it belongs to a real person. This decides whether to replace it, and makes the description true.

## Problem

`evidence/sample-incident/README.md` says: "All account IDs, access keys, and IP addresses in the bundle are placeholders or reserved documentation values." Counted on 2027-01-02, the data files of this bundle have 302 different public addresses outside the reserved ranges: 210 in the DNS log, 111 in the flow logs, 5 in the findings and 2 in the log of S3 access (some are in several files). The other four bundles have none.

Most are in the DNS log and the flow logs. One is different: the findings give it a consumer provider, a city and coordinates. It is the address in `code-review.md.review.md` F2 of the instance below. The three published AWS reports repeat it, and call it the operator's workstation.

The bundle came with the original project, and its README calls it "scrubbed". That can mean that it began as a real recording. `evaluation/README.md` says "All three incidents are made up", which nobody has confirmed for this one.

## Who it's for

The project owner, and anyone whose address may be in the sample.

## What success looks like

No address in the sample can point to a private person, and every statement about the origin of the data is true or says what is unknown.

## Acceptance criteria

- AC-1: A person has decided what happens to the address of F2: replace it, or keep it with a reason.
- AC-2: If it is replaced, the evidence, the stored answers in `evaluation/reference-results/` and the three reports have the same reserved address. Provider, city and coordinates are replaced too. `evaluation/runs/README.md` names the replacement, and the scores stay the same.
- AC-3: A new test, `evaluation/__tests__/evidence-addresses.test.ts`, fails for a public address in any bundle that is neither reserved for examples nor in a list with a reason.
- AC-4: The README of the bundle and `evaluation/README.md` say what is known about the origin of the data.

## Out of scope

Rewriting the Git history. The other values of the incident.

## Research

- The address is in 31 files of the repository, 19 of them in `evaluation/reference-results/`. A change to those needs Rodrigo's approval.
- `evaluation/record-run.ts` refuses a run when the evidence differs from the commit that it names, so this should be done before the next runs or after them, not between them.

## Challenge

The address has been public for a month here, and came from a public project, so replacing it removes it from the current files only. It stays in the history, which only a rewrite could change.

No answer given: this was written unattended.

## Received from

Instance `20261227-published-evaluation-runs`, 2027-01-02: `code-review.md.review.md`, F2, and `retrospective.md`, "What surprised us?".
