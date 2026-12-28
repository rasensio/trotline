# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. No accepted differences, so failed sign-ins stay out of `errorsOnly` — errors-only-unchanged

**Source:** `roadmap-item.md`, acceptance criterion 4
**Instruction:** "Event counts, order, filter matches and group totals match the Stage 0 reference results. Every difference is listed with its reason in `docs/ocsf-aws-mapping.md`."
**Decided:** every row of the differences table keeps today's answer. `errorsOnly` still finds only events with an error code, so it leaves out the 16 failed console sign-ins in `demo-incident`. Their events are still marked as failures.
**Type:** interpretation
**Why:** the item says "results match the stored reference" and "Nothing should look different to the analyst". Keeping the answer needs no approval, and changing it later is small: the filter would read the status instead of the error code, and the stored results would be updated.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 3. Records with an unreadable time are still returned — unreadable-time

**Source:** `docs/ocsf-aws-mapping.md`, "Where results would differ from today", last row
**Instruction:** "It cannot become an event. It is counted instead."
**Decided:** the normalizer reports the record as `unparsed`, and the backend still returns it from its original when no time filter is set, as today.
**Type:** interpretation
**Why:** the count belongs to the next item, `20261227-evidence-honesty`. Until then, dropping the record would hide evidence from the analyst without notice. To switch, stop returning unparsed records and update the tests for them.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 4. A line that is not a JSON object is skipped — not-an-object

**Source:** `roadmap-item.md`, acceptance criterion 4
**Instruction:** "Every difference is listed with its reason in `docs/ocsf-aws-mapping.md`."
**Decided:** a log line such as `null` or `42` is skipped like a line that is not valid JSON, and the difference is listed. Today `null` makes the search fail, and `42` becomes a record of empty values.
**Type:** interpretation
**Why:** such a line is no log record, neither sample holds one, and the item allows listed differences. One bad line should not stop an investigation. The next item counts these lines.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 5. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.
