# Code complete: a synthetic incident that crosses Okta and AWS

`evidence/wexcombe-incident/` is an incident in which one stolen identity is used in Okta and then in AWS, where it has another name. Its answer key was committed first and requires the link between the two names. The good sample report passes with 100. The same report without the link also scores 100, and fails.

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | `evaluation/links.ts`, `types.ts`, `answer-key.ts`, `passages.ts`, `techniques.ts`, `score.ts`, `__tests__/links.test.ts` | AC-13, AC-14, AC-17 |
| T2 | `evaluation/answer-keys/wexcombe-incident.json` | AC-10, AC-11 |
| T3 | `evaluation/generate-wexcombe-incident.mjs`, `evidence/wexcombe-incident/` | AC-1, AC-6, AC-18, AC-20, AC-21 |
| T4 | `evaluation/__tests__/wexcombe-incident.test.ts` | AC-2 to AC-5, AC-7, AC-8, AC-19, AC-22 |
| T5 | `evaluation/samples/wexcombe-incident-good.md`, `wexcombe-incident-no-link.md` | AC-15, AC-16, AC-17 |
| T6 | `docs/ocsf-okta-mapping.md`, `evaluation/README.md`, `README.md`, `docs/ARCHITECTURE.md`, `.aidlc/knowledge/` | AC-9, AC-23, AC-24 |
| T7 | the record below | AC-11, AC-12, AC-25, AC-26 |

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

**Cross-check** of the planning documents before the first task: no gaps.

**The logs** have 549 records from Okta and 528 from CloudTrail. In each, 8 are the attacker's (1.5 %).

## The order of the commits (AC-11)

| Commit | Content |
|---|---|
| `d8114b1` | The check in the scorer. It names nothing of this incident |
| `9089bdc` | The key, with a tick in the list of tasks. No evidence, generator or sample report |
| `3fe7e6c` | The first evidence and the generator |
| `baaa4cb` | The sample reports |

`git merge-base --is-ancestor` confirms that each is an ancestor of the next. On `9089bdc` the test that reads the evidence of every key fails, as the requirements accept.

## Changes to the key after the evidence existed (AC-12)

One, after the code review: `8416970` adds two ways to state the link, "imogen.tarrant is wx20417" and "AWS session name of imogen.tarrant", because a report that used only these failed although it was right. No fact changed. Rodrigo agreed on 2027-01-02.

The evidence changed twice after its first commit. A random mistyped password of the victim on Monday is gone, to fit the key and the design (`c77448f`). In the review, the first push moved from 18:43:02 to 18:43:41, so that the four are within six minutes as the key says, and the access keys got other made-up IDs (`b895ed2`).

## What did not change (AC-25, AC-26)

`git diff --name-status origin/main...HEAD` has nothing in `tools/`, `catalog/`, `workflow/` or `adapters/`, and nothing of the other four bundles, their keys, sample reports and stored answers.

The scorers of `b029569` and of this branch gave the same result for each of the four other keys with each of the five other sample reports: 20 of 20, apart from the new empty list `missingLinks`.

`npm run build` and `npm test` passed on `a9b570a`, which includes `main` at `6a2ff32`, with the network blocked by `sandbox-exec`, apart from this computer itself. `curl` and `fetch` were tried first under the same block, and failed. The tests ran in two parts at the same time: `new-source.test.ts` with 4 tests, and the other 127 files with 5,182. Only this record and the state of the phase were added after that.

## Details that the design left open

- **A required link has one more field, `evidence`,** which is optional and for people. AC-7 asks that the key names the facts.
- **More words of doubt than the design lists,** such as "probably", "appear to be" and "no" in the next table cell. `links.test.ts` has the sentences.
- **Normal work also has** refused calls, factor checks that do not name the factor, a push rejected by mistake, and new factors. So only `StopLogging` is an event type of the attack alone.

## Found, and not changed

- The prompt says that one search by `actor` covers sign-ins and API calls. That holds only when the sources use the same name. The prompt is not to change here (AC-26), and the gap is recorded in `evaluation/README.md`. `README.md` said the same of `evidence_search`; the review corrected it (`b895ed2`), and a copy in `docs/ocsf-aws-mapping.md` (`c172251`).
- `.aidlc/knowledge/modules/source-guide.yaml`, which came from `main`, is not valid YAML. `aidlc knowledge` skips it with a warning.

## Text for the pull request (AC-12)

The release plan in `deployment-record.md` copies this.

> **Merge this with a merge commit, not a squash.** Keep both the commit with the answer key (`9089bdc`) and the one with the evidence (`3fe7e6c`), in this order. The history is the proof that the answers were written before the evidence.
>
> Adds `evidence/wexcombe-incident/`, a synthetic incident in which one stolen identity is used in Okta and then in AWS. The two logs name the person differently. The scorer can now require that a report links two names, and a report on this incident fails without the link, whatever its scores. Keys without a required link are scored as before.
>
> No tool joins the two names. `docs/ocsf-okta-mapping.md` explains which second search finds the person in AWS, and `evaluation/README.md` records the gap.
>
> **Changes to the answer key after the evidence existed:** one. `8416970` adds two ways to state the link, "imogen.tarrant is wx20417" and "AWS session name of imogen.tarrant", because a report that used only these failed although it was right. No fact changed.
>
> **Before the merge, a person has to read the answer key** (`unattended-stops.md`, entry 5): `evaluation/answer-keys/wexcombe-incident.json`, with the story in `evidence/wexcombe-incident/README.md` beside it.
>
> One test fails on the commit that has only the key, because it reads the evidence of every key. All tests pass on the last commit.
