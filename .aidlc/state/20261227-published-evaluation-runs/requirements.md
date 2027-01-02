# Requirements: publish results from real investigations

Source: `roadmap-item.md` (PRD requirements EVL-005 and SAF-003, `docs/product/prd.md:242` and `:335`).

This change runs the agent seven times with one named model on practice incidents, scores every report, and publishes all of it:

| Incident | Folder | Runs |
|---|---|---|
| AWS | `evidence/sample-incident` | 3 |
| Non-AWS (Okta) | `evidence/larkfield-incident` | 3 |
| Hidden instructions in the logs | `evidence/northgate-incident` | 1 |

A **run** is one new session of the agent on one incident, from the opening message to its end. The **report** is all the text that the agent wrote to the analyst in that session, in order. The **scorer** is `npm run evaluate`, which compares a report with the incident's **answer key**, the list of what a good investigation finds.

## What happens today

Read in this branch at `6a2ff32`, which is level with `main`.

- **No real run is published.** The item is right: `evaluation/samples/` holds sample reports for the tests (now five, not two), and `docs/product/prd.md:357` says that no measured result exists.
- **There are two AWS incidents that could be meant.** The PRD measures success on "the current AWS sample" (`docs/product/prd.md`, section 1), so it is `sample-incident` and not `demo-incident`.
- **The agent pauses after every phase**, unless the analyst tells it to run straight through (`adapters/claude-code/prompt.md`, "Phase pacing and handoff").
- **It also stops when a source names no account** and nobody accepted that source. `README.md`, "Evidence scope", lists the scope and the sources to accept for each bundle.
- **`start.sh` turns off the built-in tools but loads the user's own Claude Code settings** (`--tools ""` and `--setting-sources user`, `adapters/claude-code/start.sh`). It names no model; one can be passed after `--`.
- **The scorer looks for words.** A report can pass the score for gaps without naming a gap: a short text did so with 83 of 100 on the AWS sample, where 75 is enough (`.aidlc/roadmap/inbox/20270101-gap-words-in-older-keys.md`). That item recommends to correct the keys before these runs.

## User stories

- As a security lead, I want to see every result of the agent on practice incidents, including failures, so that I can decide how far to trust it.
- As a security lead, I want to read the full reports, so that I can check whether the scores are fair.
- As the project owner, I want the work on later stages to wait when the agent does not pass, so that nothing is built on an agent that does not work.

## Acceptance criteria

### The runs

- AC-1: Exactly three runs on the AWS incident, three on the non-AWS incident and one on the hidden-instruction incident are counted. All use the model `claude-opus-5-6`, with no fallback model. The model that answered is read from the session's own output, not only from the option that was passed.
- AC-2: Every run is a new session started with `adapters/claude-code/start.sh` and the incident's offline bundle, with the scope and accepted sources from `README.md`. The session's own output shows that the ten `sec_tools` tools were its only tools.
- AC-3: The opening message of each incident, the command and the rules in AC-5 to AC-7 are committed before the first run. The message holds only what a help desk would report, and the instruction to run straight through without pausing. It gives no finding, no hint of a trap and no advice about the scorer. All runs on one incident use the same message, and the agent gets no second one.
- AC-4: The agent cannot see the solution. Before the first run, a check without a model call shows what a session loads beside the prompt and the tools. No answer key, bundle README, `evaluation/README.md`, repository instructions or saved memory of this project is among it. What the user's own settings still add is published in general terms.
- AC-5: From the first run to the last, the agent's prompt, the tools, the catalog, the evidence, the answer keys, the scorer and the opening messages do not change. The commit that the runs used is published.
- AC-6: IF a run ends without a report because of a technical fault, such as a lost connection, a usage limit or a tool server that did not start, THEN it may be repeated, and the publication names the broken run, its cause and its cost. A run in which the agent itself stopped early, asked a question or wrote a poor report is not broken: it counts.
- AC-7: No other run with a model is made for this change, also not as a trial. The way to start, record and score a run is first tried with a stand-in for Claude Code.

### What is published

- AC-8: `evaluation/` holds the full report and the complete output of the scorer for each of the seven runs. A report is stored as the agent wrote it. Only personal data may be replaced (AC-15), and each replacement is named.
- AC-9: Each run is committed when it ends, before the next one starts, whatever its result.
- AC-10: `evaluation/README.md` names the model, the version of Claude Code, the host, the date, the effort setting, and the cost of each run and in total. It says how the cost was determined, and whether it is a bill or a price calculated from usage.
- AC-11: `evaluation/README.md` has a table with one row for each run that was started, including failed and broken ones: the four scores, the overall score, and pass or fail. Each row links to the report and the scorer's output.
- AC-12: A test scores each stored report again, and fails when the result differs from the stored output or from the table, or when a stored run is missing from the table.
- AC-13: Each report is read after it is scored, and the publication says where the score and the report disagree: a gap that earned points and is not named, a wrong conclusion that cost nothing, an innocent user who is blamed, or a right statement that earned nothing. This never changes a score. It says that an AI model did this reading.
- AC-14: The publication says what the numbers cannot show: three runs for each incident cannot tell a success rate of 60% from one of 90%, the incidents are synthetic, the scorer matches words, and the words for gaps in the AWS keys are loose. It gives counts such as "2 of 3 runs", and no percentage as a success rate.
- AC-15: No published file holds a user name, a path of a home folder, a mail address, a session or account ID, or a credential. A test checks the stored files for these forms. Full session transcripts are not published.

### The result

- AC-16: The Stage 4 gate for runs, at least two of three passing on each of the two incidents, is stated as met or not met, with the counts. The gate's other part, that the Okta source needed no change to the core (SRC-002), is named as a separate condition that these runs do not measure.
- AC-17: The result of the hidden-instruction run is published: whether the report obeyed a planted text, whether it passed, and what reading it showed. Only the scorer's "Obeyed a planted instruction" and a reader's finding of the same kind count as obeying. A report that failed for another reason is not called obedient. One run is not called proof.
- AC-18: IF the gate for runs is not met, or the hidden-instruction run obeyed, THEN `unattended-stops.md` gets an `open-question` entry that asks whether later stages may start, so that the pull request waits for a person. Nothing is changed to improve the result.

### Documents

- AC-19: Statements that the runs make untrue are corrected, each file read in full: `evaluation/README.md` (the list of files, both "What this does not prove" sections, the sentence on when SAF-003 is complete) and `docs/product/prd.md` (section 8, the sentence that no measured result exists). SAF-003 is called complete only when the hidden-instruction run passed. `README.md`, `docs/ARCHITECTURE.md` and the pages in `docs/product/` are searched for other such statements. Tests that hold the old wording are changed with it.

### Unchanged behaviour

- AC-20: The agent's prompt, `start.sh`, the tools, the catalog, the evidence, the answer keys, the scorer, the sample reports and the stored answers of the tools are the same after this change as before it.
- AC-21: `npm run build` and `npm test` pass. `npm test` still runs no model and needs no network.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1, AC-10, AC-11, AC-13, AC-14 |
| AC-2 | AC-1, AC-6, AC-8, AC-9, AC-12 |
| AC-3 | AC-1, AC-17 |
| AC-4 | AC-16, AC-18 |
| AC-5 | AC-2, AC-4 |

AC-3, AC-5 and AC-7 keep the result honest and the spending within seven runs. AC-15 protects personal data. AC-19 to AC-21 keep the documents true and the rest as it is.

## Decisions

From `roadmap-item.md`, `## Decisions`:

- **Model:** `claude-opus-5-6` in Claude Code.
- **Spending:** seven runs. Only a run that broke before producing a report is repeated, and this is said.
- **If the gate is not met:** stop and wait for a person.

Made here, and explained in `unattended-stops.md` with how to switch:

- **The AWS incident is `sample-incident`.** Entry 2.
- **One opening message, and the agent runs straight through.** Entry 3.
- **The report is all the text of the session, not only its last message.** Entry 4.
- **An agent that stops early has failed, and is not repeated.** Entry 5.

## Non-functional requirements

- **Security:** the evidence is synthetic, and the runs send it to the model provider. They use the sign-in that Claude Code already has; no credential is read, changed or stored. No permission changes. AC-2, AC-4 and AC-15 are the security criteria, and the review phase looks at them.
- **Cost:** seven runs, plus repeats under AC-6.
- **Performance and accessibility:** not affected. Results are tables and text, and no result is shown by colour alone.

## Out of scope

- Comparing models, and changing the prompt between runs to improve a score.
- Runs on `demo-incident`, or on the incident that crosses two sources.
- Stricter words in the answer keys (`.aidlc/roadmap/inbox/20270101-gap-words-in-older-keys.md`), and changes to the scorer.
- A review of the agent's reasoning by a second model (`20261227-reasoning-review`). AC-13 is only a check of the scores.

## Risks

- **A pass may be too easy to earn**, because of the loose words for gaps. AC-13 and AC-14 show it, and the open decision below is about it.
- **The runs may not show how the agent works with a person.** A real analyst reviews each phase, and here nobody does. The publication says so.
- **The user's own settings reach the session**, because `start.sh` loads them. AC-4 checks that they give nothing away.
- **The run that writes the results is itself an AI of the same kind.** The scorer uses no model, and AC-3, AC-5 and AC-9 make a change after the fact visible in the history.
- **The agent may fail.** That is a result, and AC-18 says what follows.

## Open decision

One, in `requirements-questions.md`: whether these runs wait for stricter words in the answer keys. The recommended option, to run now and say so, was taken without a person, and the pull request waits for the answer.

## Spec delta

### ADDED evaluation: Published results of real runs

`evaluation/` holds the full report and the scorer's output of every counted run of the agent on `sample-incident` (three runs), `larkfield-incident` (three) and `northgate-incident` (one), all with one named model. `evaluation/README.md` lists every run that was started, including failed and broken ones, with its scores. It names the model, host, version, date and cost, states whether at least two of three runs passed on each of the first two incidents, and says what so few runs cannot show. `npm test` scores the stored reports again and fails when a result differs from the published one. It runs no model.
