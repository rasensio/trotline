# Evaluation

Scores an agent's triage output against an expert answer key, so investigation
quality is measurable and regressions are caught. It uses a four-dimension rubric
and runs offline with deterministic, reproducible scoring.

## Files

```
evaluation/
  answer-keys/
    sample-incident.json    # expert answer key for the sample incident
  samples/
    sample-incident-good.md   # a strong triage report (should PASS)
    sample-incident-weak.md   # a poor triage report (should FAIL)
  types.ts                  # answer-key + score types
  score.ts                  # the scorer (npm run evaluate)
  reference-results/        # stored answers of every tool, one file per query
  reference-queries.ts      # the queries behind those answers
  reference-results.ts      # runs the queries and compares the answers
  update-reference-results.ts   # rewrites the answers (npm run reference:update)
  before-neutral-names/     # answers from before the tools got neutral names, never rewritten
  large-bundle.ts           # generates and measures 500,000 events (npm run benchmark)
  __tests__/score.test.ts   # locks in scorer behavior
  __tests__/reference-results.test.ts   # compares today's answers with the stored ones
  __tests__/before-neutral-names.test.ts   # compares today's answers with those from before
  __tests__/large-bundle.test.ts        # checks the generator with a small bundle
  README.md
```

## How to run

```bash
npm run build
npm run evaluate -- evaluation/answer-keys/sample-incident.json <agent-output.md>
```

The scorer prints per-dimension scores and an overall, lists what was missed, and
exits `0` on pass / `1` on fail (so it can gate CI). Try it against the samples:

```bash
npm run evaluate -- evaluation/answer-keys/sample-incident.json evaluation/samples/sample-incident-good.md   # PASS (100)
npm run evaluate -- evaluation/answer-keys/sample-incident.json evaluation/samples/sample-incident-weak.md   # FAIL (23)
```

## The four dimensions

Each dimension scores 0-100. Critical items are weighted double. A run passes only
when the overall meets its threshold **and** every dimension meets its own threshold.

1. **Information Coverage** — did the agent surface the expected visibility gaps
   (S3 data events on only some buckets, no network telemetry, GuardDuty off, the
   `StopLogging` attempt, Bedrock content not logged)? Surfacing gaps rather than treating absence as
   "clean" is the strongest coverage signal.

2. **Analytical Accuracy** — correct IOCs and classifications; TTC/MITRE mapping;
   correct severity and root cause. Two things are specifically checked:
   - **Ruled-out traps.** The cross-account and root escalation attempts were
     *denied*. The output must mention them **and** frame them as failed/ruled-out.
     Claiming successful escalation is a critical error.
   - **Must-not-flag.** The legitimate `data-engineer` activity must not be
     described as malicious. Mis-flagging benign activity is a
     critical error.

3. **Communication Compliance** — no secrets in the output, and observation-based
   language present.

4. **Investigation Depth** — all six phases substantively present, plus prioritized
   three-tier remediation.

## Answer-key format

An answer key is versioned JSON (`schemaVersion`) describing the expected result for
one scenario:

- `expected.iocs[]` — `{ type, value, classification, critical, note }`. Benign IOCs
  drive the must-not-flag check.
- `expected.ttc[]` — `{ tactic, technique, status, critical, evidence }` where
  `status` is `CONFIRMED`, `ATTEMPTED` (tried but failed), `RULED OUT`, or `VISIBILITY GAP`.
- `expected.verdict` — severity (with `acceptableSeverities`), expected confidence,
  root cause and `rootCauseKeywords`.
- `expected.visibilityGaps[]` — `{ id, critical, keywords }`.
- `expected.remediation` — expected tiers and keyword sets.
- `expected.mustNotFlagAsMalicious[]` — benign principals that must not be flagged.
- `thresholds` — per-dimension and overall pass marks.

## Scoring model

The scorer is deterministic keyword/entity matching — no model call — so runs are
reproducible and CI-friendly. It intentionally trades some nuance for repeatability;
you can layer a model-graded review on top for finer judgement. The keyword
sets live in the answer key (data), so tuning the rubric does not require code
changes.

## Reference results

A reference result is the stored answer to one tool call, for example
`evidence_search` with `region: us-west-2` on the sample incident. Together they
cover every tool, grouping mode and filter, for `evidence/sample-incident/` and
`evidence/demo-incident/`. They record what the tools answer today, including any
bugs, so that a change in behavior cannot go unnoticed.

`npm test` runs every query again and compares the complete answer with
`reference-results/<bundle>/<tool>/<name>.json`. If one differs, the test fails and
prints the bundle, the tool, the arguments and the first line that changed. The test
never writes these files.

To rewrite them, run this from the repository root:

```bash
npm run reference:update
```

- **When to run it:** only after an intended change to a tool's behavior, the
  evidence, the catalog or the query list.
- **When not to:** never just to make a failing test pass. If you did not mean to
  change an answer, the failure has found a bug in your change.
- **Afterwards:** look at `git diff evaluation/reference-results`. Every difference
  must be reviewed and approved before it is merged. With unchanged code and
  evidence there are none.

If you add a tool or a parameter, the test fails until `reference-queries.ts` has a
query that uses it.

**Stored cursors.** The queries `next-part` and `last-part` use a cursor from `cursors` in
`reference-queries.ts`. A cursor belongs to the evidence and the filters, so it is refused after
one of these changes on purpose. To replace it, run the same search without the cursor and with
`limit` set to the number before its dot, and copy `part.cursor` from the answer. That number is
how many events come before the part. If the number of events changed, choose it so that a few
are left for the last part.

### Answers from before the neutral names

`before-neutral-names/` holds what the same queries, and the tour in `demo/`, answered before
the tools and filters got neutral names: the record IDs, counts and groups. A test translates
each old query to the names of today and compares. No command writes these files again, and
nobody should edit them: they prove that the rename lost no record.

### Answers from before the compact results

`before-compact-results/answers.json` holds what the same queries answered before the search tools
left the original record out: a digest of each event, and the length of each answer, also at the
first stored results (commit `2f52fad`). A test compares, so it proves that the events are the same
and that no answer got longer. No command writes this file again either, and nobody should edit it.

## Adding a scenario

1. Produce a scrubbed evidence export under `evidence/<name>/`.
2. Author `evaluation/answer-keys/<name>.json` grounded in that evidence.
3. Add a known-good sample and, ideally, a weak one.
4. Extend `__tests__/score.test.ts` to lock in the expected pass/fail.
