---
id: item-20261229-name-for-change-guidance
title: "Give the guidance on changing a feature a name that fits"
created_at: 2026-12-29
source: agent
promoted_to: 20261229-name-for-change-guidance
depends_on: []
history:
  - { status: inbox, at: 2026-12-29 }
  - { status: backlog, at: 2027-01-01 }
  - { status: in-progress, at: 2027-01-01 }
  - { status: done, at: 2027-01-01 }
requirements: []
milestone: none
run: autopilot
priority: 36
---
# Give the guidance on changing a feature a name that fits

## Executive Summary

- **What it is** — Rename the page `removing-a-feature.md`, so that its name also covers a changed feature.
- **Who benefits** — Maintainers, and the people who read the guides.
- **Customer value** — Fewer guides that describe how a feature worked before.
- **Revenue** — None. This is upkeep.
- **Cost and risk** — Under an hour. Older records keep the old name, and the new name may not help.
- **Recommendation** — Do later — first see whether the next items read the page under its present name.

## In plain words

Agents are told to read a set of pages when they start a phase. In practice they leave some out. One page says how to change a feature without leaving outdated text behind, but its name speaks only of removing one. An agent that changes a feature may skip it for that reason. This gives it a better name.

## Problem

`20261229-read-change-guidance-early` made the page always-read. The always-read rule is not followed for every page. Of 31 earlier items with one session per phase, this many requirements sessions had text of these always-read pages in their transcripts:

| Page | Sessions, of 31 |
|---|---|
| `secure-defaults.md` | 31 |
| `lessons-digest.md` | 31 |
| `api-conventions.md` | 7 |
| `accessibility.md` | 3 |

The requirements skill names the first page, and the rule names the second. Nothing names the other two there except the index, and the same is true of `removing-a-feature.md`. Its list of files is needed in exactly this phase.

That agents choose by the name of a page is likely, but not shown.

## Who it's for

Maintainers, and the agents that build roadmap items.

## What success looks like

The name of the page in the index says that it is about changing a feature as well as removing one, and nothing in use points to the old name.

## Acceptance criteria

- AC-1: Before the rename, the requirements sessions of at least three items that started after 2026-12-29 and change a feature are checked. If all of them read the page, nothing is renamed and the item closes with that result.
- AC-2: The file, its `name`, and its entry in `.aidlc/guidance/index.yaml` have a name that covers changing and removing.
- AC-3: `tools/src/__tests__/guidance.test.ts` and the entries in `.aidlc/knowledge/` use the new name.
- AC-4: The instructions on the page do not change.

## Out of scope

The always-read rule and the phase skills: `aidlc update` overwrites them. The names of other pages. `lessons.md`, finished instances and finished roadmap items, which record the old name.

## Research

- `.aidlc/resources/rules/always-read.md`: a phase reads every page in the index without `on_demand: true`.
- `.aidlc/skills/aidlc-requirements.md:116` names only `secure-defaults.md`.
- `always_pointer: true` in the index does not help. In a copy of the project, `aidlc update` added no mention of the page to any skill.
- Another way is a line in `AGENTS.md` or `CLAUDE.md` that names the page. `20261229-read-change-guidance-early` rejected the first, because an agent would still have to decide to open the page. The numbers above show that this is also true now.
- No open item covers this.

## Challenge

A line that tells agents to read the page may work better than a new name: the two pages that are named in the skill or in the rule were read in all 31 sessions. The rename also breaks the paths in the tags of older lessons.

No answer given: this was written unattended.

## Received from

Instance `20261229-read-change-guidance-early`, 2026-12-29: `retrospective.md`, "What surprised us?".
