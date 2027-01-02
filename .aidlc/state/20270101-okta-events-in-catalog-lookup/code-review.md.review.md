---
artifact: code-review.md
reviewer: aidlc-reviewer
---

Whole-change review, first pass. Range: `git diff main...HEAD`, merge base `dad9d9b`, HEAD `b3047dc`.
Check results are those of the brief, all on `b3047dc`: `npm run build` passed, `npx tsc --noEmit` exit 0,
`npm test` exit 0 (4842 of 4842 in 122 files), `npm audit` 0 vulnerabilities. Linux and Node 22 were not run.

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** catalog/load.ts:57-67, 109-116; catalog/lookup.ts:112-120; tools/src/tools.ts:617, 624-634
- **Issue:** Nothing to report. The one trust boundary the diff touches is user input: the argument `event` of `catalog_lookup` and of `npm run catalog:list -- --event`. It is trimmed, lower-cased and used only as the key of a `Map` (`linksByEvent.get`). It never becomes a pattern, a path, a query or a command, and `__proto__` or `constructor` find nothing in a `Map`. The new keys are made only from pack entries and the constant `SERVICES`, never from the question, so a caller cannot add a key. The diff touches no file path, subprocess, secret, sign-in, permission or deserialization, and no dependency (`package.json` and `package-lock.json` do not differ from `main`; `npm audit` on b3047dc reports 0). No secret is in the diff. The argument still has no maximum length, which "Enforce maximum length" in secure-defaults asks for; that is as on `main`, the diff does not change it, and a 180,000-character event is answered with `noMapping` in `okta-pack.test.ts` (AC-14).
- **Suggestion:** None.
- **Status:** open

## F2: A blank before an Okta event in a pack breaks its second key [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** catalog/load.ts:64-67 (`keysOf`)
- **Issue:** Found by reading; no check result shows it. `keysOf` writes `${service}:${event}` and only then calls `eventKey`, which trims the whole text. An entry whose event has a blank before it, such as `" user.session.start"`, gets the keys `user.session.start` and `okta: user.session.start`. So `Okta:user.session.start` gives `noMapping` although the link exists, which is the fault this instance removes. `catalog/README.md:49` and `catalog/types.ts:71-74` say that blanks around an event in a pack do not matter, and `check-packs.ts` (`isText`, `linkKey`) accepts such an entry. No entry of `okta.json` has one today: the comparison with `evidence_search` would fail if it had.
- **Suggestion:** Trim the event before the service is put before it, for example `` `${service}:${event.trim()}` ``, and add a test that loads a pack entry with blanks around its event and looks it up in both forms.
- **Status:** resolved (1d6d09f)

## F3: The description of the tool still calls an event a "recorded API call" [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/tools.ts:610; requirements.md AC-2, AC-9; design.md "The description"
- **Issue:** The argument now says "Service and operation of a recorded event", and the design gives the reason: "an Okta event is not a call". Seven lines above, the description of the same tool still says "event (recorded API call -> techniques)". An agent reads both texts together, and the second one still limits the argument to API calls. `tools/src/tools.ts` is in "Files that describe the lookup", and the design chose to leave this text ("so does the description of the tool") without saying why it stays true.
- **Suggestion:** Change it to "event (recorded event -> techniques)", and extend the AC-2 test to the tool's own description. `neutral-tools.test.ts` and the stored answers do not hold this text as far as the diff shows; run `npm test` to confirm. Otherwise record in `design.md` why it stays.
- **Status:** resolved (1d6d09f)

## F4: No test fails when the next source without a service is left out of `SERVICES` [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** catalog/load.ts:61; tools/src/__tests__/okta-pack.test.ts, "is found with the service and the operation that evidence_search returns"
- **Issue:** The comparison with `evidence_search` is written for Okta only: its fixture, its pack and the source `okta`. A later pack whose events have no service loads with one line in `packs.ts`, all tests pass, and `<service>:<event>` gives `noMapping` for it: the same silent fault, for the next source. The design names this risk and relies on a comment and on one step in `catalog/README.md`. The project's own guidance prefers a comparison with an expected list to text (`changing-or-removing-a-feature.md`, step 3).
- **Suggestion:** Add a test over every pack in `PACKS`: each source whose events have no colon must have an entry in `SERVICES`, or be named in a short list of exceptions with a reason. Or mark this `accepted-risk` with that reason.
- **Status:** resolved (1d6d09f)

## F5: Hunks traced to tasks — nothing untraced that changes behaviour [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole diff against tasks.md T1 to T4
- **Issue:** What was checked. T1: `catalog/load.ts`, comments in `lookup.ts` and `types.ts`, both places in `docs/ocsf-okta-mapping.md`, `okta-pack.test.ts`, `catalog-list.test.ts`. T2: `tools/src/tools.ts:617` and its test. T3: `workflow/README.md` (sentence and diagram, stop 8), `catalog/README.md` (three places, stop 8), `.aidlc/knowledge/modules/okta-pack.yaml`. T4 and the testing phase: citations added to the titles of three existing tests, with no change to what they assert. `.aidlc/knowledge/decisions/okta-event-second-key.yaml` is named by no task; it is the record of design decision 1, and the decision register sends smaller decisions to the knowledge graph. Claims checked against the code and found true: the service `Okta` at `okta-shape.ts:47` and the application name for single sign-on at `:60-72`; `vendor-names.ts` and `mapping-packs-review.test.ts` are the only other readers of `linksByEvent`, and more keys change neither; `list.ts` counts events from the packs and not from the index; `eventsByTechnique` is filled once per link, so `otherEvents` has no `Okta:`; the AC-3, AC-4 and AC-14 tests also pass on the old code, as `test-results.md` says itself, and `code-complete.md` records a planted fault that makes the AC-4 test fail. The stored and frozen answers, the packs, `attack.json`, `ttc.json` and both package files do not differ from `main`. Not verifiable from the repository: the 1,340 answers compared by a script outside it (`code-complete.md`).
- **Suggestion:** None.
- **Status:** open

## F6: The sentence that a new source needs one line was corrected in one file and left in three [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** docs/ARCHITECTURE.md:46-47; .aidlc/knowledge/decisions/mapping-packs-registered-in-one-list.yaml; requirements.md "Spec delta"; catalog/packs.ts:1
- **Issue:** Breaks `.aidlc/guidance/changing-or-removing-a-feature.md`, step 1: "When a statement about a feature is corrected, also after a review finding, look for every other file that repeats it." Stop 8 corrected "Nothing else changes in the code" in `catalog/README.md`, because a pack without a service now also needs an entry in `SERVICES`. The same statement stays in `docs/ARCHITECTURE.md` ("A new source needs its pack and one line there"), in the knowledge decision ("a new source needs its file and one line"), and in the spec delta, which keeps "A new pack needs at most one line that registers it" and will be folded into `.aidlc/specs/technique-catalog.md`. `code-complete.md` lists `docs/ARCHITECTURE.md` as "Not changed: they name no form", which is true of the form and misses this sentence. With F4, a person who reads only one of these adds a source that has the old fault.
- **Suggestion:** Add the same condition to `docs/ARCHITECTURE.md` and to the knowledge decision (through `aidlc knowledge update`), and either word the spec delta so that it covers the second line or state in `requirements.md` why "registers it" stays true. Docs only, so no test can show it, unless F4's test is added.
- **Status:** resolved (1d6d09f). No test can show the wording of documents; the test for F4 fails when the entry that they describe is missing.

## F7: `code-complete.md` and `tasks.md` say that nothing under `evaluation/` differs from `main`, and one file does [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** code-complete.md "The stored answers (AC-11)"; tasks.md, first line; evaluation/__tests__/reference-results.test.ts:294
- **Issue:** `code-complete.md` says "`git diff main` is empty for `evidence/`, `evaluation/`, ...", and `tasks.md` says every task "changes no file under `evidence/`, `evaluation/` or `catalog/packs/`". Commit `69a86b3` (testing) then changed the title of one test in `evaluation/__tests__/reference-results.test.ts`, to cite AC-11. The change is harmless and no stored or frozen answer differs, but the record is no longer true at HEAD. `test-results.md` has the right, narrower list (`evaluation/reference-results/`, `evaluation/before-*`). The review skill asks that the records name the code that ships.
- **Suggestion:** In `code-complete.md`, replace `evaluation/` with `evaluation/reference-results/` and `evaluation/before-*`, or add that the testing phase changed one test title there. Search the other records of the instance for the same claim, as step 4 of the review skill says. Docs only, so no test.
- **Status:** resolved (1d6d09f). No test: only records of this instance changed.

## F8: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** none
- **Issue:** No pack installed. The brief says that `aidlc compliance list` shows none, so there is no check result to apply and no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open
