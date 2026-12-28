# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. The lookup is a new tool, `get_original` — open-question

**Source:** `requirements-questions.md`, question 1
**Instruction:** "How does the analyst open the original record behind an event?"
**Decided:** the recommended option, a ninth read-only tool.
**Type:** default
**Why:** the item asks for a lookup by ID that an analyst can use. The start script already allows every tool of this server, so no permission changes. To switch, remove the tool and add an `id` filter to the five search tools.

## 3. Which values count as gaps, and how they are shown — gap-display

**Source:** `roadmap-item.md`, acceptance criterion 2
**Instruction:** "A field the source did not supply is reported as "not provided by source", not as an empty value."
**Decided:** the words replace the empty value, and a list next to the event names the fields. This covers every returned field except five where an empty value is an answer, such as `errorCode`. It also replaces the stand-ins `unknown`, `0` and `Management`. A value that is present but cannot be read is called not readable. Five filters accept the exact words, so that the key of a group can be searched.
**Type:** interpretation
**Why:** the words alone can be planted in a log, and a list alone would leave the empty value. The stand-ins look like real values, which is the problem the item describes. Without the filter rule, searching for a group's key would wrongly answer "nothing found". All other filter values work as before. To switch, change the table of AC-5, or drop AC-7 or AC-9.

## 4. A record without a usable time is counted and still returned — unreadable-time

**Source:** `docs/ocsf-aws-mapping.md`, "Required fields that AWS may not supply", rule 5
**Instruction:** "The record cannot become an event. It is counted as a record that could not be converted."
**Decided:** `coverage` counts it separately, and an answer without a time filter still returns it, with an ID.
**Type:** interpretation
**Why:** the previous item kept these records in the answers until they could be counted. Removing them now would hide evidence that an analyst can see today, against the item's goal. To switch, leave out records without a time in `local-bundle.ts` and list the difference.

## 5. The changed stored answers need a person's approval — approve-differences

**Source:** `evaluation/README.md`, "Reference results"; `requirements-questions.md`, question 2
**Instruction:** "Every difference must be reviewed and approved before it is merged."
**Decided:** built as if the four kinds of difference in question 2 were approved: an `id` on each event, the words for a gap, the list of missing fields, and new files for `get_original`.
**Type:** open-question
**Why:** the item allows listed differences, but no approval of these is recorded, and only a person can give it. To switch, answer question 2 with another option. The stored files can be restored from `main`.

## 6. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.
