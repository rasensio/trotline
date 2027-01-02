# Code complete: more ways to say that two names are one person

The scorer now accepts the normal ways to say that `imogen.tarrant` and `wx20417` are one person, in both directions. A report that denies or doubts the link, or speaks of a colleague instead, still fails.

## What was built

| Task | Commit | Main files | Criteria |
|---|---|---|---|
| T1 | `9de1a96e` | `evaluation/links.ts`, `evaluation/__tests__/links.test.ts` | AC-5, AC-9, AC-12 |
| T2 | `df5bcf0c` | `evaluation/answer-keys/wexcombe-incident.json` | AC-7, AC-11 |
| T3 | the commit after T2 | `evaluation/__tests__/wexcombe-incident.test.ts` | AC-1 to AC-6, AC-12 |
| T4 | the commit after T3 | `evaluation/README.md`, `.aidlc/knowledge/modules/required-link-check.yaml` | AC-8 |
| T5 | this record | `code-complete.md` | AC-7, AC-9, AC-10 |

**Mode:** one session, because `task_agents` is not set and neither the prompt nor the item names a mode. No separate agent reviewed the tasks.

**Cross-check** of the planning documents before the first task: no gaps.

## Changes to the key (AC-7, AC-11)

One: `df5bcf0c` adds 15 link words. What was wrong: many normal ways to state the link were not in the key, so nine of twelve fair sentences counted as missing.

`git show --stat df5bcf0c` names only the key. The two versions were compared as JSON without `linkWords`: no difference. The 14 old link words are still there, in the same order.

## What did not change (AC-9, AC-10)

- `git diff daa33e94 -- evaluation/__tests__` has no removed line, so every older test sentence is as it was.
- The scorer and keys of `daa33e94` and those of this branch gave the same complete result for each of the 5 keys with each of the 7 sample reports: 35 of 35. For the Wexcombe key, the good report passes with 100, and the one without the link scores 100 and fails.
- With the old `evaluation/links.ts`, 73 of the new tests in `links.test.ts` fail. So they test the change.

`npm run build` and all tests passed before each of the commits of T1 to T4. The last run was in three parts at the same time: `new-source.test.ts` with 4 tests, and the other 128 files with 5,458. Only this record and the state of the phase were added after it.

## One difference from the design

The design says that the scorer searches the clause without the other person for words of denial. It searches the whole clause for them. Otherwise "a different person than `imogen.tarrant`" would hide its own "different", and a sentence that is missing today could count as stated.

## Changed in review

The code review found that close variants of AC-5 passed, such as "Anyone other than `imogen.tarrant` signed in to AWS as `wx20417`" (F2). They were missing on `main`, so the new link words had let them in. `evaluation/links.ts` now also knows plural relations, "anyone", "anybody", "someone else" and "admin" before a name, and keeps the relations in one list. So "the same person's supervisor" and plurals such as "the same person's managers" do not state a link any more either (F12). The design and the counts above describe the code before this. The answer key did not change again.

## Found, and not changed

- `OTHER_PHRASE` in `evaluation/links.ts` also knows "`imogen.tarrant`'s colleague". The new check finds most of the same phrases, but the design leaves this one as it is. Since the review, both use the same list of relations.
- `.aidlc/knowledge/modules/source-guide.yaml` is not valid YAML, and `aidlc knowledge` skips it with a warning. `20261227-cross-source-incident` found this too.

## Text for the pull request (AC-7)

The release plan in `deployment-record.md` copies this.

> **Merge this with a merge commit, not a squash.** The change to the answer key is a commit of its own (`df5bcf0c`), and it has to stay visible.
>
> A report on `wexcombe-incident` passes only if it says that `imogen.tarrant` in Okta and `wx20417` in AWS are one person. Many normal ways to say this counted as missing. They count now, in both directions. A link that is denied, doubted or asked still counts as missing.
>
> The scorer also no longer takes a sentence about another person for the link, such as "A colleague of `imogen.tarrant` is `wx20417` in AWS". This passed before. One cost: a report fails if its only statement of the link names one of the two through a relation, as in "The manager of `imogen.tarrant` confirmed that she and `wx20417` are the same person". `evaluation/README.md` says so.
>
> **Changes to the answer key after the evidence existed:** one. `df5bcf0c` adds 15 link words, because the key did not have the normal wordings. No name, fact or threshold changed.
>
> **A limit to know:** a sentence that only compares something of the two names can now count as the link, such as "The source address of `wx20417` corresponds to `imogen.tarrant`'s sign-in address in Okta". It did not count before (code-review F18). Read a report that passed, too.
>
> Every sample report keeps its result, and no result of an agent on this incident was published.
