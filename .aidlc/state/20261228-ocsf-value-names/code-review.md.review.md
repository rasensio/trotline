---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** git diff main...HEAD at 99b5a08
- **Issue:** Nothing to report. Trust boundaries the diff touches: (1) File input: caption text read from a local OCSF checkout by `buildSchema`. `captionOf` (tools/src/__tests__/ocsf/build-schema.ts:105) refuses a caption that is absent, blank or not text. Captions are written only to `third_party/ocsf/schema.json` through `JSON.stringify` (update.ts:44, unchanged). `generate-types.ts` reads only `enum`, so no caption reaches `tools/src/ocsf/types.ts` or any code. Captions have no length limit; they come from a pinned commit whose differences are read with `git diff`, and only tests read them. (2) Deserialization: `storedSchema` still parses the repository's own file. (3) Object lookups: `namesIn` (tools/src/__tests__/ocsf/names.ts) reads classes, fields, objects and names by own property only, and the test covers `constructor` as a class and as a field. `names` is built with `Object.fromEntries` and numeric computed keys, so a key from the source cannot reach a prototype. No new file path, subprocess, query, network use, secret, authentication or authorization code. No file under the server (`tools/src` outside `__tests__`), `package.json` or the lock file differs from `main` (`git diff --numstat main...HEAD`). `ocsf-isolation.test.ts` still shows that the server reaches nothing under `__tests__` or `third_party`, which covers the new `names.ts`. No secret is in the diff. `npm audit` at 99b5a08: 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F2: README and NOTICE say the type names are "kept", but the build script composes them [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** third_party/ocsf/README.md:23-25; NOTICE:72-74; tools/src/__tests__/ocsf/build-schema.ts:266-274
- **Issue:** Both documents say "The names (captions) of enumeration values, classes, categories and types are kept". The names of `type_uid` are not text copied from the source. `buildSchema` writes each one itself as `${className}: ${caption}`, for example `Authentication: Logon`. The README's section "What was changed" is the list that NOTICE points to with "lists every change", and it does not say that these 109 strings are made by the script. A reader who searches the OCSF source at the pinned commit for `Authentication: Logon` to confirm a name may not find it. `requirements.md` ("What happens today") says the source states the joining rule; the OCSF source is not in this repository, so this pass could not confirm that.
- **Suggestion:** In the README bullet, say that the name of a type number is put together by the build script from the class caption and the activity caption, joined by ": ", as OCSF publishes it. Keep NOTICE in step (for example "the names of types are composed from them"). Update the two sentences that `ocsf-isolation.test.ts` checks in the same commit. This is a docs-only change; the existing AC-5 test covers the wording.
- **Status:** resolved (588659c)

## F3: The rebuild from the OCSF source (AC-3) has no check result in this pass [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** third_party/ocsf/schema.json; .aidlc/state/20261228-ocsf-value-names/test-results.md, Results
- **Issue:** Unconfirmed: AC-3 (the update on the pinned commit writes exactly the stored `schema.json` and `types.ts`) rests on the testing phase's record only; the brief for this pass carries no result for it. The command that settles it is `npm run ocsf:update -- <clone of ocsf-schema at 2d209039d9c476ab76e83fb58b6f99374d40a994>` followed by `git status`, at 99b5a08. What this pass could check from the diff agrees with the records: the diff of `schema.json` is 210 hunks, and each one changes `]` to `],` and adds one `names` block, with no other line removed or changed (2,499 added and 210 deleted lines, which gives 1,869 names, the figure in `code-complete.md` and `test-results.md`). `observable.type_id` lists 48 values and names only 0 and 99, so 46 have no name, as the README and `deployment-record.md` say. `tools/src/ocsf/types.ts`, `validate.ts` and `generate-types.ts` do not differ from `main` (AC-9, AC-10). The file sizes in the records (336,363 and 401,044 bytes) could not be checked with the reviewer's tools. No test compares the stored names with the source beyond the eight written by hand in `ocsf-schema.test.ts`; `design.md` accepts that for AC-3.
- **Suggestion:** Run the rebuild once more before the record is written if the brief for the re-review is to carry it; otherwise none.
- **Status:** open

## F4: Correctness, criteria, tests, records and hunk tracing: nothing else to report [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** git diff main...HEAD at 99b5a08
- **Issue:** Checked, with nothing to report beyond F2 and F3. Criteria: AC-1 and AC-2 (names after the merge, so a class's caption wins; class, category and type names; sampled names in the stored copy read as OCSF publishes them, including activity 2 as `Read` in 6003 and `Update` in 6005, and `rcode_id` 0 as `NoError` in 4003); AC-4 (six cases in `buildSchema` and one through `updateOcsf` that also checks nothing is written; `update.ts` builds before it writes); AC-5 (the stated sentences are in both documents); AC-6 (all 7 rows of the first table and all 14 rows of the second state names by hand, compared before the validator); AC-7 and AC-8 (`ocsf-names.test.ts`); AC-11 (isolation test). Edge cases in `namesIn`: unknown class, class that is no number, value with no name, missing `names`, unknown field, lists, nested objects, own-property lookups. Tests that would pass with the code removed: none found; each new test fails without `names` in the schema or without `namesIn`. Record claims checked against the code and found true: 31 new tests (716 to 747) and one new test file; 67 tests in the Okta file; the failing-test counts in both "numbers changed on purpose" tables match the rows of the two tables (for example 16 rows expect `Informational`, 17 expect `Success`, 12 are `user.session.start` rows); `docs/` has no statement about captions to correct. Check results at 99b5a08: `npm run build` exit 0; `npm test` 24 files, 747 tests passed. Hunk tracing: `build-schema.ts` and the made-up source to T1; `schema.json`, `README.md`, `NOTICE`, the stored-copy tests and the isolation test to T2; `names.ts` and `ocsf-names.test.ts` to T3; `okta-normalizer.test.ts` to T4; moving `const API` up in `ocsf-schema.test.ts` is needed by the new tests. The files under `.aidlc/knowledge/` and `.aidlc/state/` are lifecycle records, not task work. No untraced hunk.
- **Suggestion:** None.
- **Status:** open

## F5: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** git diff main...HEAD at 99b5a08
- **Issue:** Nothing to report. Checked against: `secure-defaults.md` (see F1; no dependency added, lock file unchanged); `accessibility.md` and `api-conventions.md` (no user interface and no REST API in the change); `lessons-digest.md` (no entries yet); the style guide (2-space indentation, camelCase for the project's own names; the snake_case names in the new code are OCSF field names, as in the existing code); the decision register: `ocsf-names-beside-enum` and `ocsf-names-of-whole-event` describe what the code does, and the change keeps to `generate-ocsf-types-from-schema` (one command still writes both files, `types.ts` unchanged), `ocsf-core-schema-only` (no extension added), `own-ocsf-validator` (validator unchanged) and `ocsf-mapping-checked-by-test` (`enum` is still a list). There is no `constitution.md`. The project has no lint or docs check to cite.
- **Suggestion:** None.
- **Status:** open

## F6: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance packs
- **Issue:** No pack installed, per the brief. No control was applied and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open
