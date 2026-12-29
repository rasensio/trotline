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

## F6: The system prompt still says `evidence_search` searches CloudTrail events [major] [resolved]
- **Lens:** project rules
- **Severity:** major
- **Section:** workflow/system-prompt.md:16; adapters/claude-code/prompt-preamble.md:36; adapters/claude-code/prompt.md (generated from both)
- **Issue:** `.aidlc/guidance/removing-a-feature.md` says to read each file in full and look for "steps, choices and warnings that make sense only if the feature still exists", and that a word search is only a safety net. The names were replaced, but two sentences describe behaviour that no longer exists:
  - `workflow/system-prompt.md` line 16 describes `evidence_search` as searching CloudTrail events (management and data events). After T6 and T7 it searches seven classes from four logs by default.
  - `adapters/claude-code/prompt-preamble.md` line 36 says to use `evidence_aggregate` "to size CloudTrail queries first".

  The prompt never mentions `classes`, `searched`, `notSearched`, the per-source `coverage` list, or that one group can count the same action from two logs. An agent that follows this prompt will read a count over all classes as a count of API calls. The change's own `demo/tour.mjs` had to add `classes: CALLS` to keep its facts, which shows the difference is real. AC-20 ("No other wording changes") explains why the sentences were left, so the criterion is met as written and the prompt is wrong. `neutral-prompts.test.ts` checks names only and does not catch it.
- **Suggestion:** This changes prompt wording beyond AC-20, so record it as a decision. Then correct the `evidence_search` bullet to say it searches every event class unless `classes` narrows it, and that the answer says what was and was not searched. Correct the preamble line and regenerate `adapters/claude-code/prompt.md`. Add a case to `neutral-prompts.test.ts` that the prompt names `classes` and does not describe `evidence_search` as a CloudTrail search.
- **Status:** resolved (649a4f2)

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

## F11: No findings — security, second pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (93a1441..4a099f7)
- **Issue:** The whole change was read again from the merge base, against `.aidlc/guidance/secure-defaults.md`. Nothing new was found.
  - **F1 is fixed.** f1be299 adds `.max(EVENT_CLASSES.length)` to `classes` in `tools/src/tools.ts`. The new case in `strict-arguments.test.ts` cites "code-review F1 of 20261227-neutral-tools", accepts seven names and refuses eight, for both tools. The brief says it failed for both tools on the old `tools.ts`. A list of up to seven entries may still repeat a name, which costs nothing.
  - **Trust boundaries.** They are the ones F2 names, and f1be299 adds none: it changes one schema bound, three test files, the README and two records. 4a099f7 changes only files under `.aidlc/state/20261227-neutral-tools/`.
  - **The list of scopes.** `evidence_search` and `evidence_aggregate` now share the 20 entries of `scopes.found` among four sources. A source has at most three statuses under one policy, so no status of a source can be pushed out.
  - **Secrets in the diff.** None found.
  - **A correction to F2.** F2 says the stored answers use documentation addresses. Some do not: for example `72.176.233.129` in `evaluation/reference-results/sample-incident/evidence_search/every-class-gap.json`. It comes from `evidence/sample-incident/s3-access.jsonl`, which this change does not touch, and it is already in the stored `s3_access_search` answers on `main`. It is an address, not a secret, and not from this change.
  - **Dependencies.** `git diff --stat main...HEAD` is empty for `evidence/`, `package.json` and the lock file. `npm audit` on b1a0888 reports 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F12: The recorded benchmark names a worst case that the latest run does not show [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** docs/ARCHITECTURE.md, "Large bundles", the table under "The last run" and the sentence after it
- **Issue:** `docs/ARCHITECTURE.md` gives "the last run" as 5.7 seconds to load and 0.31 seconds for the slowest of 41 searches, `evidence_aggregate` with `mode` `sourceIP` and the four CloudTrail classes. The next sentence concludes that each search over all classes was faster than that. `npm run benchmark` on the final code (f1be299 or 4a099f7; the brief gives no exit code) reports 5.6 seconds, and 0.54 seconds for the slowest search: `evidence_aggregate` with `{"mode":"sourceIP"}` and no class filter. So in the latest run the slowest search is one over all classes, and it took almost twice the recorded time. AC-27 is still met by a wide margin: the targets are 60 seconds and 2 seconds. Three runs now give 0.30, 0.31 and 0.54 seconds. The document presents one of them as the last, and draws from it a conclusion that does not hold from run to run.
- **Suggestion:** Record the slowest result seen, with the search and the commit it ran on, and say that runs differ. Drop the sentence that searches over all classes were faster, or say that grouping all classes by source address is the slowest search. No test can show this: the benchmark is not part of `npm test`.
- **Status:** resolved (aafd13f) — no test, because the benchmark is not part of `npm test`. Two more runs gave 0.28 seconds each; the document has the slowest of the five.

## F13: No findings — adversarial, beyond F12 [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change, 21 commits; f1be299 against F3 and F4
- **Issue:** What was checked:
  - **F3 is fixed.** f1be299 asserts in the `evidence_search` branch of `answer-size.test.ts` that each of the seven per-class answers holds fewer than 1000 events, with a comment that cites code-review F3. The test now fails when a class reaches the limit.
  - **F4 is fixed.** `translate()` in `before-neutral-names.test.ts` goes through `levelFor`, which throws for a score without a level. A new case cites code-review F4: 8 becomes `High`, and 7 throws.
  - **Check results.** macOS, Node 24.15.0: `npm run build` exit 0 and `npm test` exit 0, 2186 of 2186, on the content of f1be299. Linux, Node 22.24.0, fresh clone of 4a099f7: build and tests exit 0, 2185 passed and 1 skipped. This settles what F5 left unconfirmed for Linux. The three tests added since the first pass account for the count: two for F1, one for F4. The benchmark is F12.
  - **Criteria.** AC-1 to AC-27 were read against the code again. The paths traced by hand:
    - A query that leaves out every class it asks for answers `searched: []`, `count: 0` and `notSearched`.
    - Events without a usable time sort first, and the sort is stable.
    - The S3 normalizer gives only the activities Read, Write, Delete, List, Unknown and Other, which are the six that `readOnlyOf` handles.
    - The CloudTrail normalizer never gives class 6005, so the new branch in `readOnlyOf` cannot change a CloudTrail answer.
  - **Frozen answers.** `git log` shows only 6b122ea for `evaluation/before-neutral-names/`.
  - **Hunk tracing.** Each hunk of f1be299 traces to F1, F3, F4, F7 or F8. 4a099f7 adds the first-pass findings and entry 18. No untraced hunk.
  - **A small point, not a defect.** The comment "(code-review F3)" in `answer-size.test.ts` stands eleven lines below "The planted scopes are code-review F3", which is the F3 of `20261227-typed-scopes`. The citation for F1 names its instance; those for F3 and F4 do not.
- **Suggestion:** None.
- **Status:** open

## F14: F6 is marked `rejected` although its defect stands, and the release plan does not say that a person must decide first [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/state/20261227-neutral-tools/code-review.md.review.md, the status of F6; .aidlc/state/20261227-neutral-tools/deployment-record.md, "Steps, in order" and "Checklist"
- **Issue:** I judged the handling of F6 on my own reading of the prompt, the criteria and the rules.
  - **Leaving the prompt alone in an unattended run is right.**
    - AC-20 says "No other wording changes", and `roadmap-item.md` puts "Prompt wording, beyond the tool names it must use to keep working" out of scope.
    - `.aidlc/resources/rules/departures.md` says "A criterion changed to answer a review finding goes through an amendment too, never rewritten in place", and that unattended a run builds what was agreed.
    - The fix that F6 suggests would change a criterion, so only a person may order it.
    - Logging it as an `open-question` with the way to switch is what `.aidlc/resources/rules/unattended.md` asks.
  - **The defect is real, and I would rate it as the first pass did.**
    - `workflow/system-prompt.md` line 16 still describes `evidence_search` as a search of CloudTrail events. The sentence AC-20 added, that one search by `actor` covers sign-ins, API calls and data access, follows in the same bullet, so the bullet contradicts itself.
    - `adapters/claude-code/prompt-preamble.md` line 36 still says "to size CloudTrail queries first".
    - `adapters/claude-code/prompt.md` carries both.
  - **`rejected` is not the right word for it.** `.aidlc/skills/aidlc-code-review.md`, step 4, says "A finding you judge wrong is `rejected`". The status line of F6 itself says the sentences are outdated, so the finding was not judged wrong. The skill has no status for a correct finding that waits for a person. A reader who counts statuses in `code-review.md` would take F6 for a dismissed finding.
  - **The release plan does not carry the question.**
    - `unattended.md` says an `open-question` reaches a pull request "which autopilot does not merge until a person has answered".
    - `deployment-record.md` lists four steps that end with "Merge", and its checklist says "Deferred tasks | none".
    - Nothing in the record names entry 18 or says that the prompt still describes `evidence_search` as a CloudTrail search.
    - f1be299 corrected this record for F8 and not for F6.
- **Suggestion:** Keep the prompt as it is until a person has answered entry 18. In `code-review.md`, list F6 as a correct finding left to a person, not as a wrong one. In `deployment-record.md`, add a step before the merge that a person answers entry 18, name the outdated prompt text among the differences that people will notice, and correct "Deferred tasks | none". No test can show this: only records change.
- **Status:** resolved (aafd13f) — no test, because only records changed. F6 is `open` again: it is correct and waits for a person.

## F15: Entry 18 understates what is outdated and overstates what covers it [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/state/20261227-neutral-tools/unattended-stops.md, entry 18
- **Issue:** A person decides from this entry, so its facts were checked against the files.
  - **Correct.**
    - Both quoted instructions match AC-20 and `roadmap-item.md`.
    - The two sentences are where the entry says, and the prompt does not name `classes`.
    - The tool descriptions do say what they cover and that two logs can record one action.
    - The type `open-question` fits, and the entry says how to switch.
  - **"Two sentences are outdated" is too narrow.** F6 also says the prompt never mentions `searched`, `notSearched`, the per-source `coverage` list, or that a group can count one action from two logs. `workflow/system-prompt.md` lines 45 to 51 still describe `coverage` as the counts of one source per answer. The "To switch" list in the entry (two sentences, `classes`) would leave all of these as they are.
  - **"The session in `test-results.md` reported this correctly" is weaker evidence than it sounds.** That session asked what one actor did, and all three of its calls had `actor`. That is the case the new sentence in the prompt covers, and the one in which DNS and network records are left out. It did not run an unfiltered search or count, or one by address, which is the case F6 describes. `test-results.md` itself says "This is one question and one run".
  - **"Otherwise `20261227-neutral-workflow` rewrites the prompt later" is not assured.** I read `.aidlc/roadmap/backlog/20261227-neutral-workflow.md`.
    - It is in the backlog and depends on `compact-results` and `list-sources`, which are in the backlog too.
    - Its AC-1 covers vendor names in `workflow/system-prompt.md`, `workflow/communication-guidelines.md` and `workflow/schemas/`. It does not cover `adapters/claude-code/prompt-preamble.md`, where the second sentence is.
    - None of its criteria asks the prompt to describe the search over all classes, `classes`, `searched` or `notSearched`.
    - Until it ships, the prompt stays as it is.
- **Suggestion:** Correct entry 18, or append an entry that corrects it, before a person reads it: name everything F6 lists, say what the one session did and did not try, and say what `20261227-neutral-workflow` covers and when it can start. No test can show this: only a record changes.
- **Status:** resolved (aafd13f) — no test, because only a record changed.

## F16: No findings — project rules, beyond F14 and F15 [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** guidance layers, style guide, removing-a-feature; f1be299 against F7 and F8
- **Issue:** What was checked:
  - **F7 is fixed as far as it was taken.** The README passage on `coverage.notParsed` now says that the two event tools give a list with an entry for each source. The status line gives the reason no test was added, and the reasons the manual's headings and the `logResult` notes stay. Both reasons hold: the manual's table still has a row for the planned `list_sources`, and the notes are in answers, which entry 7 leaves alone.
  - **F8 is fixed.** `deployment-record.md` now lists the changes to the shape of an answer and points to "Answers that changed to neutral names" and "Types of resource in `inventory_search`", both of which exist in `docs/ocsf-aws-mapping.md`. `test-results.md` says the two benchmark figures are two runs. The third run of this pass is F12.
  - **removing-a-feature.** A search of the whole tree for `query_state`, `s3_access_search` and `sourceIPAddress` finds them only where they belong: the mapping document, the frozen answers, the tests that refuse them, the PRD, raw records and their fixtures, and the lifecycle records. `demo/README.md`, `adapters/claude-code/README.md` and `AGENTS.md` name none. The leftover behaviour is F6.
  - **secure-defaults.** See F11.
  - **accessibility, api-conventions, lessons-digest.** As F9 says; nothing in f1be299 touches a page or an endpoint, and the digest is still a stub.
  - **Style guide.** The new lines keep 2-space indentation and camelCase.
  - **Constitution and decision register.** There is neither.
- **Suggestion:** None.
- **Status:** open

## F17: No findings — compliance, second pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance packs
- **Issue:** No pack is installed, as the brief says, and it carries no compliance check result. There are no controls to apply and no `code-review.md.compliance.md` to write.
- **Suggestion:** None.
- **Status:** open

## F18: No findings — security, third pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (93a1441..c2e1a5c)
- **Issue:** The whole change was read again from the merge base, against `.aidlc/guidance/secure-defaults.md`. Nothing new was found.
  - **F1 stays fixed.** `classes` in `tools/src/tools.ts` still carries `.max(EVENT_CLASSES.length)`, and the case in `strict-arguments.test.ts` that cites "code-review F1 of 20261227-neutral-tools" accepts seven names and refuses eight for both tools.
  - **Trust boundaries.** They are the ones F2 names. aafd13f changes `docs/ARCHITECTURE.md` and records only, and c2e1a5c changes only `code-review.md.review.md`, so neither adds a boundary.
  - **Scope authorization.** Statuses are still given only in `tools.ts`, through `policy.statusOf(source, scope)`. No tool has an argument that changes one. Each event of a search over several sources gets the status of its own source.
  - **Secrets.** Every answer still leaves through `json()` and every error through `withoutSecrets`. No secret was found in the diff or in the stored JSON sampled again.
  - **Dependencies.** `git diff --stat main...HEAD` is empty for `evidence/`, `package.json`, the lock file and `.github`. `npm audit` on b1a0888 reports 0 vulnerabilities, and the dependencies have not changed since.
  - **Not new, not from this change.** The string filters (`actor`, `operation`, `contains` and the others) have no maximum length. They had none on `main` under their old names.
- **Suggestion:** None.
- **Status:** open

## F19: The descriptions of the two event tools say `scopes.found` covers the whole source whatever the filters, and a filter can leave a source out [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/tools.ts, the constant `SCOPES` (lines 191-195) as used in the descriptions of `evidence_search` and `evidence_aggregate`; the helper `searched` (lines 242-256); README.md, "Evidence scope"
- **Issue:** `SCOPES` says "`scopes.found` lists every scope in the whole source, whatever the filters". It was written when each tool read one source, and all seven evidence tools still share it. For `evidence_search` and `evidence_aggregate` the sentence no longer holds.
  - `searched` passes to `scopesField` only the sources that `backend.selectClasses(query, mode)` keeps.
  - A filter that a class lacks leaves its source out. So does `classes`, and so does a `mode` the class has no field for. A search by `actor`, for example, leaves out DNS lookups and network connections, and `scopes.found` then has no entry for the scopes of those two logs.
  - So for these two tools the list depends on the filters. An agent that reads the description takes one filtered answer as the full list of accounts in the evidence, and can miss an account that is `outOfScope` or `blocked` in a log the filter left out.
  - The harm is limited. No event comes back from a source that was left out, each returned event has its own `scopeStatus`, and `notSearched` names what was left out. No answer is wrong; the description claims more than the answer gives.
  - `COVERAGE` got a variant for these tools, `COVERAGE_OF_EACH`, which says "of a searched source". `SCOPES` did not. The README repeats the sentence for all tools.
  - Unconfirmed by a test: no test asserts what the description says about `scopes.found`. `npm test` on aafd13f exits 0 (2186 of 2186) with the sentence as it is.
  - The same sentence is in `workflow/system-prompt.md`. That is prompt wording, which AC-20 keeps out of an unattended run, so it belongs with F6 and entry 18.
- **Suggestion:** Give the two event tools their own text, as was done for `coverage`: `scopes.found` lists every scope of each searched source, whatever the other filters, and a source in `notSearched` is not in it. Correct the README sentence in the same commit. Add a test citing `code-review F19`: with a bundle whose DNS log has a scope the other logs lack, a search by `actor` does not list that scope, and the description of both tools says "searched". Tell the person who answers entry 18 that the prompt has the same sentence.
- **Status:** resolved (e37f79c) — the same sentence in the prompt waits for a person, with F6: entry 18.

## F20: No findings — adversarial, beyond F19 [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change, 23 commits, 266 files; aafd13f against F12
- **Issue:** What was checked:
  - **F3 and F4 stay fixed.** The assertion in `answer-size.test.ts` and the throwing `levelFor` with its case in `before-neutral-names.test.ts` are as F13 describes.
  - **F12 is fixed.** aafd13f changes "Large bundles" in `docs/ARCHITECTURE.md`.
    - The table now gives 5.6 seconds to load and 0.54 seconds for the slowest search, `evidence_aggregate` with `mode` `sourceIP` over all classes, at 1.1 GB.
    - The text says five runs were measured and gives the range of the other four: 5.3 to 5.8 seconds, 0.28 to 0.31 seconds.
    - The sentence that searches over all classes were faster is gone.
    - The copies in `code-complete.md` and `test-results.md` were corrected in the same commit.
    - The figures match the five runs in the brief. The status line gives the reason no test was added, and it holds.
    - A small point: the suggestion asked for the commit the run was on, and the document does not name it. The brief does: 4a099f7.
  - **Check results.**
    - macOS, Node 24.15.0: `npm run build` exit 0 and `npm test` exit 0, 2186 of 2186, on the content of aafd13f, run just before the commit.
    - Linux, Node 22.24.0, fresh clone of 4a099f7: `npm ci`, build and tests exit 0, 2185 passed and 1 skipped.
    - Unconfirmed on c2e1a5c for Linux: the run was not repeated. `git diff 4a099f7 c2e1a5c --stat` shows only `docs/ARCHITECTURE.md` outside `.aidlc/state/20261227-neutral-tools/`, so no source or test differs. `npm test` in the `node:22` container on c2e1a5c settles it.
  - **Criteria.** AC-1 to AC-27 were read against the code a third time. The paths traced by hand:
    - `selectClasses` against the table of AC-10.
    - `isMatch` for each filter.
    - The order of events: a time is a number or absent, never `NaN`, and the sort is stable.
    - `aggregateEvents`: the status of each source and scope, and the split of a group in `sources`.
    - `knownScopes`: one account in two logs counts once.
    - `listFindings`: the order by level and then score, and `unknownSeverityLeftOut`.
    - `KIND_OF` for the five resource types.
  - **Stored answers.** Sampled again in both bundles for `evidence_search`, `evidence_aggregate`, `inventory_search` and `list_findings`. They agree with the code. `git log` still shows only 6b122ea for `evaluation/before-neutral-names/`.
  - **`main`.** It is one commit ahead of the merge base, at 0630095, which changes only `.aidlc/guidance/lessons.md` and a retrospective. Step 1 of `deployment-record.md` says so correctly.
  - **Hunk tracing.** Each hunk of aafd13f traces to F12, F14 or F15. c2e1a5c holds the second-pass findings and four status lines. No untraced hunk.
  - **Small points, not defects.**
    - `design.md` still shows `classes` without `.max(...)`. The code and the test have it.
    - `docs/ARCHITECTURE.md` still says in one place that records "still answer in the AWS shape" and that a later stage removes it. That describes the raw records, not the tool answers, and could say so.
- **Suggestion:** None.
- **Status:** open

## F21: No findings — project rules, third pass [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** guidance layers, style guide, removing-a-feature, departures and unattended rules; aafd13f against F14 and F15; entry 18 of unattended-stops.md
- **Issue:** What was checked:
  - **F7 and F8 stay fixed.** As F16 says. README.md, in the passage on `coverage.notParsed`, says the two event tools give a list with an entry for each source. `deployment-record.md` lists the changes to the shape of an answer and points to the two sections of `docs/ocsf-aws-mapping.md`.
  - **F14 is fixed.**
    - `deployment-record.md` now names the outdated prompt among the differences people will notice.
    - It has a step "Wait for a person to answer entry 18" before the merge.
    - Its checklist says "Deferred tasks | none in `tasks.md`. Open: the prompt wording, entry 18".
    - F6 is `open`, with a status line that says it is correct and waits for a person.
    - A small point: the status of F14 names aafd13f, and the change of F6's status landed in c2e1a5c (`git diff aafd13f c2e1a5c`). The records were corrected in aafd13f.
  - **F15 is fixed.** Entry 18 now names everything F6 lists, says what the one session did and did not try, and says what `20261227-neutral-workflow` covers.
  - **The facts of entry 18, checked against the files.**
    - `workflow/system-prompt.md` line 16 describes `evidence_search` as searching CloudTrail events. Correct.
    - `adapters/claude-code/prompt-preamble.md` line 36 says "to size CloudTrail queries first". Correct.
    - `workflow/system-prompt.md` lines 45 to 51 describe `coverage` as the counts of one source. Correct.
    - Neither prompt names `classes`, `searched` or `notSearched`, or says that two logs can record one action. Correct: both were read in full.
    - The tool descriptions say all four. Correct: `CLASSES` and `COVERAGE_OF_EACH` in `tools/src/tools.ts`.
    - All three calls of the session in `test-results.md` had `actor`. Correct.
    - `20261227-neutral-workflow` is in the backlog and depends on `compact-results` and `list-sources`. Its AC-1 does not cover the preamble, and none of its criteria asks for the search over all classes. Correct.
    - The type `open-question` with "To switch" is what `.aidlc/resources/rules/unattended.md` asks. Leaving the criterion alone is what `.aidlc/resources/rules/departures.md` asks.
    - One sentence is slightly generous: that the session reported the results correctly. The session had no occasion to read a `coverage` list for several sources. The next sentence of the entry says what the session did not try, so a reader is not misled.
  - **F6.** Still correct, still `major`, and rightly left to a person. The merge must wait for the answer to entry 18, as the release plan now says. F19 adds one sentence of the prompt to what that person should see.
  - **removing-a-feature.** As F16 says. The leftover behaviour is F6, and one description that outlived its meaning is F19.
  - **secure-defaults.** See F18.
  - **accessibility, api-conventions, lessons-digest.** As F9 says. Nothing since the second pass touches a page or an endpoint, and the digest is still a stub.
  - **Style guide.** 2-space indentation and camelCase throughout.
  - **Constitution and decision register.** There is neither.
- **Suggestion:** None.
- **Status:** open

## F22: No findings — compliance, third pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance packs
- **Issue:** No pack is installed, as the brief says, and it carries no compliance check result. There are no controls to apply and no `code-review.md.compliance.md` to write.
- **Suggestion:** None.
- **Status:** open

## F23: No findings — security, fourth pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (93a1441..897f5ee)
- **Issue:** The whole change was read again from the merge base, against `.aidlc/guidance/secure-defaults.md`. Nothing new was found.
  - **F1 stays fixed.** `classes` in `tools/src/tools.ts` still has `.max(EVENT_CLASSES.length)`. The case in `strict-arguments.test.ts` that cites "code-review F1 of 20261227-neutral-tools" accepts seven names and refuses eight, for both tools.
  - **Trust boundaries.** They are the ones F2 names. e37f79c changes the text of two tool descriptions, one test, the README, the mapping document and two records. 897f5ee changes only `code-review.md.review.md`. Neither adds a boundary, an argument or a code path.
  - **Scope authorization.** e37f79c touches the words about `scopes.found`, not the code behind it. Statuses are still given only in `tools.ts`, through `policy.statusOf(source, scope)`, and each event of a search over several sources gets the status of its own source. The new text makes the description claim less, which is the safer direction.
  - **Secrets.** Every answer still leaves through `json()` and every error through `withoutSecrets`. No secret was found in the diff or in the stored JSON sampled again.
  - **Dependencies.** `git diff --stat main...HEAD` is empty for `evidence/`, `package.json`, the lock file and `.github`. The brief reports `npm audit` with 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F24: No findings — adversarial, fourth pass [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change, 25 commits; e37f79c against F19
- **Issue:** What was checked:
  - **F19 is fixed.**
    - `tools/src/tools.ts` now builds the sentence with `scopesOf`. `SCOPES` keeps the old text for the seven tools that read one source.
    - `SCOPES_OF_EACH` says "each searched source as a whole, but none of a source that is not in `searched`", and only `evidence_search` and `evidence_aggregate` use it.
    - The text matches the code: `searched` passes to `scopesField` only the sources that `selectClasses` keeps.
    - README.md, "Evidence scope", and `docs/ocsf-aws-mapping.md`, "Where evidence comes from", were corrected in the same commit.
  - **Its test.** `across-classes.test.ts`, "the list of scopes", cites "code-review F19 of 20261227-neutral-tools".
    - With a DNS log from another account, a search by `actor` and a grouping by `actor` list only the CloudTrail account.
    - An unfiltered search, and one with `contains`, list both accounts.
    - Both descriptions must hold the new sentence and not the old one, and `dns_search` must keep the old one.
    - The brief says the test failed on the old `tools.ts` at the description assertion. That agrees with the code: the behaviour was there before, and only the text changed.
  - **F3, F4 and F12 stay fixed.** The assertion in `answer-size.test.ts`, the throwing `levelFor` with its case in `before-neutral-names.test.ts`, and "Large bundles" in `docs/ARCHITECTURE.md` are as F13 and F20 describe.
  - **Check results.**
    - macOS, Node 24.15.0, on the content of e37f79c: `npm run build` exit 0, and `npm test` 58 files, 2187 of 2187 passed.
    - Linux, `node:22`, fresh clone of 897f5ee: `npm ci`, build and tests, 2186 passed and 1 skipped. This settles what F20 left unconfirmed for Linux.
    - The one test added since the third pass accounts for the count.
    - Unconfirmed on e37f79c: `npm run benchmark` was not repeated. Since the last run on 4a099f7, the only source change is the text of two descriptions, which no search reads.
  - **Criteria.** AC-1 to AC-27 were read against the code a fourth time, with `searched-sources.ts`, `local-bundle.ts` and `tools.ts` in full and the diffs of the other sources. Nothing new.
  - **Stored answers.** Sampled again: `without-the-filter.json` and `every-class-actor.json` of the demo bundle, and `every-class-by-region.json` of the sample bundle. They agree with the code, including an empty `scopes.found` when no source is searched. `git log` still shows only 6b122ea for `evaluation/before-neutral-names/`.
  - **Hunk tracing.** Each hunk of e37f79c traces to F19. It also carries the findings of the third pass and the change to entry 18. 897f5ee changes two status lines. No untraced hunk.
  - **A small point, not a defect.** `scope-answers.test.ts` still has a case named "lists every scope of the source, whatever the filters and the limit". For `evidence_search` it runs with the CloudTrail classes and with filters every class has, so it holds.
- **Suggestion:** None.
- **Status:** open

## F25: docs/ARCHITECTURE.md still says that a filter cannot hide a scope [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** docs/ARCHITECTURE.md, "Evidence scope", item 2 (lines 80-81)
- **Issue:** The item says: "`scopes()` gives every scope in a whole source, so that a filter cannot hide one." This is the claim that F19 corrected in the tool descriptions, the README and the mapping document.
  - The first half is still true of the backend method.
  - The conclusion is not true of an answer of `evidence_search` or `evidence_aggregate`. A filter that a class lacks, `classes`, or a `mode` without the field leaves the source out, and its scopes with it.
  - `.aidlc/guidance/removing-a-feature.md`, step 2, says to read each file in full for text "that make sense only if the feature still exists". T9 and AC-22 put this file on the list.
  - e37f79c corrected two documents and not this one. A search for the words of the README sentence does not find it, because the wording differs.
  - No answer is wrong. A developer or analyst who reads this section takes a filtered answer for the full list of scopes.
- **Suggestion:** Add to item 2 that the two tools that search several sources list the scopes of the sources in `searched`, and none of a source that a filter leaves out. No test can show this: only a document changes.
- **Status:** resolved (45da208) — no test, because only a document changed.

## F26: The spec delta leaves a requirement in place that this change makes untrue [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/state/20261227-neutral-tools/requirements.md, "Spec delta"; .aidlc/specs/evidence-access.md, "Requirement: Report the scope of every piece of evidence" and "Requirement: Count records that could not be read"
- **Issue:** `.aidlc/specs/evidence-access.md` says what the system does, and is "changed only by folding a finished instance's spec delta". The delta of this instance adds four requirements and modifies two. It does not modify two others that the change alters.
  - **Scopes.** The spec says: "Each evidence result also counts the records of every scope in the whole source, whatever the filters." For `evidence_search` and `evidence_aggregate` this is the sentence F19 found wrong. AC-12 agreed the new behaviour: scopes are given for each searched source.
  - **Coverage.** The spec says that "every answer from that source includes `coverage` with the three counts". In the two event tools `coverage` is now a list with an entry per source, and a source that a filter leaves out has none.
  - The added requirement "Search all event classes at once" does say that the answer names every searched source "with its scopes and its unreadable records". But a fold adds it beside the old sentences and leaves them as they are.
  - After the fold, the spec states the claim that e37f79c removed from the tool descriptions. Step 4 of `.aidlc/skills/aidlc-code-review.md` asks that a corrected claim is corrected in every copy in the instance's records. The delta is the copy that reaches the spec.
  - No code or answer is affected.
- **Suggestion:** Add two `MODIFIED` entries to the delta, each with its `Base:` line as the other two have, that restrict the sentences to the searched sources for the two event tools. No criterion changes. It alters a completed `requirements.md`, so make it through the amendment that `.aidlc/resources/rules/departures.md` names. If the unattended run may not amend, add the point to entry 18 so that the person decides it with the prompt. No test can show this: only a record changes.
- **Status:** resolved (663bc05) — no test can show it, because only a record changed

## F27: No findings — project rules, beyond F25 and F26 [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** guidance layers, style guide, removing-a-feature, departures and unattended rules; f1be299, aafd13f and e37f79c against their findings; entry 18 of unattended-stops.md
- **Issue:** What was checked:
  - **F7 and F8 stay fixed (f1be299).** README.md says that the two event tools give `coverage` as a list with an entry for each source. `deployment-record.md` lists the changes to the shape of an answer and points to the two sections of `docs/ocsf-aws-mapping.md`.
  - **F12, F14 and F15 stay fixed (aafd13f).**
    - `docs/ARCHITECTURE.md` has the slowest of five runs and the range of the other four, and `code-complete.md` and `test-results.md` point to it.
    - `deployment-record.md` names the outdated prompt, has the step "Wait for a person to answer entry 18" before the merge, and no longer says "Deferred tasks | none".
    - Entry 18 names everything F6 lists and says what the one session did not try.
  - **The status line of F19.** It names e37f79c, and the test cites the finding. It says that the same sentence in the prompt waits for a person, which is right: AC-20 keeps prompt wording out of an unattended run.
  - **The facts of entry 18 that e37f79c changed.**
    - **Source** now names F19. Correct.
    - The new point quotes `workflow/system-prompt.md`, "Evidence scope", as saying "in the whole source, whatever your filters". Correct: lines 134 to 136.
    - "Phase 1 still tells the agent to read the scopes of each evidence tool." Correct: lines 230 to 231. The entry could add that this check stays complete, because it runs each tool without filters. The risk is a filtered answer in a later phase.
    - "state all five points". Correct: the list has five points, and `ALL_CLASSES`, `CLASSES`, `COVERAGE_OF_EACH` and `SCOPES_OF_EACH` in `tools/src/tools.ts` state each one.
    - "it counted the actions of one person correctly, but all its searches had `actor`". Correct against `test-results.md`. This replaces the wording that F21 called slightly generous.
    - **To switch** names `neutral-prompts.test.ts`. No phrase in `scope-prompt.test.ts` pins the sentence about `scopes.found`, so correcting it breaks no test there.
    - The points about `20261227-neutral-workflow` did not change, and F21 checked them.
  - **F6.** Still correct, still `major`, and rightly `open` for a person. The release plan holds the merge until entry 18 is answered.
  - **A small point for that person, not a defect.** Phase 4 and "Core assumptions" of the prompt also say "search CloudTrail". That is vendor wording, which `20261227-neutral-workflow` covers, and it describes no tool wrongly.
  - **removing-a-feature.** As F16 says. The leftovers are F6, F25 and F26.
  - **secure-defaults.** See F23.
  - **accessibility, api-conventions, lessons-digest.** As F9 says. Nothing since the third pass touches a page or an endpoint.
  - **Style guide.** The new lines in `tools.ts` and the test keep 2-space indentation and camelCase.
  - **Constitution and decision register.** There is neither.
- **Suggestion:** None.
- **Status:** open

## F28: No findings — compliance, fourth pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance packs
- **Issue:** No pack is installed, as the brief says, and it carries no compliance check result. There are no controls to apply and no `code-review.md.compliance.md` to write.
- **Suggestion:** None.
- **Status:** open

## F29: No findings — security, fifth pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (93a1441..5621190)
- **Issue:** The whole change was read again from the merge base, against `.aidlc/guidance/secure-defaults.md`. Nothing new was found.
  - **F1 stays fixed.** `classes` in `tools/src/tools.ts` still has `.max(EVENT_CLASSES.length)`. The case in `strict-arguments.test.ts` that cites "code-review F1 of 20261227-neutral-tools" accepts seven names and refuses eight, for both tools.
  - **Trust boundaries.** They are the ones F2 names. 45da208 changes four lines of `docs/ARCHITECTURE.md` and two records. 5621190 changes only status lines in `code-review.md.review.md`. Neither adds a boundary, an argument or a code path.
  - **Tool arguments.** All nine tools still go through `z.strictObject` in `registerTool`. `classes`, `mode`, `type` and `minSeverity` are fixed lists, and groups are kept in a `Map`.
  - **Scope authorization.** Statuses are still given only in `tools.ts`, through `policy.statusOf(source, scope)`. Each event of a search over several sources gets the status of its own source, and `aggregateEvents` keeps its cache of statuses for each source.
  - **Secrets.** Every answer still leaves through `json()` and every error through `withoutSecrets`. `searched` and `notSearched` hold only fixed names and counts. No secret was found in the diff or in the stored JSON sampled again.
  - **Dependencies.** `git diff --stat main...HEAD` lists no `package.json`, lock file, `.github` or `evidence/` path. The brief reports `npm audit` with 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F30: The mapping document does not list the changed order of groups with equal counts [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** docs/ocsf-aws-mapping.md, "Answers that changed to neutral names"; tools/src/backends/local-bundle.ts, `load` (the sort of `cloudTrail`) and `aggregateEvents`; .aidlc/state/20261227-neutral-tools/design.md, "Order (AC-9)"
- **Issue:** AC-22 says the mapping document "lists the changed answers". One changed answer is not in it.
  - `load` now sorts CloudTrail by the moment, and no longer by the text of the time. `aggregateEvents` returns groups with equal counts in the order of their first event. So these groups change places in a bundle whose times have an offset or cannot be read.
  - `design.md` says so and promises the row: "This changes only bundles in which times have an offset or cannot be read, and gets a row in the mapping document."
  - The table has a row for "`evidence_search`: the order of the events" only. No row names `evidence_aggregate`.
  - The diff shows the change is real. In `hide-answers.test.ts`, "keeps two groups apart that look the same", the expected groups moved from `TOKEN, TOKEN, ACCESS_KEY_ID, bob` to `TOKEN, bob, TOKEN, ACCESS_KEY_ID`, because the event without a usable time now comes first.
  - Over several sources there is a second rule that no document states. Groups are made source by source, so equal counts come in the order `cloudTrail`, `s3Access`, `dns`, `flowLogs`, and not in the order of the moment.
  - No count is wrong. AC-23 holds: the frozen groups of both bundles are compared in their order, and `npm test` on e37f79c passed 2187 of 2187.
- **Suggestion:** Add a row to "Answers that changed to neutral names" for `evidence_aggregate`: groups with equal counts follow the first event by moment, events without a usable time first, and over several sources the order of the sources. No test can show this: only a document changes.
- **Status:** resolved (264b672) — no test, because only a document changed.

## F31: No findings — adversarial, beyond F30 [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change, 27 commits, 266 files; 45da208 and 5621190
- **Issue:** What was checked:
  - **F3, F4, F12 and F19 stay fixed.**
    - `answer-size.test.ts` asserts fewer than 1000 events for each class.
    - `levelFor` in `before-neutral-names.test.ts` throws for a score without a level, and its case cites code-review F4.
    - "Large bundles" in `docs/ARCHITECTURE.md` has the slowest of five runs.
    - `SCOPES_OF_EACH` is used by the two event tools only, and "the list of scopes" in `across-classes.test.ts` cites code-review F19.
  - **Check results.**
    - macOS, Node 24.15.0, e37f79c: `npm run build` exit 0, and `npm test` 58 files, 2187 of 2187 passed.
    - Linux, `node:22`, fresh clone of 897f5ee: build and tests, 2186 passed and 1 skipped.
    - Unconfirmed on 5621190: the brief has no result for the current HEAD. `git diff e37f79c HEAD --stat` shows only `docs/ARCHITECTURE.md` outside `.aidlc/state/20261227-neutral-tools/`. Tests do read that file: `neutral-prompts.test.ts`, `scope-docs.test.ts`, `evidence-honesty-docs.test.ts`, `guides.test.ts` and two more. I read the first three against the new text and none of their phrases is touched. `npm run build` and `npm test` on 5621190 settle it.
    - Unconfirmed on 5621190: `npm run benchmark` was last run on 4a099f7. No source that a search reads changed since.
  - **Criteria.** AC-1 to AC-27 were read against the code a fifth time. `tools.ts`, `searched-sources.ts`, `local-bundle.ts` and `gaps.ts` were read in full, and the diffs of the other sources and of every test. The paths traced by hand:
    - `selectClasses` and `neededBy` against the table of AC-10, also for empty text, `errorsOnly: false` and `mutatingOnly: false`.
    - `withGaps` names a gap by the key of the field table, so `notProvided` uses the new names (AC-4), also `actor` for a data access without a requester.
    - `severityLevelOf` gives Unknown for Other (99) and for a missing level, and `unknownSeverityLeftOut` is counted before the limit.
    - `byMoment` at loading and in `searchEvents`: a missing time sorts first, and the sort is stable.
    - The split of a group in `sources`, and the status of each event from its own source.
  - **Stored answers.** Sampled again: `without-the-filter.json` and `min-severity.json` of the sample bundle, `every-class-gap.json` and `every-class-by-region.json` of the demo bundle, and the first 40 frozen queries. They agree with the code. `git log` still shows only 6b122ea for `evaluation/before-neutral-names/`.
  - **Hunk tracing.** The change to `docs/ARCHITECTURE.md` in 45da208 traces to F25, and entry 19 to F26. The rest of 45da208 and all of 5621190 are the fourth-pass findings and their status lines. Earlier blocks are in place. No untraced hunk.
  - **Small points, not defects.**
    - `docs/ARCHITECTURE.md` still says that `aws-shape.ts` "is temporary: Stage 2 removes it". This instance is in Stage 2 and extends that file. F20 named the same passage.
    - `code-complete.md` lists one difference from the design. `matches` also lost its window argument, which moved into `isMatch`.
- **Suggestion:** None.
- **Status:** open

## F32: The accepted risk of F26 does not reach the person who can correct it [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/state/20261227-neutral-tools/unattended-stops.md, entries 18 and 19; .aidlc/state/20261227-neutral-tools/deployment-record.md, "Steps, in order" and "Checklist"
- **Issue:** I judged the `accepted-risk` of F26 against the files.
  - **The risk itself is acceptable.**
    - F26 is `minor`, and step 4 of `.aidlc/skills/aidlc-code-review.md` allows `accepted-risk` with a reason for it.
    - The reason holds. No code or answer is affected, and the added requirement "Search all event classes at once" states the right behaviour.
    - `.aidlc/skills/aidlc-requirements.md`, "Amending a Completed Phase", says that from testing onwards the amendment needs `--confirm`, "which only a person can give". So an unattended run cannot make it.
  - **The hand-off is incomplete.** This is the gap F14 found for entry 18, one entry later.
    - Entry 19 makes its correction depend on the answer to entry 18: "If the answer to entry 18 is to amend AC-20, add two `MODIFIED` blocks to the delta in the same amendment."
    - Entry 18 does not name entry 19. Its "To switch" list ends with the test in `neutral-prompts.test.ts`.
    - `deployment-record.md` names only entry 18, in step 4 and in the checklist row "Deferred tasks".
    - So a person who answers entry 18 from the release plan amends AC-20 and never sees that the same amendment should carry the two blocks.
  - **The type hides it.** Entry 19 has **Type:** `interpretation`. `.aidlc/resources/rules/unattended.md` defines that as "how an unclear requirement was read", and `open-question` as "needs a person". Nothing here was unclear, and the entry itself says that only a person can confirm the amendment. Entries 3 to 13 show that the autopilot watcher keeps an `interpretation` without a person.
  - **The other branch has no owner.** "Otherwise the next instance that changes these requirements can correct them." No roadmap item or record tells that instance. `.aidlc/specs/evidence-access.md` then keeps two sentences that the added requirement contradicts.
- **Suggestion:** Carry entry 19 to the person with entry 18. Add the two `MODIFIED` blocks to "To switch" in entry 18. Name entry 19 in step 4 and in the checklist of `deployment-record.md`. Set the type of entry 19 to `open-question`, or say in it why a person need not see it. For the case that AC-20 stays, say where the correction is recorded. No test can show this: only records change.
- **Status:** resolved (264b672) — no test, because only records changed.

## F33: No findings — project rules, beyond F32 [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** guidance layers, style guide, removing-a-feature, departures and unattended rules; 45da208 against F25; entries 18 and 19 of unattended-stops.md
- **Issue:** What was checked:
  - **F25 is fixed (45da208).**
    - `docs/ARCHITECTURE.md`, "Evidence scope", item 2, now says that a filter cannot hide a scope "of a source that was read".
    - It adds that `evidence_search` and `evidence_aggregate` read several sources, that `classes` or another filter can leave a whole source out, and that its scopes are then not in the answer.
    - This agrees with `SCOPES_OF_EACH` in `tools/src/tools.ts`, with README.md, "Evidence scope", and with `docs/ocsf-aws-mapping.md`, "Where evidence comes from".
    - The status line gives the reason no test was added, and it holds.
  - **Other copies of the claim.** `git log -S` for the wording of the claim finds it in `tools/src/tools.ts`, `tools/src/types.ts`, `local-bundle.ts`, README.md, the mapping document, the prompt and the spec.
    - The first three describe the backend method or one source, and are true.
    - The two documents were corrected in e37f79c.
    - The prompt waits with entry 18, and the spec is F26.
  - **F7, F8, F14 and F15 stay fixed.** As F27 says. `deployment-record.md` still has the step "Wait for a person to answer entry 18" before the merge.
  - **F26.** Judged in F32: the risk is acceptable, and its hand-off is not complete.
  - **F6.** Still correct, still `major`, and rightly `open` for a person. AC-20 and `roadmap-item.md` keep prompt wording out of an unattended run, and `.aidlc/resources/rules/departures.md` leaves the change to the owner.
    - `workflow/system-prompt.md` line 16 and `adapters/claude-code/prompt-preamble.md` line 36 are as entry 18 quotes them.
    - Entry 18 did not change since the fourth pass, and its facts still match the files.
  - **removing-a-feature.** The prompts, README.md, `docs/ARCHITECTURE.md`, `workflow/README.md`, the changed part of `docs/product/manual.html` and the changed sections of the mapping document were read in full. Old names remain only where they explain an earlier change, as entry 13 says. The leftovers are F6, F26 and F30.
  - **secure-defaults.** See F29.
  - **accessibility, api-conventions, lessons-digest.** As F9 says. Nothing since the fourth pass touches a page or an endpoint.
  - **Style guide.** No source line changed since the fourth pass. The new code keeps 2-space indentation and camelCase.
  - **Constitution and decision register.** There is neither.
- **Suggestion:** None.
- **Status:** open

## F34: No findings — compliance, fifth pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance packs
- **Issue:** No pack is installed, as the brief says, and it carries no compliance check result. There are no controls to apply and no `code-review.md.compliance.md` to write.
- **Suggestion:** None.
- **Status:** open

## F35: No findings — security, sixth pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (93a1441..69896fb)
- **Issue:** The whole change was read again from the merge base, against `.aidlc/guidance/secure-defaults.md`. Nothing new was found.
  - **F1 stays fixed.** `classes` in `tools/src/tools.ts` still has `.max(EVENT_CLASSES.length)`. The case in `strict-arguments.test.ts` that cites "code-review F1 of 20261227-neutral-tools" accepts seven names and refuses eight, for both tools.
  - **Trust boundaries.** They are the ones F2 names. 264b672 adds one row to `docs/ocsf-aws-mapping.md` and changes two records. 69896fb changes four lines of `code-review.md.review.md`. Neither adds a boundary, an argument or a code path.
  - **Tool arguments.** All nine tools still go through `z.strictObject` in `registerTool`. `classes`, `mode`, `type` and `minSeverity` are fixed lists. Text filters are compared with `===` and `includes`, never used as a pattern or a path. Groups are kept in a `Map`.
  - **Scope authorization.** Statuses are still given only in `tools.ts`, through `policy.statusOf(source, scope)`. Each event of a search over several sources gets the status of its own source. `aggregateEvents` keeps one cache of statuses for each source.
  - **Secrets.** Every answer still leaves through `json()` and every error through `withoutSecrets`. `searched` and `notSearched` hold only fixed names and counts. No secret was found in the source, tests, prompts and docs, or in the stored JSON sampled again.
  - **Subprocess.** `before-neutral-names.test.ts` starts `process.execPath` with fixed arguments in a compiled copy. No input reaches the command.
  - **Dependencies.** `git diff --stat main...HEAD` lists no `package.json`, lock file, `.github` or `evidence/` path. The brief reports `npm audit` with 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F36: No findings — adversarial, sixth pass [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change, 29 commits, 266 files; 264b672 against F30
- **Issue:** What was checked:
  - **F30 is fixed (264b672).** "Answers that changed to neutral names" in `docs/ocsf-aws-mapping.md` has a new row for `evidence_aggregate`, the order of groups with equal counts. Both columns match the code.
    - Before: the order of the first CloudTrail event, by the time as text. `main` sorted CloudTrail with `timeText.localeCompare`.
    - Now: `load` sorts only CloudTrail, with `byMoment`, and a missing time counts as `-Infinity`. `aggregateEvents` goes through the sources in the order of `SEARCHED`: `cloudTrail`, `s3Access`, `dns`, `flowLogs`. The other three keep the order of their files, and the sort by count is stable.
    - `design.md`, "Order (AC-9)", promised this row.
    - The status line gives the reason no test was added, in the form that F7, F8, F12 and F25 used.
  - **F3, F4, F12 and F19 stay fixed.**
    - `answer-size.test.ts` asserts fewer than 1000 events for each class.
    - `levelFor` in `before-neutral-names.test.ts` throws for a score without a level.
    - "Large bundles" in `docs/ARCHITECTURE.md` has the slowest of five runs.
    - `SCOPES_OF_EACH` is used by the two event tools only, and "the list of scopes" in `across-classes.test.ts` cites code-review F19.
  - **Check results.**
    - macOS, Node 24.15.0, on the content of 264b672: `npm run build` without errors, and `npm test` 58 files, 2187 of 2187 passed. The brief gives no exit code. The count is that of the fourth pass, which fits: no test was added since.
    - Unconfirmed on 264b672 for Linux: the last run was on 897f5ee. Since then only `docs/ARCHITECTURE.md` and `docs/ocsf-aws-mapping.md` changed outside `.aidlc/`, and tests read both. `npm ci`, `npm run build` and `npm test` in the `node:22` container on 264b672 settle it.
    - Unconfirmed on 264b672: `npm run benchmark` was last run on 4a099f7. No source that a search reads changed since.
  - **Criteria.** AC-1 to AC-27 were read against the code a sixth time. The full source diff, every new test and the diff of every changed test were read. The paths traced by hand:
    - `selectClasses` and `neededBy` against the table of AC-10.
    - `isMatch` with `classes`, and the comparator `byMoment`.
    - `readOnlyOf` for data access.
    - `severityLevelOf`, and the order by level and then score.
    - `searched` in `tools.ts`: the sources, `knownScopes`, and `coverageOfEach`.
  - **Design against the code.** `design.md` was read for promises not kept. The only differences are the missing `groupOf`, which `code-complete.md` names, and `.max(...)` on `classes`, which F20 names.
  - **Stored answers.** Sampled: `every-class-actor.json` and `every-class-by-region.json` of the demo bundle, `without-the-filter.json` and `min-severity.json` of the sample bundle, and the first frozen queries. They agree with the code. `git log` still shows only 6b122ea for `evaluation/before-neutral-names/`.
  - **Hunk tracing.** In 264b672 the row traces to F30, and the changes to entries 18 and 19 and to `deployment-record.md` trace to F32. The rest is the fifth-pass blocks. 69896fb changes the headings and status lines of F30 and F32. F1 to F34 are in place. No untraced hunk.
  - **Small points, not defects.**
    - The new row is pinned only in part. `hide-answers.test.ts` asserts the order of equal groups inside CloudTrail, and the test of AC-11 inside the S3 access log. No test asserts the order between sources.
    - `searched[].records` is the size of the whole source, also when `classes` narrows the search. `design.md` says so. The description of the tools says "its number of records", without "whatever the filters".
    - The list of differences in `deployment-record.md` names the order of events and not that of equal groups. It points to the table that has both.
- **Suggestion:** None.
- **Status:** open

## F37: No findings — project rules, sixth pass [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** guidance layers, style guide, removing-a-feature, departures and unattended rules; 264b672 against F32; entries 18 and 19 of unattended-stops.md
- **Issue:** What was checked:
  - **F32 is fixed (264b672).**
    - "To switch" in entry 18 now ends with "add the two `MODIFIED` blocks of entry 19 to the spec delta in the same amendment".
    - Entry 19 has **Type:** `open-question` and a "To switch" of its own. It names the two requirements, says to decide it with entry 18, and says that the sentences need a roadmap item of their own if AC-20 stays.
    - `deployment-record.md` names entry 19 in step 4 and in the checklist row "Deferred tasks".
    - The status line gives the reason no test was added, and it holds: only records changed.
    - A small point: no such roadmap item exists yet. The person who answers sees that in the entry.
  - **The facts of entry 18, checked against the files.**
    - `workflow/system-prompt.md` line 16 says "search CloudTrail events (management and data events)". Correct.
    - `adapters/claude-code/prompt-preamble.md` line 36 says "to size CloudTrail queries first". Correct.
    - `workflow/system-prompt.md` lines 45 to 51 describe `coverage` for one source. Correct.
    - Lines 134 to 135 say "each scope in the whole source, whatever your filters", and lines 230 to 231 tell the agent to read `scopes` of each evidence tool. Correct.
    - Neither prompt names `classes`, `searched` or `notSearched`, or says that a group can count one action from two logs. Correct: both were read in full.
    - The tool descriptions state all five points. Correct: `ALL_CLASSES`, `CLASSES`, `COVERAGE_OF_EACH` and `SCOPES_OF_EACH` in `tools/src/tools.ts`.
    - All three calls of the session in `test-results.md` had `actor`. Correct.
    - `.aidlc/roadmap/backlog/20261227-neutral-workflow.md` is in the backlog and depends on `compact-results` and `list-sources`. Its AC-1 does not cover the preamble, and no criterion asks for the search over all classes. Correct.
    - Both quoted instructions match AC-20 and `roadmap-item.md`, "Out of scope". Correct.
  - **The facts of entry 19, checked against the files.**
    - `.aidlc/specs/evidence-access.md` has both quoted sentences, under "Report the scope of every piece of evidence" and "Count records that could not be read". Correct.
    - The added requirement "Search all event classes at once" says that the answer names every searched source "with its scopes and its unreadable records". Correct.
    - The quoted instruction is the first sentence of "Amending a Completed Phase" in `.aidlc/skills/aidlc-requirements.md`. The same section says that from testing onwards `aidlc amend` needs `--confirm`, "which only a person can give". Correct.
    - A small point: a `MODIFIED` block needs its `Base:` line from `aidlc spec show`. F26 says so, and the entry does not.
  - **F6.** Still correct, still `major`, and rightly `open` for a person. AC-20 and `roadmap-item.md` keep prompt wording out of an unattended run, and `.aidlc/resources/rules/departures.md` leaves the change to the owner. The release plan holds the merge until entry 18 is answered.
  - **F26.** Still `minor`, and `accepted-risk` with a reason that holds. Entry 19 now carries it to the person.
  - **The other specs.** `.aidlc/specs/agent-instructions.md`, `reference-results.md`, `event-format.md` and `continuous-checks.md` were read. None has a sentence that this change makes untrue, so the delta lacks nothing beyond F26.
  - **F7, F8, F14, F15 and F25 stay fixed.** As F27 and F33 say. `docs/ARCHITECTURE.md`, "Evidence scope", item 2, still says that a filter can leave a whole source out.
  - **removing-a-feature.** The prompts were read in full, and the changed parts of README.md, `docs/ARCHITECTURE.md`, `workflow/README.md`, `docs/product/manual.html` and the mapping document. Old names remain only where they explain an earlier change. The leftovers are F6 and F26.
  - **`main`.** Still one commit ahead of the merge base, at 0630095, as step 1 of `deployment-record.md` says.
  - **secure-defaults.** See F35.
  - **accessibility, api-conventions, lessons-digest.** As F9 says. Nothing since the fifth pass touches a page or an endpoint.
  - **Style guide.** No source line changed since the fourth pass. The new code keeps 2-space indentation and camelCase.
  - **Constitution and decision register.** There is neither.
- **Suggestion:** None.
- **Status:** open

## F38: No findings — compliance, sixth pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance packs
- **Issue:** No pack is installed, as the brief says, and it carries no compliance check result. There are no controls to apply and no `code-review.md.compliance.md` to write.
- **Suggestion:** None.
- **Status:** open

## F39: No findings — security, seventh pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (93a1441..3af120b)
- **Issue:** The change was checked against `.aidlc/guidance/secure-defaults.md`. Nothing new was found.
  - **What was read this pass.**
    - In full: `tools/src/tools.ts`, `tools/src/backends/searched-sources.ts`, `neutral-prompts.test.ts`, `strict-arguments.test.ts`, both prompt sources, and every diff since 69896fb.
    - As a diff from the merge base: the other server sources, the prompts and the documents.
    - Not read again: the diffs of the other tests. One stored answer was sampled.
  - **F1 stays fixed (f1be299).** `classes` still has `.max(EVENT_CLASSES.length)`. The case in `strict-arguments.test.ts` cites "code-review F1 of 20261227-neutral-tools", accepts seven names and refuses eight, for both tools.
  - **Trust boundaries.** They are the ones F2 names. Since the sixth pass, 649a4f2 changes two prompt sources, the generated prompt and one test. abae54b, fd1041b and 3af120b change one paragraph of `docs/ARCHITECTURE.md` and records. None adds an argument, a code path, a file path or a subprocess.
  - **The new test code.** `neutral-prompts.test.ts` builds each `RegExp` from fixed phrases in the file and escapes them. It reads repository files only.
  - **Scope authorization.** Statuses are still given only in `tools.ts`, through `policy.statusOf(source, scope)`. The new prompt text narrows what the agent may conclude from `scopes.found`, and Phase 1 now asks for a search that leaves no source out.
  - **Secrets.** Every answer still leaves through `json()` and every error through `withoutSecrets`. None was found in the prompts, the new test, the records added since the sixth pass, or `evaluation/reference-results/sample-incident/evidence_search/without-the-filter.json`. The account in `test-results.md` is a placeholder.
  - **Dependencies.** `git diff --stat main...HEAD` is empty for `package.json`, the lock file, `.github` and `evidence/`. The brief reports `npm audit` with 0 vulnerabilities on 9c0dea7.
- **Suggestion:** None.
- **Status:** open

## F40: No findings — adversarial, seventh pass [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change, 38 commits; 649a4f2 against AC-28 and T12; abae54b, fd1041b and 3af120b
- **Issue:** What was checked:
  - **The prompt against the code (AC-28).** Each new statement in `workflow/system-prompt.md` and the preamble was compared with `tools.ts` and `searched-sources.ts`, and each holds.
    - The seven classes in the `evidence_search` entry are `EVENT_CLASSES`, and a test compares them with the schema.
    - `notSearched` holds only classes that were asked for, with the filter or grouping field they lack (`selectClasses`). A source that `classes` itself leaves out is absent from `searched`.
    - `coverage` is a list of the searched sources that are incomplete (`coverageOfEach`).
    - `scopes.found` is built from the searched sources only (`searched`). An unfiltered `evidence_search` selects all four sources, so the Phase 1 sentence is right.
    - `sources` is in a group when it holds events of several sources (`aggregateEvents`).
    - The preamble sentence is right. Grouping leaves out a class without the field, and `notSearched` names it.
  - **Nothing else in the prompt changed.** `git diff 69896fb HEAD` on the two sources shows only the places that section 7 of `design.md` lists. Every stop and rule is in place. The generated prompt has the same hunks, and the brief says `compose-prompt.sh` leaves it unchanged on fd1041b.
  - **The new tests would fail without the fix.**
    - Each of the 16 phrases must stand under its heading in the source and in the generated prompt, and the test shows that it fails when the phrase is taken out.
    - "finds one that is put back" plants the old entry, the old preamble sentence and two more wrong sentences, and expects each to be found.
    - The count fits: 2187 tests at the sixth pass, plus 29 new ones (16, 1, 3, 8 and 1), is 2216.
  - **Earlier fixes stay.** F3 and F4 (f1be299), F12 (aafd13f), F19 (e37f79c) and F30 (264b672). `git log -S "code-review F"` over the tests finds f1be299 and e37f79c only. F6 is judged in F41.
  - **Check results.**
    - `npm run build`, macOS, Node 24.15.0, 3af120b: exit 0.
    - `npm test`, macOS, 3af120b: 58 files, 2216 of 2216.
    - Linux, Node 22.24.0, clean clone of 3af120b: build exit 0, 2215 passed, 1 skipped.
    - `npm run benchmark` on 9c0dea7: 5.8 s and 0.36 s. `git diff --stat 4a099f7 HEAD` shows that the only server source changed since the first five runs is `tools.ts`, in e37f79c, and only its description text.
    - Unconfirmed: the tree merged with `origin/main` (0630095) was not built. Step 3 of the release plan, "Build and test" on the pull request, settles it.
  - **The benchmark paragraph (AC-27).** `docs/ARCHITECTURE.md` gives the two slow runs (1.63 and 1.79 seconds), says the cause was not proven, and gives the run at 0.36 seconds. This agrees with `test-results.md` and the brief. "On the same day" holds for the date in the table, which is in UTC. Every run is inside the targets, but two came within a quarter of a second of the limit for a search.
  - **Hunk tracing.** 649a4f2 traces to T12. The benchmark paragraph traces to T11 and AC-27. The decision file and section 7 trace to the reopened design. The edit of T9's criterion follows amendment 1. `git log` still shows only 6b122ea for `evaluation/before-neutral-names/`. No untraced hunk.
  - **Small points, not defects.**
    - The CloudTrail check works sentence by sentence. Outside the list entry of an event tool, a wrong claim split over two sentences passes. `design.md` chose this, and the last test case shows it.
    - `evidence_aggregate` accepts `limit` and returns every group. The diff shows the same before this change. The prompt now says it "has the same filters".
    - In "Evidence scope" of the prompt, the new sentence leaves one short line. It only affects the wrapping.
    - `test-results.md` has the sentence "A **class** is a kind of event" twice.
- **Suggestion:** None.
- **Status:** open

## F41: F6 is marked `resolved`, and no test cites it [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/state/20261227-neutral-tools/code-review.md.review.md, the status of F6; tools/src/__tests__/neutral-prompts.test.ts, the two `describe` blocks added in 649a4f2
- **Issue:** I disagree with the status of F6 in form, not in substance.
  - **The fix is real.** 649a4f2 does everything F6 suggested, and amendment 1 with entry 18 records the decision.
    - The `evidence_search` entry names every class and `classes`.
    - The prompt explains `searched`, `notSearched`, the `coverage` list and one action in two logs.
    - The preamble sentence is corrected, and the generated prompt is written again.
  - **The tests prove it.** They fail on the old wording, as F40 says.
  - **The citation is missing.** Step 4 of `.aidlc/skills/aidlc-code-review.md` says: "The fix commit adds a test that fails on the code before the fix and cites the finding: `code-review F3`." F6 is `major`, so the rule applies.
    - `git log -S "code-review F6" main..HEAD` over `tools` and `evaluation` finds no commit.
    - The new tests name `20261227-neutral-tools/AC-28` only.
    - The status line gives no reason either. That would not fit anyway, because a test can show this fix, and does.
  - **The effect is small.** A reader who goes from F6 to its test finds none by searching for the finding, as F1, F3, F4 and F19 allow. The exit criterion "every resolved `critical` or `major` finding has its test" is met in substance and not in the form the skill gives.
- **Suggestion:** Add a comment `// code-review F6 of 20261227-neutral-tools` above the two `describe` blocks that 649a4f2 added, in the form F1 and F19 use, and name that commit in this block. The comment changes a file outside the state directory, so steps 6 to 9 of the skill run again before the record. No wording of the prompt needs to change.
- **Status:** resolved (5465bba) — a comment only, so no test can show it

## F42: No findings — project rules, beyond F41 [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** guidance layers, style guide, removing-a-feature, departures and unattended rules; 663bc05 against F26; entries 18 to 26 of unattended-stops.md; deployment-record.md
- **Issue:** What was checked:
  - **F26 is fixed (663bc05).** The spec delta has two new `MODIFIED` blocks, each with a `Base:` line.
    - "Report the scope of every piece of evidence" counts the scopes "in each source that it searched", and says a filter can leave a source out.
    - "Count records that could not be read" says `coverage` is a list in the two event tools.
    - Against `.aidlc/specs/evidence-access.md`, each block keeps every other sentence of its requirement word for word.
    - The status line says why no test can show it, and that holds: only a record changed.
    - Unconfirmed: the two `Base:` values (c6d85ee9 and 3883a7d0). `aidlc spec show evidence-access`, or the fold itself, settles them.
  - **F6.** Fixed in content, and judged in F41.
  - **Amendment 1.** AC-20 is retired in place and AC-28 issued, with the amendment block at the end of `requirements.md`, as `.aidlc/resources/rules/departures.md` asks. The files say Rodrigo decided it on 2026-12-29 (entry 18 and the amendment's reason). I cannot check that beyond the files.
  - **Entries 21 and 22.** Both are interpretations of AC-28 that the autopilot watcher kept, not a person.
    - Entry 21 leaves the sentences about CloudTrail as a log. They name neither tool and stay true, and AC-28 allows no other wording change.
    - Entry 22 puts the five points in the system prompt only. AC-28 names the preamble too, so this reading is narrower than the words. It is reasonable: the agent reads only the generated prompt, which holds every point, and the decision is recorded in `.aidlc/knowledge/decisions/event-tools-described-once.yaml`.
  - **The release plan.** `deployment-record.md` no longer lists the prompt among the differences, and has no step that waits for a person. That agrees with entries 18 and 19. Its benchmark row matches `test-results.md` and `docs/ARCHITECTURE.md`. Step 1 names `main` at 0630095, as the brief does.
  - **Every copy of the corrected claim.** `code-complete.md`, `design.md`, `tasks.md` and `test-results.md` name AC-28 where they named AC-20. The benchmark figures agree in the three places that give the new runs.
  - **F7, F8, F14, F15, F25 and F32 stay fixed.** The README and `docs/ARCHITECTURE.md` passages are in the diff from the merge base as F27 and F33 describe them.
  - **removing-a-feature.** Both prompt sources were read from start to end. No sentence is left that makes sense only if `evidence_search` reads CloudTrail alone. The decision file names no vendor in a tool.
  - **secure-defaults.** See F39.
  - **accessibility, api-conventions, lessons-digest.** Nothing since the sixth pass touches a page or an endpoint. The layer files were not read again: F9 has them.
  - **Style guide.** The new test code keeps 2-space indentation and camelCase.
  - **Constitution and decision register.** There is neither. The eight decisions added by this change are in `.aidlc/knowledge/decisions/`, and the new one conflicts with none of the other seven.
- **Suggestion:** None.
- **Status:** open

## F43: No findings — compliance, seventh pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance packs
- **Issue:** No pack is installed, as the brief says, and it carries no compliance check result. There are no controls to apply and no `code-review.md.compliance.md` to write.
- **Suggestion:** None.
- **Status:** open

## F44: No findings — security, eighth pass [info] [open]

- **Lens**: security
- **Severity**: info
- **Section**: whole change, `git diff main...HEAD` (93a1441..54d3665, 269 files)
- **Issue**: Nothing new in this lens. What I checked, and what I did not:
  - **Since the seventh pass**: `git diff 3af120b HEAD --stat` shows two files. 5465bba adds two comment lines to `/Users/rodrigo/projects/trotline-20261227-neutral-tools/tools/src/__tests__/neutral-prompts.test.ts`, and 54d3665 changes only the findings file. Neither touches code that runs in the server.
  - **Tool arguments**: every tool is registered through `z.strictObject` in `tools/src/tools.ts`, so an unknown argument is refused. Class, severity and inventory type are enums.
  - **F1** (resolved, f1be299): confirmed. `classes` is `.min(1).max(EVENT_CLASSES.length)`. `git log -S"max(EVENT_CLASSES.length)"` names f1be299, and `strict-arguments.test.ts` cites `code-review F1`.
  - **Scope status**: it is given only in `tools.ts`, per source, as decision `scope-status-given-in-tools` requires. `scopesField` keeps the largest entry of each source and status first, so the 20-entry limit cannot drop a source's `blocked` or `outOfScope` status (at most 3 statuses for each of 4 sources).
  - **Secrets in answers**: every answer leaves through `json()` and every error through `withoutSecrets`, including the new `searched`, `notSearched`, `coverage` and `sources` fields. This agrees with decision `hide-secrets-in-finished-answer`.
  - **Secrets in the diff**: none in the source, tests, prompts, documents or the stored answers I sampled, which hold only placeholder account numbers.
  - **New surface**: no new file path built from input, no new network use and no new dependency. The only subprocess is the fixed `process.execPath` in the tour test.
  - **Dependencies and evidence**: `git log main..HEAD -- evidence package.json package-lock.json tools/package.json .github` names only 6b122ea, which does not change the package files or the workflow. `npm audit` at 54d3665 reports 0 vulnerabilities.
  - **Not read**: most of the stored JSON under `evaluation/` (three files sampled), the full generated `adapters/claude-code/prompt.md` and the full `docs/product/manual.html` (diffs only).
- **Suggestion**: None.
- **Status**: open

## F45: No findings — adversarial, eighth pass [info] [open]

- **Lens**: adversarial
- **Severity**: info
- **Section**: whole change, `git diff main...HEAD`; `requirements.md` AC-1 to AC-28; `tasks.md` T1 to T12
- **Issue**: Nothing new in this lens, and I do not disagree with the status of any earlier finding.
  - **Check results this rests on** (from the brief):
    - `npm run build` at 54d3665, macOS, Node 24.15.0: exit 0.
    - `npm test` at 54d3665, macOS: exit 0, 58 files, 2216 of 2216 passed.
    - node:22 container, clone at 54d3665: build exit 0, 2215 passed, 1 skipped (the macOS-only test).
  - **Criteria**: I traced AC-1 to AC-28 against code and tests. AC-20 is retired and AC-28 replaces it through Amendment 1.
    - The AC-10 table agrees with the `has` sets in `tools/src/backends/searched-sources.ts`.
    - `CALLS.matches` with `matchesAction` keeps the earlier CloudTrail filter behaviour.
    - `byMoment` puts untimed events first and the sort is stable.
    - `listFindings` counts `unknownSeverityLeftOut` before the limit is applied.
  - **Resolved findings confirmed against their commits**:
    - F3 (f1be299): the assertion is in `answer-size.test.ts`.
    - F4 (f1be299): `levelFor` throws in `before-neutral-names.test.ts`.
    - F12 (aafd13f): the benchmark table says "slowest of five runs".
    - F19 (e37f79c): `SCOPES_OF_EACH` is in `tools.ts`, and `across-classes.test.ts` cites the finding.
    - F30 (264b672): the row is in `docs/ocsf-aws-mapping.md`.
    - F6 (649a4f2): the prompt text is corrected in both sources and the generated prompt. Its tests cite `code-review F6` since 5465bba. Run against the three prompt files from before 649a4f2, 28 of 63 tests in `neutral-prompts.test.ts` fail, so they do not pass with the fix removed.
  - **Frozen answers**: `git log main..HEAD -- evaluation/before-neutral-names` names only 6b122ea, so they were never rewritten to fit the new code.
  - **Hunk tracing**: the hunks I read trace to T1 to T12 or to a finding's fix commit. 5465bba traces to F41. I found no option or abstraction that nothing asks for.
  - **Unconfirmed: the tree merged with origin/main (0630095) was not built.** `git merge-tree` of 9c0dea7 with it shows no conflict, and that commit on main touches only a guidance file and a retrospective. The "Build and test" job on the pull request settles it (step 3 of the release plan).
  - **Unconfirmed: `npm run benchmark` was not run on 54d3665.** The last run is on 9c0dea7 (loading 5.8 s, slowest of 41 searches 0.36 s). `git diff 9c0dea7 HEAD --stat -- tools/src` settles whether any server source changed since. The brief says none did, and from 3af120b on I confirmed it.
  - **Small points already covered by earlier blocks, none a defect**:
    - `searched[].records` is the count of the whole source also when `classes` narrows the search (F36).
    - `evidence_aggregate` accepts `limit` and ignores it, as it did before this change (F40).
    - `docs/ARCHITECTURE.md` still calls `aws-shape.ts` temporary until Stage 2 (F20, F31), which agrees with decision `aws-filters-read-events`.
    - In `docs/ocsf-aws-mapping.md`, "A filter with **None** for a class leaves the events of that class out" also covers the `limit` row if read literally. The test that compares the table with the code skips `limit`, `mode` and `classes`.
  - **Not read**: `design.md`, `roadmap-item.md`, `review-record.json`, and most of the stored JSON.
- **Suggestion**: None before release. Let the pull request's "Build and test" job finish on the merged tree before merging, as the release plan already says.
- **Status**: open

## F46: No findings — project rules, eighth pass [info] [open]

- **Lens**: project rules
- **Severity**: info
- **Section**: `.aidlc/guidance/`, `.aidlc/context/style-guide.md`, `.aidlc/knowledge/decisions/`, `.aidlc/skills/aidlc-code-review.md` step 4, the instance records
- **Issue**: Nothing new in this lens.
  - **F41** (resolved, 5465bba): confirmed. The commit adds `// code-review F6 of 20261227-neutral-tools` above the two `describe` blocks whose tests show the fix of F6 ("what the prompts say about the two event tools" and "no prompt calls an event tool a CloudTrail search"). That is the form the tests for F1 and F19 use. `git log -S"code-review F6" main..HEAD -- tools evaluation` names only 5465bba. The commit changes no behaviour, so the one-line reason in its status holds.
  - **Other resolved findings confirmed**:
    - F7 (f1be299): the coverage list is in `README.md`.
    - F8 (f1be299), F14 and F15 (aafd13f), F32 (264b672): the records agree with the code, and with entry 18 of `unattended-stops.md`, answered on 2026-12-29, and Amendment 1.
    - F25 (45da208): item 2 of `docs/ARCHITECTURE.md`.
    - F26 (663bc05): the two further MODIFIED blocks are in the spec delta.
  - **F42's open question is settled**: `aidlc spec show evidence-access` lists all four `Base:` values of the spec delta (486ad559, 917f90a4, c6d85ee9, 3883a7d0) for the matching requirements, so the two that F42 called unconfirmed are confirmed.
  - **removing-a-feature**: I read both prompt sources, `README.md`, `docs/ARCHITECTURE.md` and `evaluation/README.md` in full. A tree search at HEAD finds `query_state` and `s3_access_search` only in the mapping document, `docs/product/prd.md` and tests that refuse or translate them. `eventName` outside tests and evidence stands only where it is the field name of a raw record. Neither `start.sh` nor the adapter README holds a list of tool names to update.
  - **secure-defaults**: see F44.
  - **accessibility**: the change to `docs/product/manual.html` is text only.
  - **api-conventions**: covers REST, so it does not apply.
  - **lessons-digest**: holds no lesson.
  - **Style guide**: two-space indent, camelCase and ungrouped imports hold in the files I read.
  - **Unchanged by the branch**: `git diff --stat main...HEAD -- .aidlc/specs .aidlc/guidance .aidlc/context .aidlc/config.yaml .aidlc/roadmap .claude CLAUDE.md AGENTS.md` is empty.
  - **Decisions**: the project has no constitution and no decision register file. I read all 52 decisions on `main` and the eight this change adds, and found no contradiction. The ones that bear on the change (`scope-status-given-in-tools`, `hide-secrets-in-finished-answer`, `record-id-in-original`, `errors-only-reads-status`, `aws-filters-read-events`, `reference-results-verbatim`, `failed-sign-in-rule-in-one-item`) are kept.
  - **Release plan**: `deployment-record.md` agrees with entries 18 and 19 of `unattended-stops.md` and with the check results in the brief. `verify.command` is not set, so there is no receipt. The project has no lint or docs check.
- **Suggestion**: None.
- **Status**: open

## F47: No findings — compliance, eighth pass [info] [open]

- **Lens**: compliance
- **Severity**: info
- **Section**: compliance packs
- **Issue**: No compliance pack is installed, so there is no check to run, no result to cite and no `code-review.md.compliance.md`. I ran no compliance command this pass and rely on the brief for this.
- **Suggestion**: None.
- **Status**: open
