# Code complete: gap words that only a statement of the gap earns

A report no longer gets the points for a gap in the three AWS keys unless it has a phrase that says what the logs cannot show. A new test scores a report without gaps for every key. The review added the same for the Wexcombe key, which came from `main` later: its figures are in `design.md`, "What the words do".

**The stricter words also fail many fair reports,** as the figures below show. This was question 1 in `design-questions.md`. Option A is built, and Rodrigo kept it on 2027-01-02 (entry 8 in `unattended-stops.md`).

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | `evaluation/__tests__/answer-keys.test.ts` | AC-9 |
| T2 | the three AWS keys in `evaluation/answer-keys/`, `evaluation/__tests__/gap-words.test.ts` | AC-1 to AC-6, AC-8, AC-9 |
| T3 | `evaluation/README.md`, `evaluation/__tests__/scorer-docs.test.ts` | AC-7 |
| T4 | this record | AC-8, AC-10 |

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

**`aidlc cross-check`** before the first task: no gaps between `requirements.md`, `tasks.md` and `design.md`.

## The made-up texts, with the real scorer

The texts are in `gap-texts.json`. Each was scored by `scoreOutput` from the build, with the keys at `04109aa` and with the keys of this branch, and again after the review changed the words (`code-review F2` to `F5`, `F12`, `F19` and `F24`). Each cell is the number of texts that reach the threshold for gaps. **There is no difference from the figures in `design.md`.**

| Texts | Sample | Demo | Northgate | All, new words | All, old words |
|---|---|---|---|---|---|
| Careless, rounds 1 to 3 | 0 of 22 | 0 of 22 | 0 of 22 | **0 of 66** | 64 of 66 |
| Fair, rounds 1 and 2, used for tuning | 15 of 18 | 17 of 18 | 15 of 18 | 47 of 54 | 54 of 54 |
| Fair, round 3, not used for tuning | 2 of 10 | 4 of 10 | 3 of 10 | **9 of 30** | 27 of 30 |

| Good sample report | Score for gaps | Without "Visibility gaps", new words | The same, old words |
|---|---|---|---|
| `sample-incident-good.md` | 100 | 0 | 83 |
| `northgate-incident-good.md` | 100 | 0 | 0 |

## Checks

- **The new tests fail with the old words.** `gap-words.test.ts` was run before the keys changed: 20 of its 26 cases failed. The other 6 do not depend on the changed words.
- **A new key without a report fails.** A copy of the Northgate key with the name `new-incident` made 2 cases fail, with "new-incident has no report without gaps". The copy was removed.
- **The checksums hide nothing.** The old and the new checksums were both computed from the keys at `04109aa`, and both match. The new ones are in a commit before the keys change.
- **Sample reports (AC-8).** The three good ones score 100 in every dimension, or overall for Larkfield, and the two weak ones fail with 23 overall. `npm run evaluate` was used.
- **Files that had to stay (AC-10).** `git diff main` is empty for `larkfield-incident.json`, `score.ts`, `evidence/` and `evaluation/samples/`, also after the review.
- **Build and all tests:** the build passes. 127 files and 5,037 tests pass, run as two halves at the same time.

## For the review

- "Writing gap words" in the README is a section of its own and not part of "How a technique is found", because a gap is no technique. It also says that older scores for gaps must be scored again before they are compared.
- "Adding a scenario", step 1, said that one test fails while a key has no evidence. Now the test for gap words also fails until the key has its report, so the sentence was corrected.
- `main` had newer commits than this branch. They were merged here in review, at `8e4dd19`.
- `.aidlc/knowledge/modules/source-guide.yaml` is not valid YAML, so `aidlc knowledge` skips it with a warning. It was so before this change and was left alone.
