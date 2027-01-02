# Code complete: a synthetic incident with no AWS data

`evidence/larkfield-incident/` is an incident whose only source is an Okta System Log. Its answer key was committed first. The good sample report passes with 100, and the careless one fails with 23.

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | `evaluation/answer-keys/larkfield-incident.json` | AC-8, AC-9 |
| T2 | `evaluation/generate-larkfield-incident.mjs`, `evidence/larkfield-incident/` | AC-1, AC-2, AC-12, AC-17, AC-18 |
| T3 | `evaluation/__tests__/larkfield-incident.test.ts` | AC-3, AC-4, AC-5, AC-6, AC-7, AC-13, AC-19 |
| T4 | `evaluation/samples/larkfield-incident-good.md`, `larkfield-incident-weak.md` | AC-14, AC-15, AC-16 |
| T5 | `README.md`, `docs/ARCHITECTURE.md`, `evaluation/README.md`, `.aidlc/knowledge/` | AC-20, AC-21 |
| T6 | the record below | AC-9, AC-10, AC-11, AC-22, AC-23 |

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

**Cross-check** of the planning documents before the first task: no gaps.

**The log** has 638 records, and 27 of them (4.2 %) are the attacker's. The server loads 575, and counts 63 of unknown types.

## The order of the commits (AC-9)

| Commit | Content |
|---|---|
| `b77e085` | The key, with the list of tasks and the log of decisions. No evidence, generator or sample report |
| `041f080` | The first evidence and the generator |
| `cdf1221` | The sample reports |

`git merge-base --is-ancestor b77e085 041f080` succeeds. On `b77e085` one test fails, `come from the evidence: larkfield-incident`, as the requirements accept.

## Changes to the key after the evidence existed (AC-10)

One, after the code review. `1676499` takes the phrase "not recognized" out of the gap `unknown-event-types`. A report could use it without naming the gap, and could pass the score for gaps by chance, with 83 where 75 is enough. Now such a report gets 50, and a test checks that it fails. Rodrigo chose this on 2027-01-02. No fact in the key changed.

## What did not change (AC-22, AC-23)

`git diff --name-status` against `9d7403f`, where the branch left `main`, has only new files, and changes in `README.md`, `docs/ARCHITECTURE.md` and `evaluation/README.md`. So nothing changed in `tools/`, `catalog/`, `workflow/`, `adapters/`, the scorer, the other bundles, their keys and reports, and the stored answers.

`npm run build` and `npm test` passed on `a19c6f6` with the network blocked by `sandbox-exec`, apart from this computer itself. The tests ran in two parts: 1,018 tests in `evaluation` and 3,688 in `tools/src`. This record is the only thing that was added after that.

`main` has moved on since then. `git merge-tree` finds no conflict with `d182320`. The tests were not run on the merged result.

## Details that the design left open

- **Times have random seconds.** In the first draft, normal sign-ins began on whole minutes and the attack did not, which would have given it away. A test checks this.
- **Normal work has two more things like the attack:** one push that was rejected by mistake, and four people who work from home in the evening. So no event type that a search can show is only in the attack.
- **The attacker's pushes and sign-ins have no record of a sent push or a checked policy.** The key says that exactly one record of an unknown type is the attacker's. The README of the bundle says that a real log can have more.

## Found, and not changed

`docs/product/manual.html` still says that today's evidence is "AWS logs, from exported files", and that a source outside AWS is planned. This has been out of date since the Okta source was added. It says nothing about the bundles, so it is outside AC-20.

## Text for the pull request (AC-10, AC-11)

The release plan in `deployment-record.md` copies this.

> **Merge this with a merge commit, not a squash.** Keep both the commit with the answer key (`b77e085`) and the one with the evidence (`041f080`), in this order. The history is the proof that the answers were written before the evidence.
>
> Adds `evidence/larkfield-incident/`, a synthetic incident whose only source is an Okta System Log. It has an attacker, normal users, failed attempts, an innocent user who looks suspicious, and four visibility gaps. A script writes the evidence, and `npm test` fails when the result differs.
>
> **Changes to the answer key after the evidence existed:** none.
>
> **Before the merge, a person has to read the answer key** (`unattended-stops.md`, entry 4): `evaluation/answer-keys/larkfield-incident.json`, with the story in `evidence/larkfield-incident/README.md` beside it.
>
> One test fails on the commit that has only the key, because it reads the evidence of every key. All tests pass on the last commit.
