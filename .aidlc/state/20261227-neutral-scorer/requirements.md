# Requirements: a vendor-neutral scorer that is harder to fool

Source: `roadmap-item.md` (PRD requirements EVL-003 and EVL-004, `docs/product/prd.md:240-241`).

The scorer compares an agent's report with the answer key of an incident. This change does three things:

1. A technique earns its points only when the report names it by ID and gives its evidence in the same place.
2. A ruled-out technique also needs the wording that rules it out in that place.
3. `evaluation/score.ts` names no vendor. A new incident needs only a new answer key.

## What happens today

Read in this branch at `efc2ed3`, which is `origin/main`. The scores were measured with that code.

- **A tactic name is enough.** A technique counts when the report contains its ID or its tactic name anywhere (`evaluation/score.ts:99`). The good sample report with every technique ID removed still gets 100 of 100.
- **A ruled-out technique is hardly checked.** The ID or tactic can be anywhere, and so can one of six words such as "denied" or "failed" (`evaluation/score.ts:88-90`).
- **IDs are compared as parts of text.** `T1087.004` therefore also counts as `T1087`, which the sample key expects separately, as ruled out.
- **A replaced ID earns nothing by itself.** The good sample report with `T1562.008` and without the tactic name gets 96 in Analytical Accuracy, not 100. ATT&CK replaced this ID with `T1685.002`, and the catalog knows that (`catalog/lookup.ts`, `currentTechnique`).
- **Three of the four secret patterns are for AWS** (`evaluation/score.ts:152-159`). Nothing else in the file names a vendor.
- **Thresholds and expected gaps already come only from the key** (`evaluation/score.ts:55-65`). So do the technique IDs. The key describes the evidence of a technique in a sentence for people, which the scorer does not read, and three techniques of the sample key have none.
- **Scores today:**

| Report | Coverage | Accuracy | Communication | Depth | Overall |
|---|---|---|---|---|---|
| `sample-incident-good.md` | 100 | 100 | 100 | 100 | 100, pass |
| `sample-incident-weak.md` | 0 | 11 | 67 | 13 | 23, fail |
| `northgate-incident-good.md` | 100 | 100 | 100 | 100 | 100, pass |

## User stories

- As a maintainer, I want a technique to count only with its ID and its evidence, so that a passing score means the report found the right things.
- As a security lead, I want a vague report to lose points, so that I can rely on a pass.
- As a maintainer, I want to add an incident of any vendor by writing only an answer key, so that the scorer is the same for all of them.

## Terms

- **Passage:** one table row, one list item with its continuation lines, or one paragraph. When a paragraph names more than one technique ID, each sentence is a passage of its own.
- **Evidence words:** words in the answer key, for each technique, that show its evidence, such as an operation, a resource or an address. One of them is enough. Letter case does not matter.
- **Names a technique:** the passage has the expected ID as a whole ID, an ID that the catalog replaces with it, or a sub-technique of it. A parent of the expected ID does not count.

## Acceptance criteria

### Techniques

- AC-1: WHEN one passage names an expected technique and has one of its evidence words, THE SYSTEM SHALL give the points of that technique.
- AC-2: IF a report has the tactic name, such as "Persistence", but no passage that names the technique, THEN THE SYSTEM SHALL give no points for that technique, also when its evidence words are in the report.
- AC-3: IF a report names the technique but has none of its evidence words in the same passage, THEN THE SYSTEM SHALL give no points for that technique.
- AC-4: WHEN a report gives a revoked ID that the catalog replaces, THE SYSTEM SHALL treat it as the replacement. The good sample report with `T1562.008` in place of `T1685.002` gets the same score as with `T1685.002`.
- AC-5: WHEN a report gives a sub-technique of an expected technique, such as `T1110.001` for `T1110`, THE SYSTEM SHALL count it, with the evidence words as in AC-1. `T1078` does not count for `T1078.004`, and an ID inside a longer word or number does not count.
- AC-6: IF the good sample report has every technique ID removed and is otherwise the same, THEN THE SYSTEM SHALL fail it in Analytical Accuracy.

### Ruled-out techniques

- AC-7: WHEN the key expects a technique as `RULED OUT`, THE SYSTEM SHALL give its points only when one passage names it, has one of its evidence words and has wording that rules it out.
- AC-8: IF the wording that rules out is only in another passage, such as the row of another technique, THEN THE SYSTEM SHALL give no points for the ruled-out technique.

### Any vendor

- AC-9: `evaluation/score.ts` contains no name of a vendor or of a vendor's product, in code or comments. A test checks it against a list with at least the names of AWS, Microsoft, Google, Okta, GitHub and Slack and the AWS services that the bundles use.
- AC-10: WHEN a key for an incident of an invented vendor is scored, THE SYSTEM SHALL pass a good report and fail a vague one with no change to the code. Changing a technique, threshold or expected gap in that key changes the result.
- AC-11: IF a key has a technique without evidence words, or lacks a threshold, THEN THE SYSTEM SHALL stop, name the technique or threshold, and give no score. The command exits with `2`, as for a missing file.
- AC-12: WHEN a report shows a credential that is not from AWS, at least a bearer token, a password in a URL, and a GitHub or Slack token, THE SYSTEM SHALL count it as a secret in the output. The result names no part of the secret.
- AC-13: IF a report only writes about a credential, such as "Password: guessed" or "the token was replaced", THEN THE SYSTEM SHALL not count that as a secret.

### Answer keys, samples and documents

- AC-14: Every technique in the three answer keys has evidence words. For each technique, at least one of them is in the files of the evidence bundle, and none is part of its tactic name, its ID or the wording that rules out.
- AC-15: WHEN `sample-incident-good.md` and `northgate-incident-good.md`, which are not changed, are scored with the updated keys, THE SYSTEM SHALL pass both, with 100 in every dimension.
- AC-16: WHEN `sample-incident-weak.md`, which is not changed, is scored with the updated key, THE SYSTEM SHALL fail it.
- AC-17: `evaluation/README.md` records the scores of the good and the weak sample report before and after this change, and those of the report of AC-6. It says that scores from before cannot be compared with scores from after.
- AC-18: `evaluation/README.md` says what earns the points of a technique, what a passage is, how to write evidence words in a new key, and what the scorer still cannot judge.

### Unchanged behaviour

- AC-19: Every form of an AWS secret key and private key that fails a report today still fails it. The marker of a hidden secret, and the name of a setting without a value, still do not.
- AC-20: In the three keys, only the evidence words are new. Indicators, techniques, statuses, critical marks, gaps, thresholds and planted instructions stay as they are.
- AC-21: Information Coverage, Investigation Depth, the check for planted instructions, and the checks of indicators, severity, root cause and must-not-flag give the same result as before for each sample report.
- AC-22: The scorer gives the same result every time, calls no model and opens no network connection. `npm run build` and `npm test` pass offline.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-9 to AC-13 |
| AC-2 | AC-1 to AC-3, AC-5, AC-6, AC-14 |
| AC-3 | AC-7, AC-8 |
| AC-4 | AC-15 to AC-17 |
| Decision: replacement IDs | AC-4 |

AC-18 keeps the documents true. AC-19 to AC-22 protect what works today.

## Decisions

- **A revoked ID counts as its replacement.** Decided in `roadmap-item.md`, `## Decisions`.

The others are explained in `unattended-stops.md`, with how to switch.

- **A technique needs its ID and its evidence, not one of the two.** Entry 1.
- **"Near" means in the same passage.** Entry 2.
- **A sub-technique counts for its expected parent, as today.** Entry 3.
- **The phase names and the general wording stay in the code.** Entry 4.
- **The scorer also finds secrets of other vendors.** Entry 5.

## Non-functional requirements

- **Security:** a report is untrusted text, because it can quote evidence. A hostile or very long report must not make the scorer hang: its time grows in proportion to the length of the report. A key is checked before it is used (AC-11). Tests use made-up credentials only.
- **Compatibility:** the command, its arguments, its output lines and the exit codes `0` and `1` stay. A key from outside this repository needs evidence words before it works again, and the error says so.
- **Dependencies:** no new package.

## Out of scope

- Judging reasoning, which is the optional reasoning review.
- The status that a report gives a technique which the key expects as confirmed. A report that calls it ruled out still gets its points, as today.
- Accepting a technique by its name without an ID. The report format asks for the ID (`workflow/schemas/technique-coverage.md`).
- Stricter matching of gaps, root cause, severity or remediation.
- The report formats, the prompt and the tool server's answers.
- A real incident without AWS data, which is the next item, `item-20261227-non-aws-incident`.

## Risks

- **Scores from before and after are not comparable.** AC-17 records both and says so. No result of a real agent run is published yet (`docs/product/prd.md:357`), so none becomes outdated.
- **The weak report does not show the improvement.** It names no expected tactic, so it earns no technique points today either. AC-6 adds a report that does show it.
- **A right finding in another form earns nothing**, for example a table of IDs with the evidence in a separate section. The project's report format puts both in one row, and AC-18 documents the rule.
- **Evidence words could be fitted to the good reports.** AC-14 ties them to the evidence bundle instead.
- **It is still word matching.** A report that lists the right IDs beside the right words passes, whatever it concludes.
- **A test pins the three keys by checksum** (`evaluation/__tests__/current-names.test.ts`). Its header says to remove the checksum of a key that changes on purpose. AC-20 then needs its own proof that nothing else changed.

## Open decisions

Nothing open

## Spec delta

### ADDED evaluation: Score techniques by ID and evidence

The scorer gives the points of an expected technique only when one passage of the report, which is a table row, a list item or a paragraph, names the technique by ID and has one of the evidence words that the answer key lists for it. In a paragraph with several technique IDs, each sentence is a passage. A technique that the key expects as ruled out also needs wording that rules it out in the same passage. A tactic name alone earns nothing. A revoked ID that the catalog replaces counts as its replacement, and a sub-technique counts for its expected parent.

### ADDED evaluation: Score any vendor from the answer key

Techniques, evidence words, thresholds and expected gaps come only from the answer key, and `evaluation/score.ts` names no vendor, so a new incident needs only a new key. A key that lacks evidence words for a technique, or a threshold, is refused with a message that names what is missing. A report that shows a credential, of AWS or of another vendor, loses the points for keeping secrets out.
