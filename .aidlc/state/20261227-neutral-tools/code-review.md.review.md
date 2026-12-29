---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: The new `classes` argument has no maximum length [minor] [resolved]
- **Lens:** security
- **Severity:** minor
- **Section:** tools/src/tools.ts, `eventQueryShape.classes`; tools/src/backends/searched-sources.ts, `isMatch`
- **Issue:** `classes` is declared as `z.array(z.enum(EVENT_CLASSES)).min(1).optional()`. Each value is checked against the seven class names, but the list has no upper bound and may repeat a name. The secure-defaults layer says "Enforce maximum length, type, and format constraints on every input field". `isMatch` calls `q.classes.includes` for each record, so a caller can send a list of many thousands of repeated names and make every record of a 500,000-event bundle pay for it. The caller is the local agent and the server is read-only, so this slows a search and exposes nothing. No test sends a long or repeated list.
- **Suggestion:** Add `.max(EVENT_CLASSES.length)` to the schema, or turn the list into a `Set` once in `selectClasses`. Add a case to `strict-arguments.test.ts` that sends more than seven names and expects a refusal.
- **Status:** resolved (f1be299)

## F2: No findings — security, beyond F1 [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (93a1441..bf6e30b)
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`. Trust boundaries the diff touches:
  - **Tool arguments.** All nine tools now go through `z.strictObject`, so an unknown key is refused. `type`, `mode`, `classes` and `minSeverity` are enums, so `__proto__` and similar keys cannot reach a lookup table (tested in `strict-arguments.test.ts` and `neutral-tools-verification.test.ts`). Groups are kept in a `Map`.
  - **Scope authorization.** The scope policy is still applied only in `tools.ts`, through `policy.statusOf(source, scope)`. A search over several sources gives each source its own status, tested with declared policies in `scope-answers.test.ts` and `across-classes.test.ts`.
  - **Secrets in answers.** Every answer still leaves through `json()` and every error through `withoutSecrets`. The new fields (`searched`, `notSearched`, `coverage[]`, `sources`, `vendorScore`) are covered by `hide-answers.test.ts`.
  - **Secrets in the diff.** None found in the source, tests, prompts and docs, or in the stored JSON sampled under `evaluation/`. The tokens in tests are fixtures that were there before, and the stored answers use placeholder account IDs and documentation addresses.
  - **Paths, subprocesses, network, deserialization, dependencies.** No new file path built from input, no subprocess, no network call. `package.json`, the lock file and `evidence/` are unchanged (`git diff --stat` on those paths is empty). `npm audit` in the brief reports 0 vulnerabilities.
  - **Residual, accepted in design.md.** A refusal from the SDK's schema check (for example `Unrecognized key`) repeats the key name the caller sent and does not pass through `withoutSecrets`. It repeats only the caller's own text.
- **Suggestion:** None.
- **Status:** open

## F3: The answer-size test for `evidence_search` rests on an assumption it does not assert [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/answer-size.test.ts:102-109
- **Issue:** For `evidence_search` the test builds the list of record sizes from seven searches, one per class, each with `limit: 1000`. Its comment says "A bundle can hold more events than the highest limit, but no single class does". Nothing checks that. `expect(sizes.length).toBeLessThan(1000)` sits in the `else` branch and runs only for the other four tools. If a class in either bundle grows to 1000 events or more, the largest records beyond the first 1000 are left out and the test still passes while it no longer shows AC-26. `npm test` on b1a0888 exits 0 (2183 of 2183) either way.
- **Suggestion:** In the `evidence_search` branch, assert that each per-class answer holds fewer than 1000 events (or that its count equals the class total in `searched`), so the test fails when the assumption stops holding.
- **Status:** resolved (f1be299)

## F4: `translate()` drops a `minSeverity` it has no level for [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/__tests__/before-neutral-names.test.ts, `translate()`
- **Issue:** The test that compares today's answers with the frozen ones maps an old numeric `minSeverity` through `LEVELS.get(value)`. Only 8 and 5 are in the map. Any other score gives `undefined`, the filter is left out without a word, and the comparison would then run an unfiltered query against a filtered frozen answer, or pass for the wrong reason if the answers happen to match. Today the frozen queries use only 8 and 5, so nothing is wrong yet. The frozen `answers.json` and `tour.txt` were added in 6b122ea and not changed since (`git log --stat`), so the freeze claim holds.
- **Suggestion:** Throw in `translate()` when the old value has no entry in `LEVELS`.
- **Status:** resolved (f1be299)

## F5: No findings — adversarial, beyond F3 and F4 [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change, 19 commits, 265 files
- **Issue:** What was checked:
  - **Criteria.** AC-1 to AC-27 read against the code and tests. AC-6's numbers (7+2 and 15/61/40) are asserted. AC-10's table matches the `has` sets in `searched-sources.ts`. AC-12 gives a scope status per source. AC-19 is tested at every limit. AC-24's files are untouched. AC-20 is met as written; its consequence is F6.
  - **Tests.** Those read in full (`across-classes`, `neutral-tools`, `neutral-prompts`, `neutral-tools-verification`, `strict-arguments`, `before-neutral-names`, `guides`, and the diffs of the others) assert on real answers and would fail with the code removed, except as F3 and F4 say.
  - **Check results.** `npm run build` exit 0 and `npm test` exit 0 on b1a0888; bf6e30b adds only files under `.aidlc/state/20261227-neutral-tools/`. Unconfirmed on the final code: the Linux (Node 22) run and the 500,000-event benchmark were not run again for this pass. `test-results.md` has the testing-phase results; `npm test` on Linux and the benchmark command in `evaluation/README.md` settle it. No source changed after those runs.
  - **Hunk tracing.** Every hunk traces to T1 to T11. That includes the test helper `classes.ts`, the `bytesSentOf` extraction, the move of `lacks`, `isDnsSource`, `isFlowEnd`, `flowText` and `isS3Source` into `searched-sources.ts`, the seven knowledge-graph decisions and the `>= 7` threshold in `large-bundle.ts`. T6 and T7 share commit 4d8e04d, as `code-complete.md` says. No untraced hunk.
  - **Interpretations in `unattended-stops.md`.** Entries 3, 4, 5, 6, 7, 9, 10 and 13 were kept by the autopilot watcher, not a person. Each reads as a reasonable choice within the requirements. Entry 15's hand checks were authorised by the user.
  - **A small inexactness, not a defect.** `searched[].records` also counts records of an unknown kind. `design.md` says "An event without a time stands there today too", which is true only for an absent time: events with an unreadable time moved from last to first. `docs/ocsf-aws-mapping.md` does describe that.
- **Suggestion:** None.
- **Status:** open

## F6: The system prompt still says `evidence_search` searches CloudTrail events [major] [rejected]
- **Lens:** project rules
- **Severity:** major
- **Section:** workflow/system-prompt.md:16; adapters/claude-code/prompt-preamble.md:36; adapters/claude-code/prompt.md (generated from both)
- **Issue:** `.aidlc/guidance/removing-a-feature.md` says to read each file in full and look for "steps, choices and warnings that make sense only if the feature still exists", and that a word search is only a safety net. The names were replaced, but two sentences describe behaviour that no longer exists:
  - `workflow/system-prompt.md` line 16 describes `evidence_search` as searching CloudTrail events (management and data events). After T6 and T7 it searches seven classes from four logs by default.
  - `adapters/claude-code/prompt-preamble.md` line 36 says to use `evidence_aggregate` "to size CloudTrail queries first".

  The prompt never mentions `classes`, `searched`, `notSearched`, the per-source `coverage` list, or that one group can count the same action from two logs. An agent that follows this prompt will read a count over all classes as a count of API calls. The change's own `demo/tour.mjs` had to add `classes: CALLS` to keep its facts, which shows the difference is real. AC-20 ("No other wording changes") explains why the sentences were left, so the criterion is met as written and the prompt is wrong. `neutral-prompts.test.ts` checks names only and does not catch it.
- **Suggestion:** This changes prompt wording beyond AC-20, so record it as a decision. Then correct the `evidence_search` bullet to say it searches every event class unless `classes` narrows it, and that the answer says what was and was not searched. Correct the preamble line and regenerate `adapters/claude-code/prompt.md`. Add a case to `neutral-prompts.test.ts` that the prompt names `classes` and does not describe `evidence_search` as a CloudTrail search.
- **Status:** rejected — the sentences are outdated, but the fix is outside what was agreed. AC-20 says "No other wording changes", and `roadmap-item.md` puts prompt wording out of scope, so an unattended run may not make it. The descriptions of the tools, which the agent also gets, name the classes, `classes`, `searched`, `notSearched` and the double records. A person decides: entry 18 in `unattended-stops.md`.

## F7: The README still describes `coverage` as one object in every answer [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** README.md, the two passages on `coverage.notParsed` (around lines 92-94 and 178-181); docs/product/manual.html, the table headed "Tool today / Planned name"
- **Issue:** Same rule as F6. `evidence_search` and `evidence_aggregate` now return `coverage` as a list with one entry per source, but the README still describes `coverage.notParsed` as a single object for every answer. In `docs/product/manual.html` the names table still has the headings "Tool today" and "Planned name", though the planned names are now the names. One more leftover, outside AC-2 because it is in answers and not in descriptions: the `logResult` notes in `tools/src/tools.ts` still say "VPC Flow Logs" and "S3 server access logs". They cannot be reached with the local backend.
- **Suggestion:** Say in the README that the two event tools give `coverage` per source. Rename the manual's column headings. Leave the `logResult` notes or make them neutral, and say which in the status line.
- **Status:** resolved (f1be299) — README corrected; no test, because only docs changed. The headings of the manual stay: `list_sources` is in the same table and is still planned. The `logResult` notes stay: they say what the evidence is, which entry 7 leaves alone.

## F8: The deployment record understates what changes for people who update [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/state/20261227-neutral-tools/deployment-record.md; .aidlc/state/20261227-neutral-tools/test-results.md against docs/ARCHITECTURE.md
- **Issue:** Three claims do not match the code and docs:
  - The record says "Three things are different for people who update". The change also turns `findings[].severity` from a number into a level name, turns `coverage` into a list in two tools, changes the order of events (untimed first), and renames returned fields (`sourceIPAddress` to `sourceIP`, `awsRegion` to `region`, `kind` to `type`). Anyone who reads answers with a script is affected by each.
  - The record says the mapping document "lists every old name with its new one". The five resource types are in another section of `docs/ocsf-aws-mapping.md`; the names table has only an example.
  - The benchmark figures differ between `test-results.md` (5.8 s and 0.30 s) and `docs/ARCHITECTURE.md` (5.7 s and 0.31 s). They look like two runs; neither file says which run it reports.
- **Suggestion:** List every change to the shape of an answer in the release plan, point to the section that maps the types, and give one set of benchmark figures with the commit it ran on. Step 4 of the code-review skill asks that every copy of a corrected claim is fixed in the same commit.
- **Status:** resolved (f1be299) — no test, because only records changed. The two benchmark figures are two runs, and `test-results.md` now says so.

## F9: No findings — project rules, beyond F6 to F8 [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** guidance layers, decision register, style guide
- **Issue:** What was checked:
  - **secure-defaults.** See F1 and F2.
  - **accessibility.** The only user-facing page changed is `docs/product/manual.html`, and only its text; headings, table structure and landmarks are kept. `docs/product/architecture.html` names no old tool.
  - **api-conventions.** Written for REST endpoints, so it does not apply to MCP tools. The neutral names are consistent across the nine tools.
  - **lessons-digest.** A stub with no entries.
  - **removing-a-feature.** Old tool, filter and field names are gone from source, prompts, docs, demo and evaluation; the old names remain only in the mapping table and the frozen answers, where they belong. Leftovers are F6 and F7.
  - **Style guide.** 2-space indentation and camelCase throughout the new code.
  - **Constitution.** There is none.
  - **Decision register.** There is no register file under `.aidlc/context`; decisions live in `.aidlc/knowledge/decisions/`. The seven added by this change do not conflict with existing ones (`scope-status-given-in-tools`, `aws-read-only-is-api-activity`, `aws-filters-read-events` were read).
- **Suggestion:** None.
- **Status:** open

## F10: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance packs
- **Issue:** No pack installed. The brief carries no compliance check result, so there are no controls to apply and no `code-review.md.compliance.md` to write.
- **Suggestion:** None.
- **Status:** open
