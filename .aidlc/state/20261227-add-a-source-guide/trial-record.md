# Trial record: adding AcmeDocs with the guide alone

Four agents, each with a fresh context, added the invented product AcmeDocs to a copy of the project. Three did the whole guide, and the fourth only the two steps that were corrected last. Every one of the first three reached the last check with all tests passing. They reported 17 gaps, the fourth reported 2, and each gap led to a change in the guide.

## What each agent got

- `docs/adding-a-source.md` as it was at that moment, without a pointer to a finished example.
- `product-description.md` of this instance.
- A copy of the project outside the repository, with the packages installed, as a new git repository with one commit. So `git clone` and `npm install` were not part of the trial.
- The instructions: follow the guide in its order, open another file only when the guide sends you there, use no network, and report each place where you were stuck, guessed or looked elsewhere, and each file that you opened. From round 3 on, a page of ATT&CK could be read when the guide says so.

**The copies had a small part of `.aidlc/`.** The design says none. Three test files read `.aidlc/guidance/`, `.aidlc/knowledge/`, `.aidlc/specs/` and one old record, and would have failed without them, which the guide does not describe. Nothing about this instance was in the copies, with one exception: in round 1 the knowledge entry `source-example-mirrors-real-paths.yaml` was there, which says where the example will be. The agent does not list it among the files that it opened. Later copies left it out.

## Round 1

Result: build passes, 4,866 tests pass.

| # | Step | Gap | The agent | Change in the guide |
|---|---|---|---|---|
| 1 | 9 | "Name your source where it names the Okta System Log" fits several passages, and some are history. Two files with the same statement were not named | Guessed, searched | The table names each statement to change, says to search for `Okta`, and says what to leave |
| 2 | 6 | How to choose a technique without the website, and how close a fit has to be | Guessed | `npm run catalog:list` prints the techniques and their descriptions. A rule for when one fits, with an example that fits and one that does not |
| 3 | 3, 4 | No example for a second class | Guessed | The code has a second function, `pageDeletion`, for API Activity, with an absent name in a list |
| 4 | Start | Not all spellings of the placeholder were explained | Guessed | A table with each placeholder, and an example for a product of two words |
| 5 | 4, 7 | `readOnly` was not explained | Looked elsewhere | One line in step 4 |
| 6 | 5 | `ready` does not show that the records can be read | Noticed | The check says what it shows, and that step 8 shows the rest |
| 7 | 3 | Which names in the code are fields of the record | Read twice | A list "What you change" |
| 8 | 2 | Which type of scope fits a workspace | Guessed | Step 2 says that it is `tenant` for most products, and why |
| 9 | 7 | What to write when the description of the log is not public | Guessed | See round 2, gap 5 |
| 10 | 8 | Whether "each result" includes an absent one and an unknown word | Guessed | The four results are named |

## Round 2

Result: build passes, 4,863 tests pass.

| # | Step | Gap | The agent | Change in the guide |
|---|---|---|---|---|
| 1 | 6 | The rule for a technique can be read either way when the description fits only in part. The command in the guide named T1537, which influenced the choice | Guessed | What to do when you are not sure: read the longer page, and leave the link out when that does not settle it. The command names another technique |
| 2 | 2, 8 | Step 8 asks for test data that step 2 does not name | Had read ahead | Step 2 names both records, and its example has them |
| 3 | 8 | The expected values of a record without a result | Worked out from the code | The test has such a record |
| 4 | 9 | Places that name Okta and are not in the table | Guessed | Every other place stays as it is |
| 5 | 7 | What to write when the description is not public | Guessed | "When the description is not public, say that" |

## Round 3

Result: build passes, 4,863 tests pass. This is the last complete round, and its files are the example.

| # | Step | Gap | The agent | Change in the guide |
|---|---|---|---|---|
| 1 | 2 | Whether the record that lacks everything keeps its time | Guessed | It keeps the event type and the time |
| 2 | 8 | The order of `missing` | Corrected before the first run | The order of each list is given |

## Round 4, steps 2 and 8 only

The agent got the files of round 3 without the test data and the test, and the corrected guide. Its seven tests passed at the first run, with no wrong expected value.

| # | Step | Gap | The agent | Change in the guide |
|---|---|---|---|---|
| 1 | 8 | The order of `notShown` | Looked at the code of step 4 | The order is given: that of the record |
| 2 | 2 | Whether one failed attempt is enough, or one for each type | Guessed | One for each type that can fail |

**These two changes were not tried by another agent.** Each is one sentence. The first was compared with `not-shown.ts`, which lists the names in the order of the record. Both guesses had been right.

## Files that the agents opened

Besides what they created and had to change, all of these are named or linked by the guide: `docs/bundle-manifest.md`, `docs/ocsf-okta-mapping.md`, `docs/ARCHITECTURE.md`, `catalog/README.md`, `README.md`, `tools/src/types.ts`, `tools/src/backends/sources.ts`, `catalog/packs.ts`, and in round 1 `tools/src/ocsf/types.ts`. No agent says that it opened the code of another source. This is what they report. It was not checked against their sessions.

## The shared tests that fail (AC-4)

In another copy, the files of round 3 were registered, and nothing of step 9 was done. All tests were run:

| Test file | Failed tests | In the table of the guide |
|---|---|---|
| `evaluation/__tests__/reference-results.test.ts` | 7 | Yes |
| `tools/src/__tests__/bundle-manifest-docs.test.ts` | 1 | Yes |
| `tools/src/__tests__/scope-docs.test.ts` | 1 | Yes |

The other 121 files passed, and the build too. With step 9 done, all 124 files passed in round 3.

## What this trial does not show

- **The agents replaced the names in the guide's code with a script.** Mistakes of somebody who types or adapts it by hand did not come up.
- **Rounds 1 and 2 read the whole guide first,** and round 3 saw some sections early. So a missing forward reference could be missed.
- **Each agent did step 9 before its full test run,** so none of them saw the three files fail. The table above shows it.
- **An agent knows things that a person may not.** The trial by a person is entry 5 in `unattended-stops.md`.

## Edits by hand after the trial

The example is the files of round 3, with these changes:

| File | Change | Reason |
|---|---|---|
| `docs/ocsf-acme-docs-mapping.md` | Two links became names of files | A test checks every link in the repository. These lead to the right place only from `docs/` |
| `docs/ocsf-acme-docs-mapping.md`, `catalog/packs/acme-docs.json` | They say that the product is invented | Nobody should take it for a real one |
| `tools/src/__tests__/acme-docs.test.ts`, `docs/ocsf-acme-docs-mapping.md` | Both forms of an event, `user.login` and `AcmeDocs:user.login` | `main` changed the lookup after the trial, and step 6 of the guide with it. No agent has tried the new step |
| `README.md` | New | It says what the folder is. It is no part of a real source |
