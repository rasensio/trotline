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

## F7: No findings — security, second pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** git diff main...HEAD at 5820773
- **Issue:** Nothing to report. The whole change was read again from the merge base. Since the first pass, two commits were added. 588659c changes text in `NOTICE`, `third_party/ocsf/README.md`, `design.md` and `deployment-record.md`, and the expected sentences in `tools/src/__tests__/ocsf-isolation.test.ts`. 5820773 adds the findings file. Neither adds an input, a file path, a subprocess, a query, a network call, a secret, or authentication or authorization code. The trust boundaries are those F1 names, and they read the same at 5820773: `captionOf` (build-schema.ts:105-109) refuses a caption that is absent, blank or not text; names reach only `schema.json` through `JSON.stringify`; `namesIn` looks up classes, fields, objects and names by own property only. `git diff --numstat main...HEAD` over `tools`, `third_party`, `NOTICE`, `package.json` and the lock file lists only test files, the schema copy and its two documents, so no server code and no dependency changed. No secret is in the diff. Check result at 5820773: `npm audit`, 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F8: F2 confirmed: the fix in 588659c holds [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** commit 588659c; third_party/ocsf/README.md:23-27; NOTICE:72-76; tools/src/__tests__/ocsf-isolation.test.ts:47-59
- **Issue:** F2 stays `resolved`. The commit fixes it: the README now says in its own bullet that the names of `type_uid` "are put together by the build script, as OCSF defines them", and no longer lists types among the names that are kept. NOTICE says the names of event types "are put together from them". Both match `buildSchema` (build-schema.ts:266-274). The commit message cites `code-review F2`. The test: the commit changes the AC-5 test in `ocsf-isolation.test.ts` to expect the new sentences, and the brief's check result at 5820773 shows it fails with the NOTICE from before the fix put back (1 failed, 5 passed). The part of F2 the first pass could not confirm is settled by the brief: `dictionary.json:8326` in the pinned checkout says a `type_name` must match the class name and the activity name joined by ": ", so "as OCSF defines them" is true. Other copies of the claim: the commit also corrects `design.md` (component 2) and `deployment-record.md` ("What is released"). No other record says the type names are kept. `requirements.md` and `unattended-stops.md` entry 2 say the source states a name for types; `requirements.md` ("What happens today") explains that this is the joining rule, so they are not wrong. The commit also changes "The types were generated" to "The TypeScript types were generated" in NOTICE. That traces to F2: it keeps these apart from the "event types" the new sentence names.
- **Suggestion:** None.
- **Status:** open

## F9: Two knowledge entries say every allowed value has a name [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/knowledge/modules/ocsf-test-tools.yaml:4-5; .aidlc/knowledge/decisions/ocsf-names-beside-enum.yaml:4-5
- **Issue:** The module entry says the schema copy comes "with the official name of each allowed value in names beside enum". The decision entry says "names maps each value of enum to its official OCSF caption". Neither is true for `observable.type_id`: 46 of its 48 values have no name, as the README, `deployment-record.md` and the stored-copy test (`ocsf-schema.test.ts:322-323`) all say. The decision entry is also loose for `type_uid`, whose names the script puts together (F2). The code and the shipped documents are right; only these two entries overstate. A later instance reads the knowledge register before the README. `20261227-aws-normalizers` is named as the next user of the names, and it could expect a name for an observable type. A test would then show `(no name in the schema copy)`, so the mistake would be seen, not hidden.
- **Suggestion:** Add the exception to both descriptions, for example "except the values of observable.type_id other than 0 and 99", and in the decision entry say that the names of types are put together from the class and the activity. The files are outside `.aidlc/state/<instance>/`, so correct them before `aidlc verify --review` writes the record. This is a change to records only; no test can show it. Otherwise mark it `accepted-risk` with the reason.
- **Status:** resolved (d9543a4) — no test: a change to records only

## F10: Correctness, criteria, tests, records and hunk tracing, second pass: nothing else to report [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** git diff main...HEAD at 5820773
- **Issue:** The whole change was read again; nothing to report beyond F9.
  - **AC-3, which F3 left unconfirmed, now has its result.** `npm run ocsf:update -- <checkout at 2d209039d9c476ab76e83fb58b6f99374d40a994>` at 5820773: exit 0, and `git status --short` empty afterwards. The sizes F3 could not check are in the brief: 401,044 bytes, and 336,363 on `main`, as the records say.
  - **`schema.json`:** `git diff --numstat` gives 2,499 added and 210 deleted lines. The start of the `-U0` diff and a run of 260 lines in the middle were read: every hunk there changes `]` to `],` and adds one `names` block. The names read as OCSF publishes them, for example `300201` "Authentication: Logon", `300706` "User Management: Lock", `3007` "User Management", category 3 "Identity & Access Management", severity 1 "Informational". The rest of the file rests on the rebuild result and on the stored-copy test.
  - **Criteria:** AC-1, AC-2 and AC-4 (build-schema.ts:214-223 and 266-274; six cases in `buildSchema` and one through `updateOcsf` that checks nothing is written); AC-5 (F8); AC-6 (7 rows and 14 rows, each with names, compared before the validator); AC-7 and AC-8 (`ocsf-names.test.ts`); AC-9 to AC-11 (no difference from `main` in the validator, the type generator, `types.ts` or any server file).
  - **Edge cases looked at again:** a class that changes only part of an inherited value keeps the inherited caption through `merge`; a class with no caption of its own stops the build even when its parent has one; the collected observable types extend `enum` after `names` is written, so they get none; a number given as text in an event gets no entry from `namesIn`, so the comparison fails and does not pass by accident.
  - **Tests that would pass with the code removed:** none found.
  - **Check results at 5820773, clean tree:** `npm run build` exit 0 and `npm test` 24 files, 747 tests passed (macOS, Node 24.15.0); `npm ci` exit 0, `npm run build` exit 0 and `npm test` 24 files passed, 746 tests passed, 1 skipped (Linux arm64, Node 22.24.0). Linux x64 was not run; the brief leaves it to the pull request's CI, and `deployment-record.md` says so.
  - **Record claims:** the test count is still 747 after the fix, which added an expectation and no test; `test-results.md` matches the brief for both platforms; `git log -S caption` over `docs`, `README.md`, `.aidlc/context` and `.aidlc/knowledge` finds no other statement about captions to correct.
  - **Hunk tracing:** as in F4, plus the hunks of 588659c, which trace to F2 (F8). No untraced hunk.
- **Suggestion:** None.
- **Status:** open

## F11: No findings — project rules, second pass [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** git diff main...HEAD at 5820773
- **Issue:** Nothing to report. Read again: `secure-defaults.md` (F7; lock file unchanged, audit clean), `accessibility.md` and `api-conventions.md` (no user interface and no REST API in the change), `lessons-digest.md` (no entries yet), and the style guide (2-space indentation, camelCase for the project's own names; snake_case only for OCSF field names). Decision register: `generate-ocsf-types-from-schema` holds (one command writes both files, and the rebuild result shows it); `ocsf-mapping-checked-by-test` holds (`enum` is still a list, and `docs/ocsf-aws-mapping.md` is unchanged). `ocsf-core-schema-only` and `own-ocsf-validator` were not opened in this pass; the diff adds no extension and does not touch the validator. The wording of `ocsf-names-beside-enum` is F9. The fix commit breaks no rule: its changes are text and one test's expected sentences. There is no `constitution.md`, and the project has no lint or docs check.
- **Suggestion:** None.
- **Status:** open

## F12: No findings — compliance, second pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance packs
- **Issue:** No pack installed, per the brief for this pass. No control was applied and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open

## F13: No findings — security, third pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** git diff main...HEAD at 30047d0
- **Issue:** Nothing to report. The whole change was read again from the merge base. Since the second pass, two commits were added: d9543a4 changes the text of two knowledge entries, and 30047d0 adds the second pass's findings. Neither adds an input, a file path, a subprocess, a query, a network call, a secret, or authentication or authorization code. The trust boundaries are those F1 names, and they read the same at 30047d0:
  - **File input:** `captionOf` (tools/src/__tests__/ocsf/build-schema.ts:105-109) refuses a caption that is absent, blank or not text. Names reach only `third_party/ocsf/schema.json`, through `JSON.stringify`, and never `types.ts`.
  - **Object lookups:** `namesIn` (tools/src/__tests__/ocsf/names.ts) reads classes, fields, objects and names by own property only. `names` is built with `Object.fromEntries` and computed keys, so a key from the source cannot reach a prototype.
  - **Deserialization:** `storedSchema` still parses only the repository's own file.
  - **Scope of the change:** `git diff --numstat main...HEAD` over `tools`, `third_party`, `NOTICE`, `package.json`, the lock file, `docs`, the `Dockerfile` and `.github` lists only test files, the schema copy and its two documents. No server code and no dependency changed.
  - **Schema copy:** all 210 hunks of `schema.json` were read; they add only `names` blocks of short caption text. No secret is in the diff.
  - **Check result at 30047d0:** `npm audit`, 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F14: F2 and F9 confirmed: the fixes in 588659c and d9543a4 hold [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** commits 588659c and d9543a4; third_party/ocsf/README.md:23-27; NOTICE:71-75; tools/src/__tests__/ocsf-isolation.test.ts:47-59; .aidlc/knowledge/modules/ocsf-test-tools.yaml; .aidlc/knowledge/decisions/ocsf-names-beside-enum.yaml
- **Issue:** Both findings stay `resolved`.
  - **F2 (588659c), the fix:** at 30047d0 the README lists only enumeration values, classes and categories as kept, and says in its own bullet that the names of `type_uid` are put together by the build script. NOTICE says the names of event types "are put together from them". Both match `buildSchema` (build-schema.ts:266-274). `design.md` (component 2) and `deployment-record.md` ("What is released") carry the same correction, from the same commit.
  - **F2, the test:** the commit changes the AC-5 test in `ocsf-isolation.test.ts` to expect the new sentences. The NOTICE and README from before the commit do not contain them, so the test fails on the documents before the fix. It passes at 30047d0 (`npm test`, 747 passed). The citation `code-review F2` is in the commit message, not in the test, whose title names AC-5. F2 is `minor`, so this does not reopen it.
  - **F9 (d9543a4), the fix:** the module entry now says "the official names of allowed values ... the values of observable.type_id other than 0 and 99 have none". The decision entry now says that the names of `type_uid` are put together from the class and the activity, and that those values of `observable.type_id` have no name. Both agree with the stored copy: `observable.type_id` lists 48 values and names only 0 and 99 (schema.json:12473-12526). The commit message cites `code-review F9`.
  - **F9, no test:** the status line gives the reason, a change to records only. That is right: no test reads the knowledge entries.
  - **F9, other changes in the commit:** it also changes `lastVerified` in both entries and adds `metadata: {}` to the decision entry. These are fields of the record, with no effect on behaviour.
  - **F9, other copies of the claim:** none is left without its exception. The spec delta in `requirements.md` says "except most observable types". `design.md` names the gap in its table and in "What was checked first".
- **Suggestion:** None.
- **Status:** open

## F15: Correctness, criteria, tests, records and hunk tracing, third pass: nothing else to report [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** git diff main...HEAD at 30047d0
- **Issue:** The whole change was read again from the merge base; nothing new to report.
  - **`schema.json`:** the whole `-U0` diff was read this time, all 210 hunks. Each one changes `]` to `],` and adds one `names` block; no other line is removed or changed. The names of every `type_uid` block agree with the class and activity names of the same class, for example `400306` "DNS Activity: Traffic" beside activity 6 "Traffic", and `600502` "Datastore Activity: Update" beside activity 2 "Update". Fields with text values, such as the HTTP method and the TLP colour, have names too.
  - **Rebuild (AC-3):** `npm run ocsf:update -- <checkout at 2d209039d9c476ab76e83fb58b6f99374d40a994>` at 30047d0, in a clean clone: exit 0, and `git status --short` empty afterwards.
  - **Criteria:** AC-1, AC-2 and AC-4 (build-schema.ts:214-223 and 266-274, with their tests on the made-up source and the stored copy); AC-5 (F14); AC-6 (7 rows and 14 rows in `okta-normalizer.test.ts`, each with names written by hand, compared with `toEqual` before the validator, so a number the converter starts to fill fails until its name is stated); AC-7 and AC-8 (`ocsf-names.test.ts`); AC-9 to AC-11 (the validator, the type generator, `types.ts` and every server file do not differ from `main`).
  - **Expected names against the converter:** the names in both tables were compared with `tools/src/__tests__/okta/normalizer.ts` and the stored copy. They agree, for example `WARN` gives severity 99 "Other", a factor check gives activity 99 "Other", and `OTP` gives factor 7 "OTP".
  - **Edge cases looked at again in `namesIn`:** a class given as text finds the class but gives no `class_uid` entry, so the comparison fails; a number that is not allowed gives `NO_NAME`; text values are left out, as the doc comment says ("each number").
  - **Tests that would pass with the code removed:** none found.
  - **Check results at 30047d0, clean tree:** `npm run clean` and `npm run build` exit 0, and `npm test` 24 files, 747 tests passed (macOS, Node 24.15.0); `npm ci` exit 0, `npm run build` exit 0, and `npm test` 24 files passed, 746 tests passed, 1 skipped (Linux arm64, Node 22.24.0). Linux x64 was not run; `deployment-record.md` leaves it to the pull request's check and says so.
  - **Record claims:** `code-complete.md`, `test-results.md` and `deployment-record.md` match the brief and the code (24 files, 747 tests, 46 values without a name, no dependency added).
  - **Hunk tracing:** as in F4 and F10, plus d9543a4, which traces to F9, and 30047d0, which is the record of the second pass. No untraced hunk.
- **Suggestion:** None.
- **Status:** open

## F16: No findings — project rules, third pass [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** git diff main...HEAD at 30047d0
- **Issue:** Nothing to report.
  - **`secure-defaults.md`:** see F13; the lock file is unchanged and the audit is clean.
  - **`accessibility.md` and `api-conventions.md`:** not opened in this pass; the change has no user interface and no REST API.
  - **`lessons-digest.md`:** no entries yet.
  - **Style guide:** 2-space indentation, and camelCase for the project's own names; snake_case appears only for OCSF field names.
  - **Decision register:** `ocsf-names-beside-enum` and `ocsf-names-of-whole-event` now describe what the code does (F14). The other decisions were not opened in this pass. The diff still writes both generated files with one command, keeps `enum` a list, adds no extension and does not touch the validator.
  - **The two commits since the second pass** change records only and break no rule.
  - There is no `constitution.md`, and the project has no lint or docs check.
- **Suggestion:** None.
- **Status:** open

## F17: No findings — compliance, third pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance packs
- **Issue:** No pack installed, per the brief for this pass. No control was applied and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open
