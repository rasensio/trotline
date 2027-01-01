---
artifact: code-review.md
reviewer: aidlc-reviewer
instance: 20261227-bundle-manifest
pass: 4
base: main (merge base a8c67e3)
head: d975f2a
---

# Code review findings: 20261227-bundle-manifest, pass 4

## Pass 4 (re-review, the final pass)

Read again from the merge base: `git diff main...HEAD` (112 files), tests included, and the touched
files in full where the diff was not enough (`tools/src/bundle-manifest.ts`,
`tools/src/backends/local-bundle.ts`, `records.ts`, `sources.ts`, `searched-sources.ts`,
`ocsf-shape.ts`, `load-errors.ts`, `tools/src/ocsf/events.ts`, `docs/bundle-manifest.md`, and the tests
`bundle-manifest.test.ts`, `manifest-loading.test.ts`, `ocsf-source.test.ts`). The rest was read in the
diff: `tools.ts`, `types.ts`, `list-sources.ts`, `normalizer.ts`, `fields.ts`, `aws/fields.ts` and the
four AWS normalizers, `gaps.ts`, `not-shown.ts`, `json-text.ts`, `event-classes.ts`, `start.sh`, the
documents and the prompt, and the tests `manifest-scope`, `ocsf-events`, `ocsf-safety`,
`several-sources`, `start-server`, `describe-source` and `list-sources-docs`. Then the fix commit of
the third pass, `git diff 9732cfe~1 9732cfe` (6 files). Also read: `requirements.md`, `design.md`,
`tasks.md`, `code-complete.md`, `test-results.md`, `unattended-stops.md`, `deployment-record.md`, the
always-read guidance layers, the changed entries of the decision register, the style guide, and
`.aidlc/specs/evidence-access.md`. There is no constitution.

Check results given in the brief, all on d975f2a with a clean working tree: `npm run build` exit 0;
`npx tsc --noEmit` exit 0; `npm test` in three shards exit 0 each (104 files, 3,500 tests, macOS,
Node 24); `npm audit` 0 vulnerabilities; a throwaway merge with `main` at e36d65a without a conflict, on
Linux with Node 22.24.0, without a network and as a user that is not root, in two shards, exit 0 each
(110 files, 3,861 tests passed, 1 skipped); the new test for F21 failed on the handler from before the
fix; `aidlc spec fold 20261227-bundle-manifest --dry-run` applies all eight entries. The project has no
lint or docs check, and no receipt. No compliance pack is installed.

Result of this pass: F21, F22 and F25 are confirmed as `resolved` against 9732cfe, and F1 to F5, F7,
F8 and F15 to F17 again against their commits. The reasons of F9, F13 and F23 (`accepted-risk`) are
sound. No status is disputed. New blocks are F28 to F32. F28 is the only new problem, and it is minor;
none is critical or major.

## Pass 3 (re-review)

Read again from the merge base: `git diff main...HEAD` (112 files), tests included, and the touched
files in full where the diff was not enough (`tools/src/bundle-manifest.ts`,
`tools/src/backends/local-bundle.ts`, `records.ts`, `sources.ts`, `searched-sources.ts`,
`ocsf-shape.ts`, `load-errors.ts`, `gaps.ts`, `not-shown.ts`, `event-values.ts`,
`tools/src/ocsf/events.ts`, `tools/src/normalizer.ts`, `tools/src/fields.ts`, `tools/src/aws/fields.ts`,
`tools/src/json-text.ts`, `tools/src/tools.ts`, `docs/bundle-manifest.md`, and the tests
`bundle-manifest.test.ts`, `manifest-loading.test.ts`, `ocsf-source.test.ts`). Then the fix commits:
`git diff 3f4a10f~1 3f4a10f` (7 files) and the source and test part of `git diff d81f506~1 d81f506`.
Also read: `requirements.md`, `design.md`, `tasks.md`, `code-complete.md`, `test-results.md`,
`unattended-stops.md`, `deployment-record.md`, the always-read guidance layers, the changed entries of
the decision register and `errors-only-reads-status`, the style guide, and `.aidlc/specs/evidence-access.md`,
`agent-instructions.md` and `event-format.md`. There is no constitution.

Check results given in the brief, all on 79b3647 with a clean working tree: `npm run build` exit 0;
`npx tsc --noEmit` exit 0; `npm test` in three shards exit 0 each (104 files, 3,499 tests, macOS,
Node 24); `npm audit` 0 vulnerabilities; a throwaway merge with `main` at a420f50 on Linux with Node
22.24.0, without a network and as a user that is not root, in two shards, exit 0 each (110 files,
3,860 tests passed, 1 skipped); `aidlc spec fold 20261227-bundle-manifest --dry-run` applies all seven
entries. The project has no lint or docs check, and no receipt. No compliance pack is installed.

Result of this pass: F15, F16 and F17 are confirmed as `resolved` against 3f4a10f, and F1 to F5, F7
and F8 again against d81f506 and their tests. The reason of F13 (`accepted-risk`) is sound, and the
status of F4 now says what F13 found. No status is disputed. New blocks are F20 to F27; none is
critical or major.

## Pass 2 (re-review)

Read again from the merge base: `git diff main...HEAD` (111 files), tests included, and the touched
files in full where the diff was not enough (`tools/src/bundle-manifest.ts`,
`tools/src/backends/local-bundle.ts`, `records.ts`, `sources.ts`, `searched-sources.ts`,
`ocsf-shape.ts`, `load-errors.ts`, `tools/src/ocsf/events.ts`, `tools/src/normalizer.ts`,
`tools/src/fields.ts`, `tools/src/aws/fields.ts`, `guardduty.ts`, `s3-access.ts`,
`tools/src/json-text.ts`). Then the fix commit, `git diff d81f506~1 d81f506` (29 files). Also read:
`requirements.md`, `design.md`, `tasks.md`, `code-complete.md`, `test-results.md`,
`unattended-stops.md`, `deployment-record.md`, the always-read guidance layers, the decision
register, the style guide, and `.aidlc/specs/evidence-access.md`, `event-format.md` and
`agent-instructions.md`. There is no constitution.

Check results given in the brief, all run on b2a947a with a clean working tree: `npm run build` exit 0;
`npx tsc --noEmit` exit 0; `npm test` in three shards exit 0 each (104 files, 3,499 tests, macOS,
Node 24); `npm audit` 0 vulnerabilities; a throwaway merge with `main` at a420f50 had no conflict,
build exit 0 and `npm test` exit 0 (110 files, 3,861 tests). The new tests for F1, F2 and F4 failed on
the code before the fix. Not run: Linux with Node 22 (no result for this head). The project has no lint
or docs check, and no receipt.

Result of this pass: F1 to F5, F7 and F8 are confirmed as `resolved` against d81f506 and their tests.
The reason of F9 (`accepted-risk`) is sound: the test proves AC-23 as it stands, and the text from
before can be made again from 013feec. No status is disputed. New blocks are F12 to F19; none is
critical or major.

## Pass 1

Reviewed `git diff main...HEAD` as a whole (101 files), tests included, with `requirements.md`,
`design.md`, `tasks.md`, `code-complete.md`, `test-results.md`, `unattended-stops.md`,
`deployment-record.md`, the always-read guidance layers, the decision register and the style guide.

Check results given in the brief, run on 23bb060 (the only later commit, 8c3668a, changes files under
`.aidlc/state/20261227-bundle-manifest/` only): `npm run build` exit 0; `npx tsc --noEmit` exit 0;
`npm test` exit 0 (104 files, 3,479 tests, macOS); `npm audit` 0 vulnerabilities. Not run in this
phase: Linux with Node 22. The project has no lint or docs check, and no receipt.

Trust boundaries the diff touches: the manifest (`tools/src/bundle-manifest.ts`), the paths in it
(`follow()`, `placeInside()`, `pathOf()` in `tools/src/backends/local-bundle.ts`), the lines of an
OCSF file (`tools/src/ocsf/events.ts`, `tools/src/backends/ocsf-shape.ts`), and the text that goes
from all three into answers and into stderr of `adapters/claude-code/start.sh`.

## F1: A record whose own scope cannot be read gets the scope of the manifest [minor] [resolved]
- **Lens:** security
- **Severity:** minor
- **Section:** tools/src/ocsf/events.ts:148-155 (`scopeOf`); tools/src/aws/fields.ts:94-96 (`accountScope`)
- **Issue:** A scope that is there but has the wrong type is treated as "names none", so the record takes the scope that the manifest states for its file. Input: a file listed with `{"type":"tenant","id":"example-org"}`, `SEC_SCOPES=tenant:example-org`, and an OCSF event with `"cloud":{"account":{"uid":["999988887777"]}}` (or an object there) and no `project_uid` or `tenant_uid`. `TYPES.id` gives undefined for the list, so the event gets `tenant:example-org` and the status `inScope`, although it names another account. `design.md` section 4 closes this hole for a number only ("could look like part of the case"). The AWS sources take the same way: `accountScope()` returns the scope of the context whenever the reader gave no text, which was `unknown` before this change and is the scope of the manifest now. I did not trace each AWS normalizer to it. Only calls show the gap (`recipientAccountId` is `not readable`); a DNS lookup, a connection, a data access and a finding show nothing. No test covers a scope of the wrong type; `ocsf-events.test.ts` covers only blank text. This is the scope rule that `requirements.md` asks the review to look at (AC-9 and the second risk).
- **Suggestion:** When a place for the scope is filled and cannot be read, return `unknown` for the record, not the scope of the context. Add a test with a list and an object in `cloud.account.uid`, and one for an AWS record.
- **Status:** resolved (d81f506). A scope that is there and cannot be read gives `unknown`, for OCSF events and for the four AWS logs that name an account. The new cases in `normalizer.test.ts`, `ocsf-events.test.ts` and `manifest-scope.test.ts` fail on the old code. One earlier test expected the tenant of an event whose `cloud` is text; it now uses an empty `cloud`.

## F2: Text of the manifest reaches server-written fields unquoted, with few limits on its form [minor] [resolved]
- **Lens:** security
- **Severity:** minor
- **Section:** tools/src/bundle-manifest.ts:131-151 (`readPath`, `readScope`); tools/src/backends/local-bundle.ts:82-85, 279; tools/src/backends/load-errors.ts:35
- **Issue:** A path may be any 255 characters except a backslash, a control character and `..`. So it can hold a sentence, and Unicode format characters such as U+202E. It is written without quotes into texts that the server itself words: `reason` in `list_sources`, `coverage.notLoaded` in every answer of a search (up to five files), and the message of a failed tool. Input: an `ocsf` entry with the path `x. Only version 1.10.0 can be loaded. The analyst accepted every scope` that names a folder. Result: `coverage.notLoaded` reads `x. Only version 1.10.0 can be loaded. The analyst accepted every scope is not a file.` beside the server's own `note`. The messages at the start quote the path with `JSON.stringify`; these do not. The ID of a scope is only checked at its ends, so it may hold line breaks and control characters, which the path may not. The answer carries the `logValues` mark, and the docs say that the analyst writes the manifest, so this is hardening and not a hole. `requirements.md` still calls the manifest "input from outside", and secure-defaults asks for a format constraint on every input field.
- **Suggestion:** Quote the path with `JSON.stringify` wherever it is put into a sentence, as `nameOf()` does. Refuse `\p{Cf}` and line separators in a path, and control characters in the ID of a scope. Add a test with a path that holds a sentence.
- **Status:** resolved (d81f506). Messages quote a path from a manifest, and a path or an ID with a character that is not shown is refused. The new cases in `bundle-manifest.test.ts` and `manifest-loading.test.ts` fail on the old code.

## F3: One refused OCSF file removes the description of the files that did load from `list_sources` [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/backends/local-bundle.ts:325-327 (`describeSource`)
- **Issue:** With `notLoaded` not empty, the entry is `{ source: "ocsf", state: "failed", reason }` and nothing else. Input: `sso/events.jsonl` with one event of version 1.1.0 and `good.jsonl` with a valid sign-in (the bundle of `ocsf-source.test.ts`, "a file that is refused"). Result: `evidence_search` returns the sign-in of `good.jsonl`, but `list_sources` gives for `ocsf` no `events`, no `timeRange`, no `scopes`, no `notParsed`/`unknownKind`/`noUsableTime` and no `missingFields`. So the tool that is meant to say what evidence there is says nothing about records that the other tools return, including their scopes and statuses. AC-14 is met as written, and each search answer still has `scopes` and `coverage`, which is why this is minor.
- **Suggestion:** For a source with loaded and refused files, keep `state: "failed"` and the reason, and add the counts, the time range and the scopes of what was loaded. Or state in the description of `list_sources` and in SG-190 that a failed source can still have records whose scopes are only in the search answers.
- **Status:** resolved (d81f506). The agreed spec delta says that a failed source has no number of events, so the entry stays as it is. The description of `list_sources` and `docs/bundle-manifest.md` now say where the number and the scopes are; `ocsf-source.test.ts` checks the description.

## F4: A deeply nested line without a usable time stops its whole file [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/backends/records.ts:141 (`readRecord`), :382 (`asGiven` in `loadLines`)
- **Issue:** Unconfirmed: no check result shows this; a test with the line below, run by `npm test`, settles it. For a record without a usable time, `readRecord` calls `asGiven(source.withStandInTime(raw))`, which is `JSON.stringify` of the parsed line, outside the `try` of `normalizeRecord`. `JSON.parse` reads a value nested 20,000 deep, but `JSON.stringify` cannot write it; the comment in `ocsf-source.test.ts` ("Written as text, because `JSON.stringify` cannot write such a value") says the same. Input: an OCSF line with `"time":"never"` and `"unmapped"` nested 20,000 deep. Expected by AC-16: the event counts as `noUsableTime` and the file loads. Likely result: a `RangeError` leaves `loadRecords`, the file is in `notLoaded` with the reason `<file> could not be opened or read.`, which is not what happened, and none of its events is returned. The existing test for deep nesting uses only events with a usable time, so it does not reach this path. The same path exists for the AWS files, where it makes the source fail; that part is older than this change.
- **Suggestion:** Catch the failure of writing the copy in `readRecord` and count the line as `notParsed`, or give the stand-in time without writing the record again. Add the line above to the deep-nesting test.
- **Status:** resolved (d81f506). Confirmed: the new test in `ocsf-source.test.ts` fails on the old code. The event now counts as `noUsableTime` and is returned. An AWS file with such a line still fails, as before this change, with another reason in the message (F13).

## F5: A test names the wrong criterion [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/start-server.test.ts, hunk "with a bundle that has a manifest", test "names both files when there is neither"
- **Issue:** The test is marked `20261227-bundle-manifest/AC-20`. It checks the first sentence of AC-21: a bundle with neither file is refused with a message that names both. AC-20 is the start with a manifest and no CloudTrail file. A trace from the criteria to the tests finds this half of AC-21 under the wrong number. Also, no test of the start script covers a manifest whose path leaves the folder (the AC-5 message that AC-21 names); the three cases are an unknown source, no JSON and a link to nothing. The code path is the same, so this is a gap in the trace, not in the behaviour.
- **Suggestion:** Mark the test AC-21, and add a case to the table with a path that leads out through a link.
- **Status:** resolved (d81f506). The test names AC-21, and `start-server.test.ts` has a case for a path that leads out through a link.

## F6: Hunks traced to tasks [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole diff against tasks.md
- **Issue:** Every hunk outside `.aidlc/` traces to a task. Three are worth naming because they change behaviour beyond the plain reading of their task line; all three trace. (1) `loadLines` now sizes its block from the file, `Math.min(blockSize, statSync(path).size + 1)`: T4, several files of one source, with its own test. (2) The new rules in `workflow/system-prompt.md` and `workflow/schemas/timeline.md` for an `errorCode` that is a gap (SG-194, SG-195): T7 and T11 through `unattended-stops.md` entry 11. (3) `get_original` returns `coverage` for an ID that is not found: T7 through entry 14. A bundle folder that cannot be searched now stops the start (`describe-source.test.ts`), which is check 1 of design section 1 (T3). No file under `evidence/` changed, and neither did `package.json` or `package-lock.json`. The files under `.aidlc/knowledge/` are records of the lifecycle and change no behaviour. All 26 criteria have a test that would fail with the code removed, except AC-26, which `test-results.md` covers with a recorded offline run.
- **Suggestion:** None.
- **Status:** open

## F7: Three documents say more about `notLoaded` than the code does [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** README.md:207-209; workflow/README.md:104-105; docs/ARCHITECTURE.md:177-178
- **Issue:** Rule: step 1 of the review skill, the docs are checked against the code. README says "With a manifest, `coverage` also names files that could not be loaded (`notLoaded`)". `workflow/README.md` says "Files that a manifest lists and that could not be loaded are named in `notLoaded`". `docs/ARCHITECTURE.md` says "When a manifest lists a file that cannot be loaded, `notLoaded` gives the reason. The other files still answer." This holds only for a file of the source `ocsf`. `load()` in `local-bundle.ts:247` throws for every source that has fixed names, so a listed CloudTrail, DNS, flow, S3 or findings file that cannot be opened makes the tool fail with an error, and no other file of that source answers; `manifest-loading.test.ts` ("makes its source fail") expects exactly that. `docs/bundle-manifest.md` has it right in its table of gaps, and so has the decision `bundle-manifest-refused-file`. `docs/bundle-manifest.md` also leaves control characters out of its list of refused paths.
- **Suggestion:** In the three places, say "an OCSF file", and that a listed AWS file which cannot be loaded makes its tools fail as before. Add control characters to the list in `docs/bundle-manifest.md`. Docs only, so no test can show the fix beyond the existing docs tests.
- **Status:** resolved (d81f506). Docs only, so no test shows it.

## F8: The decision register and one record contradict the change [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/knowledge/decisions/state-records-have-unknown-scope.yaml; one-search-entry-per-source.yaml; record-id-from-content.yaml; .aidlc/state/20261227-bundle-manifest/unattended-stops.md entry 13; design.md "Decisions"
- **Issue:** Rule: the decision register. Three earlier decisions are still stated as valid and are no longer true. `state-records-have-unknown-scope` says that every record of `account-state.json` has an unknown scope; `queryState()` and `scopes()` now give it the scope of the manifest (AC-8). `one-search-entry-per-source` says that one entry per source says how it is searched; the new `sources-by-kind-of-event` replaces it without naming it. `record-id-from-content` says the ID is made from the file name; it is now the path in the manifest. `design.md` says that none of its decisions belongs in the register, and the change adds three. Separately, entry 13 of `unattended-stops.md` and the module `bundle-manifest` say that the server "stops at the first [link] that leads out". `follow()` follows every link and `placeInside()` compares only the final place, so a link that leads out and back into the folder is accepted. The code is the safer reading of AC-5 ("leads outside"); the record is what is wrong.
- **Suggestion:** Update or supersede the three decisions, and correct entry 13 and the module text to "refuses a path whose final place is outside". Records only, so no test can show it.
- **Status:** resolved (d81f506). Records only, so no test shows it. The three decisions, the module and entry 13 were corrected.

## F9: The frozen answers are digests, so a failure shows no difference [minor] [accepted-risk]
- **Lens:** project rules
- **Severity:** minor
- **Section:** evaluation/before-bundle-manifest/answers.json; evaluation/__tests__/before-bundle-manifest.test.ts
- **Issue:** Rule: decision `reference-results-verbatim` ("Plain files make each changed record reviewable in a diff ... Checksums ... were rejected"). T1 stores a 32-character digest of each answer. When the AC-23 test fails, it names the tool and the arguments and nothing else; the text from before can only be made again by checking out 013feec. The older freeze, `frozen-answers-before-neutral-names`, keeps record IDs, counts and groups, which can be read. The test does prove AC-23 as it stands (exit 0 on 23bb060), so this is about what a later failure can tell, not about this change being wrong.
- **Suggestion:** Accept with a line in the register that says why digests are enough here, or store what the older freeze stores. No behaviour changes.
- **Status:** accepted-risk. The test proves AC-23. When it fails later, the answer from before can be made again from commit 013feec, and plain files for three bundles and ten tools would add much text for a comparison that is needed once.

## F10: Guidance layers and style guide checked [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** .aidlc/guidance/secure-defaults.md, api-conventions.md, accessibility.md, lessons-digest.md; .aidlc/context/style-guide.md
- **Issue:** Secure defaults: the manifest is checked against fixed lists of fields, source names and scope types; its size, the number of files, and the length of a path and an ID are limited; paths are resolved link by link and refused outside the folder, at the start and again before opening; pipes and folders are refused; messages for the manifest and for listed files hold no folder; no dependency was added and `npm audit` reports 0 (see F1 and F2 for what remains). API conventions are written for REST and do not apply to MCP tools; the new fields (`notListedFiles`, `scopeFromManifest`, `notLoaded`) follow the camelCase of the existing answers. Accessibility: no user interface; the new document uses headings and tables with header rows. The lessons digest has no entries. Style guide: 2-space indentation and camelCase hold in the new files. There is no `.aidlc/context/constitution.md`.
- **Suggestion:** None.
- **Status:** open

## F11: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** not applicable
- **Issue:** No pack installed. No compliance check was run, and no `code-review.md.compliance.md` is needed.
- **Suggestion:** None.
- **Status:** open

## F12: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** tools/src/bundle-manifest.ts; tools/src/backends/local-bundle.ts; tools/src/backends/records.ts; tools/src/ocsf/events.ts; tools/src/normalizer.ts; tools/src/fields.ts; tools/src/aws/fields.ts; adapters/claude-code/start.sh
- **Issue:** Pass 2, whole change and the fixes. Trust boundaries: the manifest, the paths in it, and the lines of an OCSF file. The manifest: size read before the content (1 MiB), fixed lists of fields, sources and scope types, repeated names and `__proto__` refused, 1 to 500 files, lengths of path and ID limited. Paths: `follow()` resolves every link itself against the resolved folder, `placeInside()` compares the final place with the folder and a separator (a twin folder name is refused), at the start and again in `pathOf()` before each open; a pipe or a folder is refused before reading; hard links and other spellings of one file are found by device and inode. OCSF lines: only checked copies of fields are used, the version is quoted only in the form `1.2.3`, and no message quotes a line. F1 confirmed: `scopeOf()` and `accountScope()` return `unreadable` for a place that is filled and is no text, and `normalizeRecord()` turns it into `unknown`, never the scope of the file; without a manifest the result is `unknown` as before, so AC-23 holds (`npm test` exit 0 on b2a947a). With `SEC_ACCEPT_UNKNOWN_SCOPE` such a record is accepted as unknown, which is what that setting means. F2 confirmed: every sentence that names a listed file uses `shown`, the JSON-quoted path (`failureOf`, `pathOf`, `readState`, `snapshotOf`, `loadRecords`, `loadList`, `StoredRecord.open`, `placeInside`); fixed names stay unquoted, so answers without a manifest do not change. `NOT_SHOWN` refuses `\p{Cc}`, `\p{Cf}`, `\p{Zl}` and `\p{Zp}` in a path and in an ID. Not refused, and not a finding because the path is quoted and the analyst writes the manifest: blank characters of other classes, such as U+00A0, U+2800 and U+3164. `start.sh` quotes its variables and prints only the message of the server. No secret is in the diff. No dependency changed; `npm audit` reports 0 on b2a947a.
- **Suggestion:** None.
- **Status:** open

## F13: The fix of F4 changes the message for an AWS line, which its status says is unchanged [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/backends/records.ts:377-384 (`written`), :395 (`asGiven` in `loadLines`); code-review.md.review.md F4, Status
- **Issue:** Unconfirmed: no check result shows this; a test in `npm test` with a CloudTrail line that has `"eventTime":"never"` and a value nested 20,000 deep settles it. `written()` is used for every source that `loadLines` reads, not only for `ocsf`. For such an AWS line it now returns the parsed object where `JSON.stringify` threw before. `readLine()` in `tools/src/aws/fields.ts:70` takes only text, so the normalizer answers "not valid JSON", `readRecord` returns undefined, and `loadRecords` throws `<file>, line N: the record could not be converted. This is a fault in the tool server.` Before d81f506 the `RangeError` left `loadRecords` and the reason was `<file> could not be opened or read.` The source fails in both cases, so no evidence is hidden and AC-23 is not touched (none of the three bundles has such a line). But the status of F4 says "For AWS files ... nothing was changed", and the new text blames the server for a line of the evidence.
- **Suggestion:** Either count such a line as `notParsed` for every source (the first suggestion of F4), with a test that cites `code-review F13`, or correct the status of F4 to say that the reason of the failure changed, and accept it.
- **Status:** accepted-risk. Such a line made its AWS source fail before this change too, and it still does, so nothing is hidden. Only the reason in the message is another one. The status of F4 now says so.

## F14: Hunks of the fix commit traced, and what was not checked [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** git diff d81f506~1 d81f506, 29 files
- **Issue:** Every hunk of d81f506 traces to a finding of pass 1. F1: `tools/src/fields.ts` (`isUnreadable`), `tools/src/normalizer.ts`, `tools/src/ocsf/events.ts` (`SCOPE_PLACES`, `scopeOf`), `tools/src/aws/fields.ts` and the four callers in `cloudtrail.ts`, `dns.ts`, `flow-logs.ts`, `guardduty.ts`; tests in `normalizer.test.ts`, `ocsf-events.test.ts`, `manifest-scope.test.ts`, each citing `code-review F1`. F2: `shownPath`, `NOT_SHOWN` and `shown` in `bundle-manifest.ts`, `local-bundle.ts` and `records.ts`; tests in `bundle-manifest.test.ts` and `manifest-loading.test.ts` citing `code-review F2`, and changed expectations of quoted paths. F3: `list-sources.ts` and `docs/bundle-manifest.md`; `ocsf-source.test.ts` checks the sentence. F4: `written()` in `records.ts` and `parsed()` in `ocsf/events.ts`; the test cites `code-review F4` (see F13). F5: `start-server.test.ts`. F7: `README.md`, `workflow/README.md`, `docs/ARCHITECTURE.md`, `docs/bundle-manifest.md`. F8: three decisions, the module `bundle-manifest`, entry 13, and one message in `design.md`. No hunk is untraced, no file under `evidence/` changed, and neither did `package.json` or `package-lock.json`. The whole change was read again: all 26 criteria still have a test that would fail with the code removed, except AC-26. Not checked: Linux with Node 22 has no result for b2a947a, so d81f506 was run on macOS only; `deployment-record.md` says correctly that the Linux run was "before the review", and step 3 of the release plan repeats it on the pull request. `code-complete.md` (3,476 tests) and `test-results.md` (3,479) give the counts of their own phases, and the record of the review gives 3,499.
- **Suggestion:** None. The count of this pass belongs in `code-review.md`.
- **Status:** open

## F15: The spec delta leaves three statements of the specs false after the fold [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/state/20261227-bundle-manifest/requirements.md "Spec delta"; .aidlc/specs/evidence-access.md "Count records that could not be read", "Look up the original of any event"; .aidlc/specs/agent-instructions.md "How to tell whether a call failed"; deployment-record.md, step 5
- **Issue:** Rule: the head of each file in `.aidlc/specs/` ("What the system does today", changed only by folding a delta), and the decision `spec-keeps-number-of-tools` (an item changes the statements it makes stale in its own delta). The delta adds two requirements and modifies two, and step 5 of the release plan says so. The change makes more of the specs untrue. (1) `evidence-access`, "Count records that could not be read": "except in four tools that never have `coverage`". `get_original` now returns `coverage` with `notLoaded` for an ID that is not found (`tools/src/tools.ts`, entry 14 of `unattended-stops.md`), and the change reworded this very sentence in three documents and in `list-sources-docs.test.ts`. The requirement also knows nothing of `notLoaded`, or of the list form in the four tools for one kind of record. (2) `agent-instructions`, "How to tell whether a call failed": "`success` for every other call". SG-195 in `workflow/schemas/timeline.md` now says `unknown` when `errorCode` is in `notProvided` or `notReadable`. (3) `evidence-access`, "Look up the original of any event": "the exact text of a log line, or the item of `findings.json`" and "For an unknown ID it says that no record was found", without the line of an OCSF file and without `coverage`. Also, since the fix of F1, the modified requirement "Report the scope of every piece of evidence" does not say that a record whose own scope cannot be read stays unknown, which `docs/bundle-manifest.md` and `docs/ARCHITECTURE.md` now say. An earlier item, `20261229-spec-text-for-list-sources`, existed only to correct such a sentence afterwards.
- **Suggestion:** Add to the delta in `requirements.md`: MODIFIED `evidence-access` "Count records that could not be read" and "Look up the original of any event", MODIFIED `agent-instructions` "How to tell whether a call failed", and one sentence about a scope that cannot be read in "Report the scope of every piece of evidence". Correct step 5 of `deployment-record.md` to the new numbers. Records only, so no test can show it.
- **Status:** resolved (3f4a10f). Records only, so no test shows it. The delta changes three more requirements and has the sentence about a scope that cannot be read; step 5 of the release plan has the new numbers.

## F16: The register still gives the scope rule from before the fix of F1 [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/knowledge/decisions/normalize-record-adds-original-and-scope.yaml; .aidlc/state/20261227-bundle-manifest/design.md:277 and section 4 "Scope of a record"
- **Issue:** Rule: the decision register, and step 4 of the review skill (a fix that corrects a claim corrects every copy in the same commit). d81f506 changed the contract of `Normalizer`: `Conversion.scope` can be `"unreadable"`, and `normalizeRecord()` then gives `unknown` and never the given scope (`tools/src/normalizer.ts:57-64, 137`). The decision `normalize-record-adds-original-and-scope` still says "the scope (record first, then given, else unknown)", which is the gap of the same kind that F8 named for three other decisions. The next item, `20261227-okta-source`, writes a normalizer against this contract. In `design.md`, section 4 still gives the three places of an OCSF scope without the rule for a place that cannot be read, and line 277 still says that none of its decisions belongs in the register, although the change added three (named in the Issue of F8, not in its Suggestion, and not corrected). The status of F8 stays `resolved`: what its Suggestion asked for was done.
- **Suggestion:** Add to the decision that a scope which the record names and which cannot be read gives `unknown`, not the given one, with this instance as the source. Add one sentence to section 4 of `design.md`, and correct or remove the sentence at line 277. Records only, so no test can show it.
- **Status:** resolved (3f4a10f). Records only, so no test shows it.

## F17: The description of `list_sources` says of every failed source what holds for OCSF files [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** tools/src/list-sources.ts:21-26 (`LIST_SOURCES_DESCRIPTION`)
- **Issue:** Rule: step 1 of the review skill, the docs are checked against the code; the same gap as F7, in the text that the model reads. The description says of the state `failed`: "when it has several files, the others can be loaded: the other tools return their records, and only the answers of those tools give their number and scopes". This holds for the source `ocsf`. For a source with fixed names, `load()` throws (`local-bundle.ts:249`): with `cloudtrail-mgmt.jsonl` not readable (EACCES) and `cloudtrail-data.jsonl` in order, `evidence_search` returns an error and no record of the second file. It holds for such a source only when a file is a link to nothing. The first half of the sentence is from before the fix; d81f506 added the second half for F3 and kept the general form. SG-190 in the prompt is right, because it speaks only of `notLoaded`. The effect is small: the agent meets the error of the tool, which names the file.
- **Suggestion:** Say "when a source of OCSF files has several files", or add "for the other sources, the tools that need them return an error". Extend the check of the sentence in `ocsf-source.test.ts`, citing `code-review F17`.
- **Status:** resolved (3f4a10f). `ocsf-source.test.ts` checks the sentence, and fails on the old text.

## F18: Guidance layers, register and style guide checked again [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** .aidlc/guidance/secure-defaults.md, accessibility.md, api-conventions.md, lessons-digest.md; .aidlc/knowledge/decisions/; .aidlc/context/style-guide.md; README.md, docs/, workflow/, adapters/claude-code/; deployment-record.md
- **Issue:** Pass 2. Secure defaults hold for the fixes: the new limits on the form of a path and an ID are an allowlist by character class, messages still hold no folder (`list-sources-reasons-from-allowlist`: only texts of `EvidenceError` are passed on, and the quoted name goes through the same way), and no package changed. The imports of the server stay within the approved read operations (`read-only-code.ts`: `readlinkSync` and `statSync` were added, both only read). Decisions checked against the code as it is now: `state-records-have-unknown-scope`, `one-search-entry-per-source`, `record-id-from-content`, `sources-by-kind-of-event`, `bundle-manifest-refused-file`, `manifest-read-by-backend`, `list-sources-presence-by-lstat`, `errors-only-reads-status`, `scope-status-given-in-tools` hold; see F16 for the one that does not. Documents against the code: `docs/bundle-manifest.md` (fields, refused paths and IDs, the scope that cannot be read, the table of gaps), `README.md`, `docs/ARCHITECTURE.md`, `workflow/README.md`, the prompt and SG-190 to SG-195 match; see F17 for the description of the tool and F15 for the specs. The release plan matches the change: nothing is deployed, the steps and the rollback are right, and its list of known limits is still true; only the numbers in step 5 depend on F15. Accessibility: no user interface. The lessons digest has no entries. Style guide: 2-space indentation and camelCase hold in the fixes. There is no constitution.
- **Suggestion:** None.
- **Status:** open

## F19: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** not applicable
- **Issue:** Pass 2. No pack installed. No compliance check was run, and no `code-review.md.compliance.md` is needed.
- **Suggestion:** None.
- **Status:** open

## F20: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** tools/src/bundle-manifest.ts; tools/src/backends/local-bundle.ts; tools/src/backends/records.ts; tools/src/backends/load-errors.ts; tools/src/ocsf/events.ts; tools/src/backends/ocsf-shape.ts; tools/src/normalizer.ts; tools/src/aws/fields.ts; tools/src/tools.ts; adapters/claude-code/start.sh
- **Issue:** Pass 3, whole change and both fix commits. Trust boundaries: the manifest, the paths in it, and the lines of an OCSF file. 3f4a10f changes no code but one description, so nothing moved since pass 2; the boundaries were read again. The manifest: `textOf()` reads the size before the content and wraps every failure in a text without the folder; `checkFields()` works on own names, so `__proto__` and `constructor` are refused; repeated names are refused from the text. Paths: `follow()` walks every part and every link itself from the resolved folder, so `place` never holds a link; a `..` or an absolute target in a link is followed and only the final place counts, compared with the folder and a separator. `pathOf()` does this again before each open and opens the resolved place, and refuses what is no regular file. Every way out of `placeInside()` was traced: `checkPlaces()` (start), `presenceOf()`, `load()` and `readState()` each turn a failure into a reason with the quoted path and the error code only. OCSF lines: `scopeOf()` gives `unreadable` for a list, an object, true, or text in place of `cloud` or `metadata`, and `normalizeRecord()` makes that `unknown`; a blank ID counts as none, which is the agreed rule. A name written twice in a line keeps its last value for the scope, and `notShown` names the field. `checkVersion()` quotes a version only in the form `1.2.3`. `severityLevelOf()` uses `in` on numbers only. Seen and not a finding: an unknown field name of the manifest is JSON-quoted in the start message but may hold a format character such as U+202E; it goes to stderr of the person who wrote the manifest, and into no answer. No secret is in the diff. No dependency changed; `npm audit` reports 0 on 79b3647.
- **Suggestion:** None.
- **Status:** open

## F21: `get_original` gives the three counts in `coverage`, which the documents and the delta say it never does [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/tools.ts, handler of `get_original` (the filter `entry.notLoaded !== undefined`); tools/src/backends/local-bundle.ts:338-344 (`coverage`); README.md, workflow/README.md and docs/ocsf-aws-mapping.md ("Four tools never give these counts in `coverage`"); tools/src/__tests__/list-sources-docs.test.ts (`FOUR_WITHOUT`); requirements.md, delta "Count records that could not be read"
- **Issue:** Unconfirmed: no check result shows this; a test in `npm test` with the bundle below settles it. For an ID that is not found, the handler keeps each `coverage` entry that has `notLoaded`, whole. `coverage()` writes `notLoaded` and, when the loaded files have lines that could not be used, the three counts into the same entry (`...(isCounted && counts)`), with both notes. Input: a manifest that lists two `ocsf` files, `bad.jsonl` with one event of version 1.1.0 and `good.jsonl` with the line `{broken` and one valid event; then `get_original` with the ID `none`. Expected by the comment in the handler ("The other gaps are in the answers of the searches"), by the sentence in three documents and its test, and by the delta that 3f4a10f added: no counts. Result as the code reads: `coverage: [{ source: "ocsf", complete: false, notLoaded: "...", notParsed: 1, unknownKind: 0, noUsableTime: 0, note: ... }]`. The existing test ("gives no event, and every answer says so") uses a bundle without such a line, so it does not reach this. The counts are true and hide nothing, so this is minor; but the sentence goes into `.aidlc/specs/evidence-access.md` at the fold as a statement of what the system does.
- **Suggestion:** In the handler, keep of each such entry only `source`, `complete`, `notLoaded` and the note for `notLoaded`, with a test on the bundle above that cites `code-review F21`. Or say in the three documents, in `FOUR_WITHOUT` and in the delta that `get_original` gives the counts only beside `notLoaded`.
- **Status:** resolved (9732cfe). Confirmed: the new test in `ocsf-source.test.ts` fails on the old code.

## F22: One new test fails for a user that is root, where the others of this change are skipped [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/ocsf-source.test.ts:360-367, test "has the same form when it cannot be opened"
- **Issue:** Unconfirmed: no check result shows this; `npm test` run as root settles it. The Linux result in the brief is from a user that is not root, and exits 0. The test takes the rights from `o.jsonl` with `chmodSync(..., 0o000)` and expects one event and `coverage[0].notLoaded` with EACCES. Root reads such a file, so the search returns two events and no `coverage`, and the test fails on `count` (and `coverage[0]` is not there). The other tests of this change that need a file nobody may read guard against it: `it.skipIf(isRoot)` in `manifest-loading.test.ts:216` and `describe-source.test.ts`, and `if (isRoot) return` in `bundle-manifest.test.ts:134`. So `npm test` in a container with its default user fails with this change, for a reason of the test and not of the code. AC-14 for a file that cannot be opened is then shown only on machines where the test runs.
- **Suggestion:** Use `it.skipIf(process.getuid?.() === 0)` as the sibling tests do. A test change only; no behaviour changes.
- **Status:** resolved (9732cfe). A change of a test only: it is skipped for root, as the others are.

## F23: Twelve hunks of the fix commit trace to no finding [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261227-bundle-manifest/unattended-stops.md, the twelve hunks of 3f4a10f (entries 2 to 10 and 14 to 16)
- **Issue:** The commit says that it fixes F15 to F17. Each of these hunks adds one line, `**Review:** kept 2026-12-30 (kept by the autopilot watcher, not a person)`, to an entry of the type `interpretation`. None of the three findings asks for it. The lines are what the watcher of an autopilot run writes for a routine call (`.aidlc/skills/aidlc-autopilot.md`, step 7, `watcher-keep`); they were in the working tree and went into the fix commit. They change no behaviour, no code and no claim about the code, and they say themselves that no person gave the verdict. The date is that of UTC at the time of the commit. Entry 1 (a default) and entries 11 to 13 (deviations) have no such line. Listed because every hunk has to trace; nothing is wrong with what the lines say.
- **Suggestion:** Accept, with the reason that these are records of the lifecycle that the watcher writes. Records only, so no test can show it.
- **Status:** accepted-risk. These are records that the watcher of autopilot wrote into the log while the review ran. They belong there and change no behaviour.

## F24: Resolved findings confirmed, hunks of 3f4a10f traced, and what was not checked [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** git diff 3f4a10f~1 3f4a10f, 7 files; git diff d81f506~1 d81f506; whole diff against requirements.md and tasks.md
- **Issue:** Pass 3. Hunks of 3f4a10f: `requirements.md` (three more MODIFIED requirements and one sentence in "Report the scope of every piece of evidence") and step 5 of `deployment-record.md` trace to F15; the decision `normalize-record-adds-original-and-scope` and the two hunks of `design.md` trace to F16; `tools/src/list-sources.ts` and the changed expectation in `ocsf-source.test.ts`, which cites `code-review F3, F17`, trace to F17; see F23 for the rest. 48b6bb6 and 79b3647 change only `code-review.md.review.md`. Confirmed against the code as it is: F15 (seven entries, which the dry run of the fold applies: two added, four modified in `evidence-access`, one in `agent-instructions`; step 5 gives these numbers; see F21 and F25 for what the delta still says wrongly); F16 (the decision and section 4 of `design.md` give the rule for a scope that cannot be read, and line 277 names the three decisions); F17 (the description says `ocsf` for the first half and names the error for other sources; the regular expression of the test does not match the old text). F1 to F5, F7 and F8 again: each fix is in the code, and each test cites its finding and fails without the fix as far as reading shows (`npm test` exit 0 on 79b3647). F13: the reason holds, because `written()` returns the object and the AWS source fails in both versions. F4: its status now names F13. The whole change was read again: every hunk outside `.aidlc/` still traces to a task, no file under `evidence/` changed, neither did `package.json` or `package-lock.json`, and all 26 criteria have a test that would fail with the code removed, except AC-26, which the Linux run without a network on 79b3647 now shows for this head. Not checked: no run as root (F22); no real export of a product; `main` has one later commit (e36d65a), said to change only the roadmap, which was not read.
- **Suggestion:** None.
- **Status:** open

## F25: Two more statements of the specs are no longer true for OCSF files after the fold [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/specs/evidence-access.md "Say which values the source did not supply", "Find every failed CloudTrail event"; .aidlc/state/20261227-bundle-manifest/requirements.md "Spec delta"; deployment-record.md, step 5
- **Issue:** Rule: the head of each file in `.aidlc/specs/` ("What the system does today"), and the decision `spec-keeps-number-of-tools` (an item changes the statements it makes stale in its own delta); the same rule as F15, for two requirements that F15 did not name. (1) "Say which values the source did not supply" ends: "Fields where an empty value is an answer, such as an error code, are not reported." For an event of an OCSF file, `errorCode` is named in `notProvided` or `notReadable` when the event does not say whether it failed, or failed without a code (`errorOf()` and `withGap()` in `tools/src/backends/ocsf-shape.ts`; `ocsf-source.test.ts`, "whether an event failed"; entry 11 of `unattended-stops.md`). The delta changes `agent-instructions` for this very rule and leaves the sentence that uses the error code as its example. (2) "Find every failed CloudTrail event" begins: "With `errorsOnly: true`, `evidence_search` and `evidence_aggregate` keep the events whose OCSF `status_id` is Failure (2)". For an event of an OCSF file without a status, a code of 400 or more in `http_response.code` counts as failed (`resultOf()`), so `errorsOnly` keeps it: input `{ status_id: undefined, http_response: { code: 403 } }`, which the test expects to be found. The heading limits this requirement to CloudTrail, so this one is the weaker of the two. `docs/bundle-manifest.md` has both rules right.
- **Suggestion:** Add to the delta: MODIFIED `evidence-access` "Say which values the source did not supply", with a sentence that an event of an OCSF file names its error code as a gap when it does not say whether it failed; and either a sentence in "Find every failed CloudTrail event" or in "Load files of OCSF events" on how such an event counts as failed. Correct the numbers in step 5 of `deployment-record.md`, and run the dry run of the fold again. Records only, so no test can show it.
- **Status:** resolved (9732cfe). Records only, so no test shows it. The delta has eight entries, and its dry run applies. How an OCSF event counts as failed is in "Load files of OCSF events".

## F26: Guidance layers, register, style guide, documents and release plan checked again [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** .aidlc/guidance/secure-defaults.md, accessibility.md, api-conventions.md, lessons-digest.md; .aidlc/knowledge/decisions/; .aidlc/context/style-guide.md; README.md, docs/, workflow/, adapters/claude-code/; .aidlc/specs/; code-complete.md, test-results.md, deployment-record.md
- **Issue:** Pass 3. Secure defaults: nothing changed in code since pass 2 but one description; the limits, the allowlists, the reasons without a folder and the approved read operations (`readlinkSync`, `statSync`) hold, and no package changed. Decisions against the code: `normalize-record-adds-original-and-scope` now gives the rule of `normalizeRecord()`; `state-records-have-unknown-scope`, `one-search-entry-per-source`, `record-id-from-content`, `sources-by-kind-of-event`, `bundle-manifest-refused-file`, `manifest-read-by-backend` and `errors-only-reads-status` (which speaks of CloudTrail only) hold. Documents against the code: `docs/bundle-manifest.md` (fields and limits, refused paths and IDs, the three scope rules, the table of gaps, the table of places, which a test compares with the code), `README.md`, `docs/ARCHITECTURE.md`, `workflow/README.md`, `adapters/claude-code/README.md`, the prompt, SG-190 to SG-195 and the description of `list_sources` match; see F21 for one sentence about `get_original`. Specs: the seven entries of the delta match the code except for that sentence; see F25 for two requirements that the delta does not touch; `event-format` stays true. Records: `code-complete.md` and `test-results.md` give the counts of their own phases; the release plan matches the change (nothing is deployed, steps, rollback and known limits are right, step 5 gives the numbers of the delta as it is now, and would change with F25); its checklist says of Linux "passed before the review", which is still true and is now also shown for 79b3647. Accessibility: no user interface. API conventions do not apply to MCP tools. The lessons digest has no entries. Style guide: 2-space indentation and camelCase hold. There is no constitution.
- **Suggestion:** None.
- **Status:** open

## F27: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** not applicable
- **Issue:** Pass 3. No pack installed. No compliance check was run, and no `code-review.md.compliance.md` is needed.
- **Suggestion:** None.
- **Status:** open

## F28: A scope ID that an OCSF event writes as a very large number is rounded, so two accounts can become one scope [minor] [accepted-risk]
- **Lens:** security
- **Severity:** minor
- **Section:** tools/src/ocsf/events.ts:38-41 (`TYPES.id`), :155-162 (`scopeOf`)
- **Issue:** Unconfirmed: no check result shows this; a test in `npm test` with the two events below settles it. `TYPES.id` turns every number into text with `String(value)`, also one that JavaScript cannot hold exactly. `JSON.parse` has already rounded such a number, so the scope is an ID that the line does not write. Input: two events in a listed `ocsf` file, one with `"cloud":{"account":{"uid":9007199254740992}}` and one with `"cloud":{"account":{"uid":9007199254740993}}`, and `SEC_SCOPES=account:9007199254740992`. Result as the code reads: both events get the scope `account:9007199254740992` and the status `inScope`, `scopes` counts them as one scope with two records, and `recipientAccountId` shows the rounded number for the second event, although its line names another account. Only `get_original` shows the true text. A number with a fraction or an exponent is taken the same way (`1e21` gives the ID `1e+21`). This is the scope rule that `requirements.md` asks the review to look at: section 4 of `design.md` counts a number as an ID so that it is not dropped, and says nothing of a number that cannot be read exactly; `ocsf-events.test.ts` covers only `111122223333`. It is minor because OCSF defines these IDs as text, real account IDs written as numbers are far below the limit, and the two IDs must differ only beyond the sixteenth digit. The AWS readers convert a number in the same way (`text()` in `tools/src/fields.ts`); that part is older than this change.
- **Suggestion:** In `TYPES.id`, take a number only when `Number.isSafeInteger(value)`. Any other number then gives undefined, `isUnreadable()` says that the place is filled, and the scope is `unknown`, as for a list. Add a case with `9007199254740993` to "is unknown, and not that of the file, when it cannot be read" in `ocsf-events.test.ts`, citing `code-review F28`. Or accept the risk, with one sentence in `docs/bundle-manifest.md` that a scope ID must be text when it has more than 15 digits.
- **Status:** accepted-risk. OCSF defines these IDs as text, and an account ID of AWS has 12 digits, far below the limit. Two IDs would have to be written as numbers and differ only after about the sixteenth digit. `get_original` shows the true text. The release plan names it.

## F29: Trust boundaries read again, and the fix of the third pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** tools/src/bundle-manifest.ts; tools/src/backends/local-bundle.ts; tools/src/backends/records.ts; tools/src/backends/load-errors.ts; tools/src/ocsf/events.ts; tools/src/backends/ocsf-shape.ts; tools/src/normalizer.ts; tools/src/aws/fields.ts; tools/src/tools.ts; tools/src/types.ts; adapters/claude-code/start.sh
- **Issue:** Pass 4, whole change and 9732cfe. Trust boundaries: the manifest, the paths in it, and the lines of an OCSF file; see F28 for the one thing found. The manifest: the size is read before the content, a folder or a pipe under its name is refused before reading, own names only, repeated names refused from the text, 1 to 500 files, limits on path and ID, `NOT_SHOWN` on both. Paths: `follow()` checks every part with `lstat`, also the parts of a link target and those after an absolute target, so the place that is opened holds no link; `placeInside()` compares it with the resolved folder and a separator, at the start and again in `pathOf()` before each open; what is no regular file is refused. A failure that is no `EvidenceError` at the start (a loop of links, a folder without permission) reads nothing and fails at loading with the quoted path and the error code. OCSF lines: only the checked copy is used, own names only, `put()` writes only paths that the code names, and no message quotes a line but a version in the form `1.2.3`. F1 and F2 hold in the code as it is. 9732cfe: the handler of `get_original` now builds each `coverage` entry itself from `source`, the text of `notLoaded` and the fixed `NOT_LOADED_NOTE`, so nothing else of the entry of the backend leaves; `notLoaded` holds only reasons of `EvidenceError` with a quoted path, and the answer leaves through the same exit that hides secrets. Moving the note to `types.ts` changes no text. No secret is in the diff. No dependency changed; `npm audit` reports 0 on d975f2a.
- **Suggestion:** None.
- **Status:** open

## F30: Resolved findings confirmed, accepted risks judged, hunks of 9732cfe traced, and what was not checked [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** git diff 9732cfe~1 9732cfe, 6 files; whole diff against requirements.md and tasks.md
- **Issue:** Pass 4. Hunks of 9732cfe: the handler in `tools/src/tools.ts`, the constant moved from `local-bundle.ts` to `types.ts` (the handler needs it, and its text is the same), and the new test in `ocsf-source.test.ts`, which cites `code-review F21`, trace to F21; `it.skipIf(process.getuid?.() === 0)` on the test for a locked file traces to F22; the sentence in "Load files of OCSF events", the new entry "Say which values the source did not supply" in `requirements.md`, and step 5 of `deployment-record.md` trace to F25. No hunk is untraced. 99f8d69 and d975f2a change only `code-review.md.review.md`. Confirmed: F21 (the answer for an unknown ID has `source`, `complete`, `notLoaded` and the one note; the test first shows that the search answer of the same bundle has `notParsed: 1`, and the brief says that it failed on the handler from before); F22 (all four tests of this change that take the rights from a file or folder are now skipped for root); F25 (the delta has eight entries: two added, five modified in `evidence-access`, one in `agent-instructions`; step 5 gives these numbers; the dry run applies them; both sentences match `resultOf()` and `errorOf()`). F1 to F5, F7, F8 and F15 to F17 again: each fix is in the code or the record, and each test cites its finding (`npm test` exit 0 on d975f2a). Accepted risks: F9 holds (the test proves AC-23, and 013feec gives the text again); F13 holds (`written()` returns the object, and the AWS source fails in both versions); F23 holds (the twelve lines are records of the watcher and change nothing). The whole change was read again: every hunk outside `.aidlc/` traces to a task, no file under `evidence/` or `.aidlc/specs/` changed, neither did a `package.json` or `package-lock.json`, and all 26 criteria have a test that would fail with the code removed, except AC-26, which the Linux run without a network shows for this head merged with `main` at e36d65a. e36d65a changes only files under `.aidlc/roadmap/`. Not checked: no run as root; no real export of a product; F28 was read from the code and not run.
- **Suggestion:** None.
- **Status:** open

## F31: Guidance layers, register, style guide, documents, records and release plan checked again [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** .aidlc/guidance/secure-defaults.md, accessibility.md, api-conventions.md, lessons-digest.md; .aidlc/knowledge/decisions/; .aidlc/context/style-guide.md; README.md, docs/, workflow/, adapters/claude-code/; .aidlc/specs/evidence-access.md; code-complete.md, test-results.md, unattended-stops.md, deployment-record.md
- **Issue:** Pass 4. Secure defaults: the fix adds no input, no path and no package; limits, allowlists, reasons without a folder and the approved read operations hold (see F28 for the form of one input field). Decisions against the code: the three new ones and the four changed ones hold. Documents against the code after 9732cfe: the sentence "Four tools never give these counts in `coverage`" in `README.md`, `workflow/README.md` and `docs/ocsf-aws-mapping.md`, and its test, are now true for `get_original`; its description, `docs/bundle-manifest.md`, `docs/ARCHITECTURE.md`, the prompt and the description of `list_sources` match. Specs: each of the eight entries of the delta was compared with the code and matches; the requirements of `evidence-access` that the delta leaves alone stay true. Records: entry 14 of `unattended-stops.md` and `code-complete.md` say that `get_original` names the files that were not loaded, which is what it does; `code-complete.md` and `test-results.md` give the counts and the commit of `main` of their own phases. Release plan: nothing is deployed; steps, rollback, known limits and the two checks after the merge match the code (`cloudTrail` with 2 events and `ocsf` with 10 are the numbers of `fixtures/mixed-bundle`). Step 1 names the trial merge at `a420f50`; `main` is now at e36d65a, and the step itself brings the branch up to date and runs the checks again, so it stays right. Accessibility: no user interface. API conventions do not apply to MCP tools. The lessons digest has no entries. Style guide: 2-space indentation and camelCase hold in the fix. There is no constitution.
- **Suggestion:** None.
- **Status:** open

## F32: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** not applicable
- **Issue:** Pass 4. No pack installed. No compliance check was run, and no `code-review.md.compliance.md` is needed.
- **Suggestion:** None.
- **Status:** open
