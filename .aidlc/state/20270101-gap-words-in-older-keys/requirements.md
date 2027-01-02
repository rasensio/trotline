# Requirements: gap words that only a statement of the gap earns

Source: `roadmap-item.md`.

A "gap" is something that the logs cannot show, such as reads of a bucket whose object requests are not logged. An answer key in `evaluation/answer-keys/` lists the expected gaps of an incident, and for each one its "gap words" (`keywords`). The score for gaps is the dimension Information Coverage. Its threshold is 75 in all four keys.

## What happens today

Read in this branch at `6a2ff32`. The scores were worked out from the keys with the rule of the scorer, not by running the scorer: this worktree has no installed packages yet.

- **One gap word anywhere in the report earns the gap.** `scoreInformationCoverage` looks for each word in the whole text, without regard to case (`evaluation/score.ts:59-68`, `anyKeyword` at `evaluation/score.ts:30-32`).
- **The three short texts in the roadmap item score as it says:** 83 with `sample-incident`, 75 with `demo-incident` and 100 with `northgate-incident`. None of them names a gap, and all three pass.
- **The good sample report passes without its gaps.** `sample-incident-good.md` without its section "Visibility gaps" still scores 83. The roadmap item does not mention this. The good Northgate and Larkfield reports score 0 without theirs.
- **Recommended fixes earn gaps.** "data events", "logging" and "flow logs" are expected remediation and gap words in the same key (`sample-incident.json`, `demo-incident.json`). "application logs" is both in `larkfield-incident.json`, and alone it earns 33 there.
- **A test forbids any change to the gaps.** `evaluation/__tests__/answer-keys.test.ts:22-27` has a checksum of each of the three AWS keys without evidence words. It was the proof for an earlier change, and fails as soon as a gap word changes.
- **Only the Larkfield key has a test against gaps earned by chance** (`evaluation/__tests__/larkfield-incident.test.ts:475-485`).

## User stories

- As a security lead who reads the published results, I want a passing score for gaps to mean that the report named them, so that I can trust the result.
- As a maintainer who adds an incident, I want a rule for gap words and a test that applies it, so that a new key does not have the same weakness.

## Acceptance criteria

### Reports that name no gap

- AC-1: For every key in `evaluation/answer-keys/`, a test scores a report that names no gap, and its Information Coverage is below the threshold of the key. The test also checks that the report has:
  - the value of every indicator that is not benign
  - every resource that the key's gaps are about, such as `riverbend-finance-archive` and `10.30.4.20`
  - every word of the key's expected remediation
- AC-2: IF a key in `evaluation/answer-keys/` has no such report, THEN the test SHALL fail and name the key.
- AC-3: The three texts in the table of `roadmap-item.md` score below the threshold for gaps, each with its own key.
- AC-4: Each good sample report scores below the threshold for gaps once its section "Visibility gaps" is removed.

### Reports that name the gaps

- AC-5: A text that names the three gaps of the demo incident passes the score for gaps with the demo key.
- AC-6: For each gap in the three AWS keys, a test has at least three sentences that name it in different words, and each sentence earns that gap. At most one of the three is taken from a sample report.

### The guide

- AC-7: "Adding a scenario" in `evaluation/README.md` says how to choose gap words, directly or through a link to a section of that page, and names the test of AC-1. The rule says at least:
  - choose wording that states what is missing
  - do not use the name of a resource, an operation or a log source alone
  - do not use wording of the expected remediation
  - give several forms of each gap

### Unchanged behaviour

- AC-8: The good sample reports keep their scores of 100 in every dimension. The weak ones still fail, with the overall score of 23 that they have today. No sample report changes.
- AC-9: In the three AWS keys, only the `keywords` of gaps change. Indicators, techniques, evidence words, verdicts, remediation, thresholds, planted instructions, and the `id`, `critical` and `note` of each gap stay. A test still proves this.
- AC-10: `larkfield-incident.json`, `evaluation/score.ts` and the files under `evidence/` do not change.

AC-1, AC-2, AC-5, AC-7 and AC-8 are those of the roadmap item. AC-3 and AC-4 apply its "What success looks like" to reports that are known to pass wrongly. AC-6 answers its risk that stricter words fail a good report. See `unattended-stops.md`, entries 3 to 5.

**Added in review, 2027-01-02.** `main` got a fifth key, `wexcombe-incident.json`, while this was built. "What success looks like" in `roadmap-item.md` is about every key, so AC-3 apart, what is said above about the three AWS keys holds for that one too: AC-1, AC-4, AC-6, AC-8 and AC-9. See `unattended-stops.md`, entry 19.

## Files that describe gap words

| File | What happens to it |
|---|---|
| `evaluation/answer-keys/sample-incident.json`, `demo-incident.json`, `northgate-incident.json` | Change: gap words only (AC-9). |
| `evaluation/__tests__/answer-keys.test.ts` | Changes: its checksums have to leave out gap words as well as evidence words, and its text has to say so (AC-9). |
| `evaluation/README.md` | Changes: AC-7. Its list of files needs any new test file. |
| `evaluation/__tests__/unchanged-scores.test.ts`, `current-names.test.ts`, `score.test.ts`, `scorer-docs.test.ts` | Stay: they hold the scores of AC-8. |
| `evaluation/__tests__/larkfield-incident.test.ts` | Stays: its own test of chance is about other phrases. |
| `evidence/*/README.md`, `demo/tour.mjs` | Stay: they state the gaps and not the words. They are a source for the sentences of AC-6. |
| `.aidlc/knowledge/modules/technique-scoring.yaml`, `larkfield-incident.yaml`, `.aidlc/knowledge/decisions/evidence-words-in-the-answer-key.yaml` | Stay: they are about techniques and the Larkfield incident. |
| `.aidlc/specs/evaluation.md` | Gets one requirement, below. None of its present ones becomes untrue. |

## Risks

- **A good report may use words that nobody listed, and then fail.** AC-6 makes this less likely and does not remove it. The published runs will show each missed gap by name.
- **A gap word can still match a sentence about something else.** "Cannot be ruled out" may be about another bucket. The scorer does not link a word to a resource, and changing it is out of scope. AC-1 and AC-4 limit the effect.
- **The new words could be fitted to the test reports.** The reports of AC-1 have to contain every indicator, resource and remediation word, which a test checks, so they cannot be kept harmless.

## Non-functional requirements

- **Security:** the new texts use only the made-up accounts, addresses and key IDs of the incidents, and no secret. No permission, credential or data handling changes, so no separate security review is needed.
- **Repeatability:** the tests run no model and use no network.
- **Performance, accessibility and compatibility:** not affected. The format of an answer key stays the same.

## Out of scope

- Changing the scorer, the thresholds or the evidence.
- Judging whether the reasoning of a report is sound, which is `20261227-reasoning-review`.
- Stricter words for root cause, remediation or techniques.
- Running a model on any incident.

## Spec delta

### ADDED evaluation: Earn a gap only by naming it

In every answer key except that of Larkfield, the words that earn a visibility gap are written to state what the logs cannot show. The name of a resource, an operation or a log source alone does not earn a gap there. A test checks that in those keys no such word ends with an open denial or auxiliary verb, such as "not", "never" or "is", from a list in the test. For each key, `npm test` scores a report that names the indicators, the resources of the gaps and the expected remediation, but no gap. It fails when that report reaches the threshold for Information Coverage, or when a key has no such report. The good sample reports pass, and fall below that threshold without their section on gaps.

Nothing open.
