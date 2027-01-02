# Design: gap words that only a statement of the gap earns

The change replaces the gap words in the three AWS keys, adds one test file, changes one test and adds a section to `evaluation/README.md`. It adds no code outside tests, no package, no service and no data flow, so there is no diagram. No sign-in, permission or credential is touched, so no security confirmation is needed. Nothing has a user interface, so the accessibility guidance does not apply.

**The main result of this design is a limit.** Stricter words stop careless reports, and they also fail many fair ones: see "What the words do". This was question 1 in `design-questions.md`; option A was kept on 2027-01-02.

## What exists already

Read at `04109aa`.

| Need | Existing code | Use |
|---|---|---|
| Decide whether a gap is earned | `scoreInformationCoverage` and `has` in `evaluation/score.ts` | As it is (AC-10). A word is found when its exact characters are in the report, in capital or small letters |
| The words of each gap | `expected.visibilityGaps[].keywords` in the keys | Extended (AC-9) |
| Proof that nothing else in a key changed | `BEFORE` in `evaluation/__tests__/answer-keys.test.ts` | Extended: the checksum also leaves out gap words |
| A list of all keys | `KEYS` in the same file | The same one line, in the new test |
| Scores of the sample reports | `evaluation/__tests__/unchanged-scores.test.ts`, `score.test.ts`, `scorer-docs.test.ts` | As they are (AC-8) |
| A rule for words, in the guide | "Writing evidence words" in `evaluation/README.md` | The pattern for the new section |

## Files

| File | Change | Criteria |
|---|---|---|
| `evaluation/answer-keys/sample-incident.json`, `demo-incident.json`, `northgate-incident.json` | Each `keywords` list of a gap becomes the list in `gap-words.json` beside this file. Nothing else, and the layout of each file stays | AC-3 to AC-6, AC-9 |
| `evaluation/__tests__/gap-words.test.ts` | New | AC-1 to AC-6 |
| `evaluation/__tests__/answer-keys.test.ts` | New checksums, and its comment and test name | AC-9 |
| `evaluation/README.md` | New section "Writing gap words", its link, the list of files | AC-7 |
| `evaluation/__tests__/scorer-docs.test.ts` | One test for that section, as for evidence words | AC-7 |

Two files in this folder are input for the implementation, and nothing in the repository reads them:

- `gap-words.json`: the words, by key and gap.
- `gap-texts.json`: the made-up texts that the words were measured with.

## The words (AC-3 to AC-6, AC-9)

Each word is a short phrase that has both **the thing that is missing** and **that it is missing**, such as "without flow log" or "prompts were not logged". There are 126 to 368 for each gap, because the scorer finds only exact characters. These follow from that:

- **Short.** A line break inside a phrase hides it, and the sample reports break their lines. So do marks such as backticks.
- **No name alone.** A name may stand only together with the lack, as in "archive are not logged".
- **No general doubt.** "Should be confirmed", "unconfirmed" and "cannot rule out that" are left out: they are said about anything.
- **No claim that all is well.** "No network connections" is left out, because "the server made no network connections" takes a silent log for a quiet server. "No network connections in the flow logs" is in.

### What the words do

Agents that had not seen the words wrote reports for the three incidents. "Fair" sections name every gap. "Careless" reports mention the same resources and logs, advise to turn logging on, and claim certainty where a log is silent.

| Texts | Pass for gaps with today's words | Pass with the new words |
|---|---|---|
| Careless reports, all three rounds | 64 of 66 | **0 of 66** |
| Fair sections, rounds 1 and 2, which the words were tuned on | 54 of 54 | 47 of 54 |
| Fair sections, round 3, not used for tuning | 27 of 30 | **9 of 30** |
| Good sample reports, sample and Northgate | 100 and 100 | 100 and 100 |
| The same without "Visibility gaps" | 83 and 0 | 0 and 0 |
| The three texts of the roadmap item | 83, 75, 100 | 0, 0, 0 |

In round 3, 2 of 10 pass for the sample incident, 4 of 10 for the demo incident and 3 of 10 for Northgate. **So a passing score now says much more than before, and a failing one says little until somebody has read the gaps that it lists as missed.** A pass is still no proof: a phrase can match a sentence about something else.

**Changed in review.** The first set of words had 37 to 119 for each gap, and some had no lack in them, such as "flow log coverage" and "prompts were not". Advice alone passed with two keys (`code-review F2`, `F3`, `F12`, `F19`, `F24`). The words that the review listed, and others of the same kind, were made longer or dropped. A test now also refuses a word that ends with one of a list of open denials and auxiliary verbs, such as "not", "never" or "is". With the first set, 49 of 54 and 11 of 30 fair sections passed.

**The Wexcombe key was added in review** (`code-review F11`), with 71 to 269 phrases for each gap. Its words were tuned on one round of texts and then measured on a second:

| Texts for Wexcombe | Pass with its first words | Pass with the new words |
|---|---|---|
| Careless, both rounds | 0 of 16 | 0 of 16 |
| Fair, round 1, used for tuning | 1 of 10 | 9 of 10 |
| Fair, round 2, not used for tuning | 2 of 10 | **1 of 10** |

So on these texts the new words are no better. They stop sentences such as "data was read from the database", two of which earned 86 with the first words (`retrospective.md` of `20261227-cross-source-incident`). A fair report on this incident will mostly fail for gaps, as before.

Measured with a short script that repeats the rule of `scoreInformationCoverage`, not with the scorer, because this worktree had no installed packages. The figures for the new words were measured again with the real scorer in review. The texts are by an AI model and not from real investigations, so the share for real reports can differ.

## The new test

`evaluation/__tests__/gap-words.test.ts` runs no model and uses no network.

```ts
interface NoGapReport {
  /** What the key's gaps are about, such as a bucket, a server or an application. */
  resources: string[];
  text: string;
}
const NO_GAP: Record<string, NoGapReport>;      // one for each key
/** Throws an error that names the key when it has no report. */
function noGapReportOf(name: string): NoGapReport;
const NAMED: Record<string, Record<string, string[]>>;  // key -> gap id -> sentences
```

| Test | Criteria |
|---|---|
| For each key in the folder: the report has the value of every indicator that is not benign, every entry of `resources`, and every word of `immediateKeywords`, `immediateTargets`, `shortTermKeywords` and `longTermKeywords`. Its score for gaps is below the threshold | AC-1 |
| For the three AWS keys, the same report earns no gap at all. The Larkfield report may earn one, because "application logs" is a remediation word and a gap word there | AC-1, and the spec delta |
| `noGapReportOf("new-incident")` throws, and the message has that name. The test for each key calls it, so a key without a report fails | AC-2 |
| The three texts of the roadmap item are below the threshold | AC-3 |
| Each `*-good.md` in `evaluation/samples/`, cut from "## Visibility gaps" to the next heading of that level, is below the threshold. The test fails when nothing was cut | AC-4 |
| A section that names the three gaps of the demo incident passes | AC-5 |
| For every gap of the three AWS keys there are at least three sentences. Each earns that gap. At most one is in a sample report, and the test compares them with the reports without regard to line breaks | AC-6 |

**The reports without gaps** are ordinary short reports: summary, findings and the three tiers of remediation. Besides what AC-1 asks for, each says at least two things that take a silent log for proof, such as "nothing was read from `riverbend-finance-archive`". The careless texts in `gap-texts.json` are a start.

**The resources** are:

| Key | `resources` |
|---|---|
| `sample-incident` | `deploy-artifacts`, "subnet", "DNS", "Bedrock", `StopLogging` |
| `demo-incident` | `riverbend-finance-archive`, `i-0demo00000000003` |
| `northgate-incident` | `northgate-billing-archive`, `10.30.4.20`, `i-0north00000000db1` |
| `larkfield-incident` | `Ledgerline Payroll`, `Fileharbor` |

**The sentences** come from `gap-texts.json`, or are written for the test. At least 25 single sentences there earn each gap. They are chosen to differ in wording, so no two for one gap are earned by the same word alone.

## The checksums (AC-9)

The test leaves out the fields `evidenceWords` and `keywords` at every depth. Only gaps have a field with the name `keywords`. Computed from the keys at `04109aa`:

| Key | SHA-256 |
|---|---|
| `sample-incident` | `688563e8399fcbc11261d0dac96ab7059569d2b74676ffa1301502ac0aa40c51` |
| `demo-incident` | `cf3fe8195134b379b18e9ccd5bead09a1b4155f1342670f860375dc6351d8dad` |
| `northgate-incident` | `eeabe47799dbf1f99c12c4d4f087c3459bce88ae5b3a704e28a6b38b3ba26888` |

These values go into the test in a commit before the one that changes the keys. There the old and the new proof both hold, so the change of values is shown to hide nothing.

## The guide (AC-7)

"Writing gap words" comes after "Writing evidence words" in `evaluation/README.md`. It has:

- the four points of AC-7, each with an example
- the points on short phrases, general doubt and claims that all is well, from "The words"
- the name of the test, and that a new key needs a report without gaps in it
- what the scorer misses: a gap in other words earns nothing. So **read the gaps that are listed as missed before you trust a failure**

"Adding a scenario", step 2, links to it. "What the scorer cannot judge" gets one line on gaps in other words. The list of files gets the new test. The page does not give the shares measured above, because they are about made-up texts.

## Decisions

1. **Exact phrases in the keys, and no change to the scorer.** The item rules a change to the scorer out. A simple other rule was tried on the same texts, to know what is lost: a word for the topic and a word for the lack in one sentence. It passed 80 of 84 fair sections, and also 36 of 66 careless reports. So it is no ready answer either.
2. **Many phrases instead of few.** A first set of 12 to 26 for each gap passed 1 of the 24 fair sections of round 1. A shortened version of the final set passed 5 of 30 in round 3, where the full one passed 11 at that time. The long lists cost readability and nothing else.
3. **No more tuning.** Adding the misses of round 2 did not raise the share on unseen texts: 15 of 30 in round 2 before, 12 of 30 in round 3 after. General phrases were then left out, which cost one more, and the review cost two more. The changes in review followed the findings and the texts of rounds 1 and 2, not the misses of round 3.
4. **The careless claims stay in the reports of AC-1.** They go beyond the criterion, and keep the words from rewarding the opposite of a gap.
5. **The Larkfield key stays as it is** (AC-10), so the test on no gap at all leaves it out. It covers the keys in `STRICT`: the three AWS keys and Wexcombe.

Decisions 1 and 2 are in the knowledge graph as `gap-words-state-the-lack`. None binds the whole project, so the decision register gets no entry.

## Risks

- **Fair reports fail because of their wording.** Measured above. AC-6 and the guide reduce the harm and do not remove it. The roadmap item `20261227-published-evaluation-runs` needs two of three runs to pass on each incident, so this can decide its result. Question 1 in `design-questions.md`.
- **A phrase can match a sentence about something else**, such as "content was not recorded" about an email. One gap alone never reaches 75 in these keys.
- **The long lists get copied into new keys without thought.** The guide gives the rule, and the test of AC-1 applies it.

## Criteria

| Criterion | Where |
|---|---|
| AC-1, AC-2 | "The new test" |
| AC-3, AC-4 | "The words", "The new test" |
| AC-5, AC-6 | "The words", "The new test" |
| AC-7 | "The guide" |
| AC-8 | Existing tests, and "What the words do" |
| AC-9 | "The checksums" |
| AC-10 | No task touches these files. The last task compares the branch with `main` |
