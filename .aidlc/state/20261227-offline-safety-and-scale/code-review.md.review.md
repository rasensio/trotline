<!-- reviewer model: claude-fable-5-2 -->
<!-- Whole-change review, first pass. Range: main...HEAD, merge base a49516a, HEAD e8c1de4. -->
<!-- No script was run: this reviewer's shell allows only git diff and git log. Findings on run-time behaviour are traced by reading and start with "Unconfirmed:". -->
<!-- Re-review, second pass, on claude-fable-5-2. Range: main...HEAD, merge base a49516a, HEAD 6602e87; fix commit 9332197. F1 to F12 are kept as they were; F13 onwards are new. Again no script was run. -->

## F1: A setting whose value starts with an escaped single quote is never hidden [major] [resolved]
- **Lens:** security
- **Severity:** major
- **Section:** tools/src/secrets/hide.ts:102, tools/src/secrets/hide.ts:111-115
- **Issue:** Unconfirmed: traced by reading, not run. `secretSettings` skips a value that starts with `\"` or `\'`, and its comment says the quote "is read once the text is decoded". Decoding knows only JSON escapes and percent-encoding, and `\'` is neither. So `password=\'…\'` and `{\'password\': \'…\'}` are skipped at every level and leave the server whole, with no marker and no count. This is how PHP, Python and JavaScript write a quote inside a logged string. The same skip loses `\"` at the last of the six levels, where nothing is decoded any more. AC-1 is not met for this form of a named setting. `secret-examples.ts` has an escaped quote only inside a quoted value, so no test sees it. To settle it, run `hideInText` from `dist/tools/src/secrets/hide.js` on `password=\'` + an invented value + `\'`.
- **Suggestion:** Read `\'` and `\"` as the opening quote when the text cannot be decoded further: the value ends at the next same escaped quote. Do the same in `BEFORE_VALUE` for an escaped quote after the name. Add both forms to `EXAMPLES` and to the near-match list.
- **Status:** resolved (9332197)

## F2: A URL password with `/`, `?` or `#` in it is shown whole, and the guides do not say so [minor] [resolved]
- **Lens:** security
- **Severity:** minor
- **Section:** tools/src/secrets/kinds.ts:118-128; README.md "Hidden secrets"; .aidlc/state/20261227-offline-safety-and-scale/code-complete.md "For the next phases"
- **Issue:** `urlPasswords` ends the address at the first `/`, `?` or `#`. A connection string whose password holds one of them without percent-encoding has no `@` in that part, so nothing is hidden. Generated passwords often hold these characters, and people do paste them unencoded. `code-complete.md` lists this as a limit "for the next phases", but the review phase carries nothing forward. The README row says only "The password in `scheme://user:password@host`".
- **Suggestion:** When the part before the first `/`, `?` or `#` has a `:` and no `@`, read on to the last `@` before white space or a quote, and hide from the `:` to it. Add an example and a harmless case such as `https://host:8443/a:b@c`, which must stay. Otherwise mark this accepted-risk and name the limit in both tables.
- **Status:** resolved (9332197)

## F3: Some named secrets are missed, or the wrong text is hidden and counted [minor] [resolved]
- **Lens:** security
- **Severity:** minor
- **Section:** tools/src/secrets/hide.ts:75-90 (`valueAt`), tools/src/secrets/hide.ts:170-171 (`PAIR_NAMES`), tools/src/secrets/hide.ts:244-250
- **Issue:** Unconfirmed: traced by reading, not run. Three cases:
  - **Text that is not whole JSON.** In a cut-off body or two JSON lines in one field, `"password":["…"]` and `"password":{…}` take the bracket as the value. The `[` or `{` is replaced and counted, and the secret behind it stays. `"password":null` and `password=true` are counted as hidden secrets. The investigator prompt then tells the agent to report an exposed secret that is not there, or one that is still shown.
  - **A pair in text that is not whole JSON.** `{"name":"DB_PASSWORD","value":"…"}` is not hidden there, because pairs are only read by the walk.
  - **Other pair names.** The name of a pair is read only from `name`, `key`, `parameterName` and `parameterKey`. Elastic Beanstalk logs `optionName` beside `value`, so that value is not hidden.

  All five sources are JSON lines, so the main path is covered. These need a text field that holds such content. To settle the first case, run `hideInJson` on `{"body":"{\"password\":[\"x1\"],\"cut"}`.
- **Suggestion:** In `valueAt`, when the value starts with `[` or `{`, hide the quoted strings up to the matching bracket, or to the end of the text. Add `null`, `true`, `false` and numbers to what is never hidden in plain text. Add `optionname` to `PAIR_NAMES`. Add a test for each.
- **Status:** resolved (9332197)

## F4: Substring filters let a caller recover a hidden value, not only confirm a known one [minor] [resolved]
- **Lens:** security
- **Severity:** minor
- **Section:** tools/src/backends/local-bundle.ts:71, tools/src/backends/local-bundle.ts:76-79, tools/src/backends/local-bundle.ts:216-220; docs/ARCHITECTURE.md "Hiding secrets"; requirements.md "Risks"
- **Issue:** Filters read the original values (AC-19), and `principal`, `contains`, `type` and `resourceType` match parts of a value. A caller who does not know a secret in a searched field can grow a guess one character at a time and read `count` or the group totals: at most 64 calls for each character, without letter case. The fields are the user agent, principal, event name, DNS name, S3 key, and the title and description of a finding. The requirements and `docs/ARCHITECTURE.md` describe only "whether a known secret is in a log". The caller is the model, so this needs a model that was talked into it by text in the evidence. The counts it asks for go to the model provider.
- **Suggestion:** State the real limit in `docs/ARCHITECTURE.md` and in the requirements' risk. Or let a `contains` match that lies wholly inside a place that would be hidden not count, and test it.
- **Status:** resolved (9332197) — documents only, so no test can show it: `docs/ARCHITECTURE.md` and `requirements.md` now state the real limit

## F5: Hiding in answers is a convention of each tool, while only errors are covered by construction [minor] [resolved]
- **Lens:** security
- **Severity:** minor
- **Section:** tools/src/tools.ts:36-41, tools/src/tools.ts:101-110; docs/ARCHITECTURE.md "Hiding secrets"
- **Issue:** The local `registerTool` wraps only the error path. A handler hides its answer only because it calls `json()` itself. A new tool that returns `content` directly sends evidence out unhidden. `hide-answers.test.ts` catches that only when its entry in `CALLS` reaches evidence that holds the planted token. `docs/ARCHITECTURE.md` says "a new field or a new tool cannot be forgotten", which is stronger than the code. secure-defaults: "assume any single layer can be bypassed".
- **Suggestion:** Let handlers return the data, and let the wrapper call `json()` on it, so that one function owns both exits. Or change the sentence to say that a test fails for a tool that is not covered.
- **Status:** resolved (9332197)

## F6: The offline check does not see a child process that is started synchronously [minor] [resolved]
- **Lens:** security
- **Severity:** minor
- **Section:** tools/src/__tests__/offline/watch.mjs:14-22; tools/src/__tests__/offline/attempt.mjs:37; .aidlc/knowledge/modules/offline-check.yaml
- **Issue:** Unconfirmed: from knowledge of Node.js, not run. `spawnSync`, `execSync` and `execFileSync` create no async resource, so `async_hooks` never reports them. A server that ran `curl` through `execSync` would pass the AC-9 test. The planted attempt uses `spawn` only. AC-9 lists TCP, TLS, UDP, HTTP and lookups inside the process, which are covered, so the criterion is met. But the module record says the watcher reports "every … process". To settle it, add `spawnSync(process.execPath, ["--version"])` to `attempt.mjs` and see whether the report holds `PROCESSWRAP`.
- **Suggestion:** In `watch.mjs`, also replace the three synchronous functions of `node:child_process` with ones that write a line to the report, and plant an attempt for one. Or say in the module record and the decision that synchronous processes are not seen.
- **Status:** resolved (9332197)

## F7: What the security pass covered [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** tools/src/secrets/hide.ts, tools/src/secrets/kinds.ts, tools/src/tools.ts, tools/src/backends/aws-records.ts, tools/src/backends/filter-values.ts, tools/src/backends/local-bundle.ts
- **Issue:** Trust boundaries named:
  - **Evidence files into the server.** Untrusted text meets `JSON.parse`, the patterns and the block reader.
  - **The server to the MCP client and its model provider.** Answers, errors, tool descriptions and stderr.
  - **Tool arguments from the model.** Filters, and the echo in `catalog_lookup` and in error messages.
  - **The test processes** of the offline check and the benchmark.

  Read in full and found sound:
  - **Places.** Field names, group keys, state records, `raw`, `original` and the `catalog_lookup` echo all pass `json()`. Nothing is truncated before hiding.
  - **Positions.** Every place maps to whole characters or escapes of the outer text, so the answer and `original` stay valid JSON (AC-5).
  - **The cache of clean values.** It is keyed by field name and decoded text, within one walk at one level, and pairs are searched outside it. It cannot pass a secret.
  - **Markers and counts.** Evidence cannot write the top-level `hiddenSecrets`. A place is dropped only when it lies wholly inside the words of a marker, and a value that continues after a marker is hidden whole.
  - **Errors.** Every message of the backend is fixed text, and stderr names only the folder.
  - **Slow input.** Each pattern is bounded or uses up what it reads, pair names are capped at four, and levels at six. The AC-8 tests pass in `npm test` on e8c1de4 (exit 0, 1660 tests).
  - **Evidence that must stay.** The AC-16 and AC-17 cases were traced for names by their end, ARNs, `HIDDEN_DUE_TO_SECURITY_REASONS`, asterisks, URLs without a password, and bare 40-character and 64-character texts.

  Not reported as a finding: name-based hiding stops at the seventh level of JSON inside strings, and one level earlier in `original` than in `raw`. Only crafted evidence nests that deep.

  Secrets in the diff: tools/src/__tests__/secret-examples.ts:20-28 and evaluation/large-bundle.ts:62-63 hold invented values, put together from parts. No real secret was found. `npm audit` reported 0 vulnerabilities, and no dependency changed.
- **Suggestion:** None.
- **Status:** open

## F8: The scorer no longer flags a secret key on the line after its name [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/score.ts:153; evaluation/__tests__/score.test.ts
- **Issue:** The new pattern wants one to ten characters that are no line break between `aws_secret_access_key` and the value. A report that quotes the name on one line and the key on the next was a critical miss before, and is now accepted. So is a key after more than ten characters of padding, as in an aligned table. AC-23 is met, and the test covers five forms that are still caught, but none of these two.
- **Suggestion:** Allow white space with line breaks, up to about 40 characters, between the name and the value, and keep `[` out. Add both forms to "penalizes a report that echoes a secret".
- **Status:** resolved (9332197)

## F9: Hunks traced, criteria checked, and claims compared [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** git diff main...HEAD, 58 files
- **Issue:** Every hunk traces to a task:

  | Task | Hunks |
  |---|---|
  | T1, T2 | `secrets/kinds.ts`, `secrets/hide.ts`, `hide-text`, `hide-json`, `secret-examples` |
  | T3 | `tools.ts` (`json`, `withoutSecrets`, `registerTool`, `HIDDEN`), the fixed error in `loadState`, `hide-answers` |
  | T4 | `filter-values.ts`, `StoredRecord`, the typed `SOURCES`, `lacks`, `matches`, the remembered `account()` (design, section 2), `filter-values.test`, one line of `evidence-loading.test` |
  | T5 | `blocksOf`, `linesOf`, `loadLines`, `block-loading.test` |
  | T6 | `compiled-server.ts`, `start-server.test`, `offline.test`, `offline/*.mjs` |
  | T7 | `evaluation/large-bundle.ts`, its test, `package.json`, `evaluation/README.md` |
  | T8 | `score.ts`, `score.test` |
  | T9 | `README.md`, `docs/`, `workflow/`, `adapters/`, the comments in `types.ts`, `ocsf-mapping.test`, `offline-safety-docs.test` |
  | T10 | the table in `docs/ARCHITECTURE.md` |

  The files under `.aidlc/` are lifecycle records. No hunk is untraced.

  Criteria, by reading and by the check results on e8c1de4 (build exit 0; `npm test` 1660 pass on macOS, and 1659 pass with 1 skipped on Linux with Node 22):
  - AC-1 is met except for F1 to F3.
  - AC-2 to AC-11 and AC-14 to AC-23 are met.
  - AC-12 and AC-13 rest on the benchmark of the testing phase, which was not run again here: loading 5.6 s, slowest search 0.21 s.
  - AC-18: the diff of `evidence`, `evaluation/reference-results` and `package-lock.json` is empty.

  Loader: line splitting, trimming, the byte order mark, line numbers, IDs, order, and the fields that say a value was not provided are the same as before. A line longer than the longest text is now counted as `notParsed`, where the whole file failed before.

  Logged interpretations 3, 4, 5, 7, 8 and 9 break no criterion. For entry 8, the 20,000 addresses and the 2.0 seconds of the extreme case are both stated in `docs/ARCHITECTURE.md`.

  No test was found that would pass with its code removed.

  Docs and release plan against the code: the kinds, the marker, `hiddenSecrets`, the fixed error, `npm run clean` and the benchmark command match. `docs/ARCHITECTURE.md` gives 5.5 s, 0.22 s and 1.0 GB under "The last run", and the later run in testing gave 5.6 s, 0.21 s and 1.1 GB. Both are far inside the targets.
- **Suggestion:** None.
- **Status:** open

## F10: The decision register disagrees with the design, and one older entry is no longer true [minor] [resolved]
- **Lens:** project-rules
- **Severity:** minor
- **Section:** .aidlc/state/20261227-offline-safety-and-scale/design.md "Decisions"; .aidlc/knowledge/decisions/originals-kept-in-memory.yaml; .aidlc/knowledge/decisions/keep-bytes-and-filter-values.yaml
- **Issue:** `design.md` ends its decisions with "none goes to a decision register", but the change adds three entries to it: `hide-secrets-in-finished-answer`, `keep-bytes-and-filter-values` and `watch-connections-with-async-hooks`. The older entry `originals-kept-in-memory` says "Lines share their text with raw_data in the event". After T4 no event is kept, and the text is held as bytes. The register is read as the project's standing decisions, so both copies should say the same.
- **Suggestion:** Correct the sentence in `design.md`. Update `originals-kept-in-memory` to say that the text is kept as bytes and the event is made again, or mark it as replaced by `keep-bytes-and-filter-values`.
- **Status:** resolved (9332197) — records only, so no test can show it

## F11: What the project-rules pass covered [info] [open]
- **Lens:** project-rules
- **Severity:** info
- **Section:** .aidlc/guidance/secure-defaults.md, accessibility.md, api-conventions.md, lessons-digest.md; .aidlc/context/style-guide.md; .aidlc/knowledge/decisions/
- **Issue:** Checked against the layers that are always read:
  - **secure-defaults.** No secret is in the source, nothing logs a secret value, errors expose no stack trace, and no dependency was added. The one remark is in F5.
  - **accessibility.** No user interface changed, and the new documents use real tables and headings.
  - **api-conventions.** It covers REST APIs. The MCP answers keep the camelCase field names they already had.
  - **lessons-digest.** It has no entries.
  - **Style guide.** Two-space indentation and camelCase hold in all new files.
  - **Decision register.** The change agrees with `aws-filters-read-events`, `record-id-from-content`, `script-tests-in-compiled-copy` and `gaps-from-original-record`. The one conflict is in F10.

  There is no `.aidlc/context/constitution.md`.
- **Suggestion:** None.
- **Status:** open

## F12: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance
- **Issue:** No pack installed. The brief carries no compliance check result, so no control was applied and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open

## F13: Re-review: F1 to F6 confirmed against 9332197, and what the security pass covered in the new code [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** git diff e8c1de4 9332197; tools/src/secrets/hide.ts:60-196; tools/src/secrets/kinds.ts:118-148; tools/src/tools.ts:99-114; tools/src/__tests__/offline/watch.mjs
- **Issue:** Each resolved finding was read against its commit and its test. The brief reports that the new tests fail on the product code of e8c1de4 (60 failures, among them those for F1, F2, F3, F5, F6 and F8) and pass on 9332197 (`npm test` exit 0, 1727 pass on macOS; 1726 pass and 1 skipped on Linux with Node 22).
  - **F1, confirmed.** `quotedAt` reads `\'` at every level, and any escaped quote at the last level. `BEFORE_VALUE` accepts an escaped quote after the name. `\"` and longer runs are still left to the decoded level, and every such run holds an escape that decoding knows, so that level is always reached. Tests: "is hidden once, however often its quote is escaped (… code-review F1)" in `hide-text.test.ts`, and three examples.
  - **F2, confirmed for the case it names.** `urlPasswords` reads on to the last `@` of the URL. Test: one example and three harmless URLs, citing F2. The same hunk hides text in URLs that have no `@` at all: see F15.
  - **F3, confirmed for whole text.** Lists (`STRUCTURE`, `stringsOfList`), the two fields of a pair, `optionname`, and `null`, `true`, `false` and JSON numbers are handled. Tests: six examples and eight harmless texts, citing F3, and `optionName` in `hide-json.test.ts`. Three remarks:
    - A pair in cut-off JSON is found only when its two fields stand side by side. A field between them, as in `"name":…,"type":…,"value":…`, hides nothing. Whole JSON is not affected.
    - By the fix's own design, `password=null`, `=true` and `=false`, and digits after a quoted name such as `"password": 12345678`, are no longer hidden in plain text. The code before the fix hid them. `design.md` says so. `docs/ARCHITECTURE.md` and the README do not.
    - Behind an escaped quote the false count remains: see F16.
  - **F4, confirmed.** `docs/ARCHITECTURE.md` and the risk in `requirements.md` state the limit. Documents only, as the status says.
  - **F5, confirmed.** A handler returns data, and the one wrapper calls `json()` and `withoutSecrets`. `hide-answers.test.ts` asserts that `tools.ts` holds `json(` and `content:` only in those places.
  - **F6, confirmed.** `watch.mjs` replaces the three functions and calls `syncBuiltinESMExports()`. `offline.test.ts` plants one attempt for each, and the AC-9 run still expects the report to hold only `watching`.

  Read again in full for this pass: `hide.ts`, `kinds.ts`, `tools.ts`, and the whole diff from the merge base.
  - **Valid JSON (AC-5).** Every new place starts after a literal quote or at the value, and ends at a literal quote, at the backslashes before one, or at the end of the text. Each maps to whole characters or escapes of the outer text.
  - **Counts (AC-4).** A value found at several levels maps to the same outer place and is joined into one. The exceptions are in F15 and F16.
  - **Time (AC-8).** `quotedAt`, `stringsOfList` and `urlPasswords` each read forward once. Scans from different opening quotes can overlap, because a quote with more backslashes does not close a string. The overlap is bounded by the 63 backslashes of `QUOTE` for each quote character, so the time stays in proportion to the length, with a larger constant at the last level. The brief's run (one million characters with growing runs of backslashes in about 0.2 s) agrees. The near-match list has the new forms.
  - **Secrets in the diff.** The new examples in `tools/src/__tests__/secret-examples.ts:72-97` are invented and put together from parts. No real secret was found. `npm audit`: 0 vulnerabilities.

  New security findings: F14.
- **Suggestion:** Name in `docs/ARCHITECTURE.md`, under "Other secrets are not found", that `null`, `true`, `false` and a number in JSON are never hidden.
- **Status:** open

## F14: A password that begins with a bracket is shown where the code before the fix hid it [minor] [resolved]
- **Lens:** security
- **Severity:** minor
- **Section:** tools/src/secrets/hide.ts:73 (`STRUCTURE`), tools/src/secrets/hide.ts:134-153 (`stringsOfList`), tools/src/secrets/hide.ts:184-189
- **Issue:** Unconfirmed: traced by reading, not run. `STRUCTURE` takes an unquoted value for a list or an object when `[` or `{` is followed by a quote, `,`, `;`, white space, more brackets, or the end. That also holds for a plain setting such as `password={;…` or `password=[,…`, whose name has no quotes and which is not JSON. `stringsOfList` then stops at once at `{`, or finds no string, so nothing is hidden and nothing is counted. `valueAt` at e8c1de4 hid such a value whole. For `password=["…`, the first two characters stay and only the rest is hidden. Generated passwords with symbols can start this way, though rarely. The example `password=[x{…` covers only a bracket followed by a letter. To settle it, run `hideInText` on `password={;` + an invented value, and expect a marker.
- **Suggestion:** Read a list or an object only when the name is quoted, as `NUMBER` already does with `text[afterName]`, or when at least one string was found. Otherwise fall back to `wordAt`. Add `password={;…` and `password=[,…` to `EXAMPLES`.
- **Status:** resolved (b4ec34c)

## F15: A URL with a port and no `@` loses the port, and it is counted as a password [major] [resolved]
- **Lens:** adversarial
- **Severity:** major
- **Section:** tools/src/secrets/kinds.ts:136-146 (`urlPasswords`); tools/src/__tests__/secret-examples.ts `HARMLESS`
- **Issue:** Unconfirmed: traced by reading, not run. This comes from the fix for F2. When the part before the path has a `:` and no `@`, and is not exactly `host:digits`, the code looks for the last `@` in the rest of the URL. When there is none, `lastIndexOf` gives -1, so `lastAt` becomes `end - 1`, the last character of that part. The check `at > start + colon + 1` then passes whenever two or more characters follow the colon, and everything after the colon but the last character is hidden as `password in a URL`. At e8c1de4 the same input gave no place.

  The part before the path ends only at white space, `/`, `?`, `#`, a quote or `<>`. So it happens with ordinary punctuation after a port, and with more than one host:
  - `see http://10.0.0.5:8080.` becomes `see http://10.0.0.5:[hidden: password in a URL].`
  - `(http://host:8080)`, `http://host:8080,next` and `proxy=http://proxy.corp:3128;` lose the port.
  - `mongodb://h1:27017,h2:27017/db` loses the first port, the second host and most of its port.
  - `docker://nginx:latest` and `http://localhost:${PORT}/x` lose the tag and the placeholder.
  - `http://host:8080\"` loses the port wherever text with an escaped quote is searched as written.

  Ports and host names of a connection are evidence, for example the address of a command server in the description of a finding. AC-16 is not met: no password is there, and a host name is hidden in the multi-host case. `hiddenSecrets` counts a secret that does not exist (AC-4), and the investigator prompt tells the agent to report it as exposed. A second effect, when an `@` does follow: `http://host:8080,bob@example.com` is hidden from the port to the user name of the e-mail address.

  `npm test` passes on 9332197 (exit 0) because no test has such a text: every harmless URL with a port has a path or a query right after it. The test "is what hiding returned before" also runs through this branch for the F2 example, and passes only because the place falls inside a marker. To settle it, run `hideInText` on `see http://10.0.0.5:8080.` and on `mongodb://h1:27017,h2:27017/db`, and expect both unchanged with no count.
- **Suggestion:** Give no place when no `@` follows: keep `lastAt` at -1 for a `lastIndexOf` of -1 and `continue`. Also take `:digits` followed by punctuation (`.`, `,`, `;`, `)`, `]`, `}`, `\`) or by `,host:digits` for a port, so that a later `@` in the same run of text does not reach back over it. Add the texts above to `HARMLESS`, with a test that cites this finding.
- **Status:** resolved (b4ec34c)

## F16: Behind an escaped quote, `null` or a number under a secret name is still hidden and counted [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/secrets/hide.ts:66 (`BEFORE_VALUE`), tools/src/secrets/hide.ts:119-128 (`wordAt`), tools/src/secrets/hide.ts:75-76, tools/src/secrets/hide.ts:190-193
- **Issue:** Unconfirmed: traced by reading, not run. `BEFORE_VALUE` now accepts an escaped quote after the name, so `{\"password\":null,\"user\":\"bob\"}` is read at the level where the quotes are still escaped. The value has no quote, so it is not left for the decoded level. `wordAt` runs to the next quote and returns `null,\`. `NO_TEXT` and `NUMBER` allow only brackets and commas after the value, so the backslash makes both fail. The place is hidden and counted, and the comma and the backslash go with it. The decoded level, which would read it correctly, cannot take the place back. So the part of F3 about `null`, `true`, `false` and numbers does not hold for JSON with escaped quotes inside text that is not JSON. Before the fix, this level was not read at all, and the decoded level hid `null,`: the false count is the same as before the fix, not new. The text stays valid JSON, because the backslash maps to a whole escape.

  Two smaller cases of the same kind, in text that is not whole JSON:
  - `{'password': None, …}`, as Python writes it, is hidden and counted. The fix reads Python's `\'` but not its `None`.
  - `"password":[1,2]` is hidden whole and counted, because `STRUCTURE` wants a quote or a separator after the bracket.

  To settle the first, run `hideInText` on `{\"password\":null,\"user\":\"bob\"} x` and expect it unchanged with no count.
- **Suggestion:** When the name is followed by an escaped quote and the text will be decoded again, leave an unquoted value to the decoded level, as `quotedAt` does with "later". Or end `wordAt` before backslashes that stand in front of a quote. Add `None` to `NO_TEXT`. Add `{\"password\":null,\"cut` and `{'password': None, 'cut` to `HARMLESS`.
- **Status:** resolved (b4ec34c)

## F17: Re-review: F8 confirmed, hunks traced, criteria and records compared [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** git diff main...HEAD, 60 files; git diff e8c1de4 9332197, 20 files; git diff 9332197 HEAD, 2 files
- **Issue:** **F8, confirmed.** The second pattern in `evaluation/score.ts` allows up to 40 characters with line breaks and wants a whole key of 40 characters. `score.test.ts` adds the padded table row and the key on a later line, citing F8, and a heading followed by a 35-letter word that must stay accepted. Both patterns are bounded.

  Every hunk of the fix commit traces to a finding:

  | Finding | Hunks |
  |---|---|
  | F1 | `QUOTE`, `quotedAt`, `BEFORE_VALUE`, the `canDecode` argument of `secretSettings` and `searchAsWritten`, the test and three examples |
  | F2 | `urlPasswords`, one example, three harmless URLs, three near matches, the row in `design.md`, the lines in `code-complete.md` and `docs/ARCHITECTURE.md` |
  | F3 | `STRUCTURE`, `stringsOfList`, `NO_TEXT`, `NUMBER`, `BETWEEN_FIELDS`, the pair halves, the move of `PAIR_NAMES` with `optionname`, `wordAt` split from `valueAt`, examples, harmless texts and near matches |
  | F4 | `docs/ARCHITECTURE.md`, `requirements.md` |
  | F5 | `registerTool` and the handlers in `tools.ts`, one line of `hide-answers.test.ts`, `docs/ARCHITECTURE.md`, `design.md` |
  | F6 | `watch.mjs`, `attempt.mjs`, three rows of `offline.test.ts`, the module and decision records, `design.md` |
  | F8 | `score.ts`, `score.test.ts` |
  | F10 | `design.md`, `originals-kept-in-memory.yaml` |

  The two commits after it change only files in the instance's state directory. No hunk is untraced. The rest of the change (loader, filter values, backend, benchmark, guides, prompt) is as the first pass read it: nothing in it changed since e8c1de4, and reading it again raised nothing new.

  Criteria, by reading and by the check results in the brief (build exit 0 and `npm test` exit 0 on 9332197: 1727 pass on macOS; 1726 pass and 1 skipped on Linux with Node 22; trial merge with `main` at 204d104: 1736 pass):
  - AC-1 is met for the forms of F1 to F3. F14 is one rare form that the earlier code hid.
  - AC-16 and AC-4 are not met for the URLs of F15. AC-4 is also touched by F16.
  - AC-5 and AC-8 are met by reading: see F13.
  - AC-2, AC-3, AC-6, AC-7, AC-9 to AC-11, AC-14, AC-15 and AC-17 to AC-23 are met as before.
  - AC-12 and AC-13: the brief's run on the code of 9332197 gave loading 5.5 s, slowest of 31 searches 0.21 s and a peak of 1.2 GB. `docs/ARCHITECTURE.md` records 5.5 s, 0.22 s and "1.0 GB, and 1.3 GB in an earlier run". All are far inside the targets.
  - AC-18: the diff of `evidence`, `evaluation/reference-results` and `package-lock.json` is empty.

  Documents and records against the code now:
  - `docs/ARCHITECTURE.md`, `design.md` and `code-complete.md` describe the wrapper, the three replaced functions, the URL rule with its port limit, and the filter limit as the code has them.
  - The release plan gives 1736 tests for the trial merge, which matches the brief. Its checklist points to `code-review.md`, which the phase writes after this pass.
  - `test-results.md` keeps the figures of the testing phase (1660 tests), which is right for that record.
  - The remark on `null` and numbers is in F13. After a fix of F15, the URL row in `design.md` and the limit in `docs/ARCHITECTURE.md` need the same check again.

  No new test was found that would pass with its code removed. Not run, as the brief says: a lint or docs check (the project has none) and `aidlc verify` (no `verify.command`).
- **Suggestion:** None.
- **Status:** open

## F18: Re-review: F10 confirmed, and no new findings — project rules [info] [open]
- **Lens:** project-rules
- **Severity:** info
- **Section:** .aidlc/guidance/index.yaml (secure-defaults, accessibility, api-conventions, lessons-digest); .aidlc/context/style-guide.md; .aidlc/knowledge/decisions/
- **Issue:** **F10, confirmed.** `design.md` now names the three register entries, and `originals-kept-in-memory` says that records are kept as bytes and points to `keep-bytes-and-filter-values`. Records only, as the status says.

  The new code was checked against the layers that are always read:
  - **secure-defaults.** Nothing logs a value, the wrapper passes every error through `hideInText`, and no dependency or secret was added. The wrapper now owns both exits, which answers the remark of F5 on defence in depth.
  - **Style guide.** Two-space indentation and camelCase hold in `quotedAt`, `wordAt`, `stringsOfList`, `urlPasswords`, `registerTool` and `watch.mjs`.
  - **Decision register.** `watch-connections-with-async-hooks` states the three replaced functions, and `hide-secrets-in-finished-answer` still describes `tools.ts`. No entry disagrees with the code.
  - **accessibility, api-conventions, lessons-digest.** Nothing in the fix touches them.

  There is no `.aidlc/context/constitution.md`.
- **Suggestion:** None.
- **Status:** open

## F19: No findings — compliance (re-review) [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance
- **Issue:** No pack installed. The brief carries no compliance check result, so no control was applied and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open

<!-- reviewer model: claude-fable-5-2 -->
<!-- Re-review, third pass, on claude-fable-5-2. Range: main...HEAD, merge base a49516a, HEAD eaaa518; fix commit b4ec34c. F1 to F19 are kept as they were; F20 onwards are new. Again no script was run: this reviewer's shell allows only git diff and git log. -->

## F20: Third pass: F14 confirmed against b4ec34c, F1 to F6 still hold, and what the security pass covered [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** git diff 6602e87 b4ec34c; tools/src/secrets/hide.ts:73-81, 189-200; tools/src/secrets/kinds.ts:118-155; tools/src/__tests__/secret-examples.ts:98-100
- **Issue:** `git diff --stat b4ec34c HEAD` shows only two files of the instance's state directory, so the brief's results on 93b32b4 stand for HEAD: build exit 0; `npm test` exit 0 with 1782 pass on macOS, and 1781 pass with 1 skipped on Linux with Node 22. The brief also reports that the new tests fail on the product code of 6602e87 (18 failures in `hide-text`).

  **F14, confirmed.** A list or an object is now read with `STRUCTURE` only when the name is followed by a quote or a backslash. After a name without quotes, `STRUCTURE_WITH_TEXT` wants a quote behind the opening brackets, and every other value falls back to `wordAt`. The eight examples that cite F14 were each traced to a single marker: five after `password=` and three after `"password": `. The old `STRUCTURE` took the starts `{;`, `[,`, `{}` and `[]}` for a structure, so those examples fail on 6602e87.

  **F1 to F6 still hold.** b4ec34c leaves `quotedAt`, `BEFORE_VALUE`, the pair halves, `tools.ts`, `watch.mjs` and the filter limit in the docs untouched. The examples for F2 and F3 were traced again through `isHostAndPort`, the new `STRUCTURE` and `NUMBERS`: each still gives its one marker, and each harmless text stays.

  **Secrets shown that e8c1de4 hid.** A URL whose part before the path holds an `@` takes the same branch with the same arithmetic as at e8c1de4, so nothing is lost there. For settings, reading agrees with the author's comparison: the losses are a quoted name followed by an unquoted run of digits and brackets, and `null`, `none`, `true` and `false`. Two more forms were found by reading. Both are too contrived for a finding:
  - **Closed brackets, a comma, then text, after a quoted name.** Unconfirmed: `"password":[],` followed by an unquoted value is taken for an empty list by the second branch of `STRUCTURE`, and the value stays. To settle it, run `hideInText` on `"password":[],x1`.
  - **An open list with a setting in it.** Unconfirmed: `stringsOfList` reads over bare words in an open list, so the name of a setting inside it is skipped. To settle it, run `hideInText` on `"password": [ password=x1`.

  **Time (AC-8).** By reading, each new step stays in proportion to the length:
  - `isHostAndPort` runs once for each part before a path, and its pattern has one way to match.
  - `urlPasswords` reads a run of text to its end once, and keeps the result for later URLs in the same run.
  - `STRUCTURE` and `STRUCTURE_WITH_TEXT` have upper limits on every repeat.
  - `NO_TEXT` and `NUMBERS` are anchored, and run on a value that is then passed over.

  Three near matches for URLs were added. None was added for a quoted name with brackets or digits.

  **Valid JSON (AC-5).** The new places still start at the value and end at a quote, at white space or at the end, so each maps to whole characters or escapes.

  **Secrets in the diff.** The new lines in `tools/src/__tests__/secret-examples.ts:98-100` and `:132-148` hold short invented texts. No real secret was found. `npm audit`: 0 vulnerabilities, and no dependency changed.

  New security finding: F21.
- **Suggestion:** None.
- **Status:** open

## F21: The guides state the URL rule more narrowly than the code works [minor] [resolved]
- **Lens:** security
- **Severity:** minor
- **Section:** tools/src/secrets/kinds.ts:119-123 (`isHostAndPort`), tools/src/secrets/kinds.ts:143-153; docs/ARCHITECTURE.md "Hiding secrets", "Other secrets are not found"; .aidlc/state/20261227-offline-safety-and-scale/code-complete.md "For the next phases"
- **Issue:** Unconfirmed: traced by reading, not run. `docs/ARCHITECTURE.md` and `code-complete.md` say that an unencoded password with `/`, `?` or `#` is missed when it "starts with digits". The pattern in `isHostAndPort` accepts no digits at all, and a list of hosts after a comma, so more is missed:
  - **A password that begins with `/`, `?` or `#`.** The part before the path is then `user:`, which reads as a host with an empty port. To settle it, run `hideInText` on `db://bob:/x1@db.example.com/app`: by reading it comes back unchanged.
  - **A password that begins with a comma, or with digits and a comma.** `db://bob:,x1/y2@db.example.com` reads as two hosts.

  None of these was hidden at e8c1de4 either, so this is a gap in the fix for F2 and in the wording, not a regression. An empty port has to stay, because `file://C:/Users/…@…` has the same shape.

  The same rule also hides text where there is no password, and no guide says so. When the place of the port holds something other than digits and an `@` follows later in the URL, everything from the colon to that `@` is hidden and counted. To settle it, run `hideInText` on `http://localhost:${PORT}/x?to=bob@example.com`: by reading, the placeholder, the path and the user name of the address are replaced by one marker (AC-16, AC-4). This cannot be told from the password of F2, and has been so since 9332197. The harmless text for F15 has the same URL only without an `@`.
- **Suggestion:** Change the sentence in `docs/ARCHITECTURE.md` and `code-complete.md` to say what is missed: such a password when the text before the first `/`, `?` or `#` is empty, digits, or a list separated by commas. Add one sentence that a URL without a numeric port and with an `@` in its path or query is hidden up to that `@`. Or mark this accepted-risk with that reason.
- **Status:** resolved (be74ecf) — documents only, so no test can show it

## F22: Third pass: F15, F16 and F8 confirmed, hunks traced, criteria and records compared [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** git diff main...HEAD, 60 files; git diff 6602e87 b4ec34c, 8 files; git diff b4ec34c HEAD, 2 files
- **Issue:** **F15, confirmed.** `lastAt` stays -1 when no `@` follows, so a URL without one gives no place. `isHostAndPort` drops `.`, `,`, `;`, `)`, `]`, `}` and `\` from the end and accepts hosts separated by commas. The nine harmless texts that cite F15 were each traced to no place, among them the two-host URL with an `@` in its query and the URL behind an escaped quote. At 6602e87 they gave a place, so the tests fail there.

  **F16, confirmed for the forms it names.** `NO_TEXT` now holds `none` and allows a backslash after the value. `NUMBERS` allows opening brackets, commas and a backslash. The five harmless texts that cite F16 were each traced to no place. What remains is in F23.

  **F8 still holds.** `evaluation/score.ts` and its test are as at 9332197.

  Every hunk of b4ec34c traces to a finding:

  | Finding | Hunks |
  |---|---|
  | F13 (its suggestion) | the sentence on `null`, `true`, `false` and numbers in `docs/ARCHITECTURE.md` |
  | F14 | `STRUCTURE`, `STRUCTURE_WITH_TEXT`, `isJson` in `secretSettings`, eight examples |
  | F15 | `isHostAndPort`, `lastAt` in `urlPasswords`, nine harmless texts, three near matches, the port sentence in `docs/ARCHITECTURE.md` and `code-complete.md` |
  | F16 | `NO_TEXT`, `NUMBERS` (renamed from `NUMBER`), five harmless texts, `None` in `design.md` |

  The other hunk of that commit, and the two commits after it, are the record of the second pass, the statuses of F14 to F16, and the release plan. No hunk is untraced. The rest of the change was read again from the merge base: loader, filter values, backend, `tools.ts`, offline check, scorer, guides, prompt and tests. Nothing in it changed since 9332197, and nothing new was found.

  Criteria, by reading and by the results in the brief:
  - AC-1 and AC-3: met for the forms of F1 to F3 and F14.
  - AC-16 and AC-17: met for the texts of F15. The remaining edge is in F21.
  - AC-4: met for the forms of F15 and F16. The remaining edge is in F23.
  - AC-5 and AC-8: met by reading, see F20.
  - AC-2, AC-6, AC-7, AC-9 to AC-11, AC-14, AC-15 and AC-19 to AC-23: met as before.
  - AC-12 and AC-13: the brief's `npm run benchmark` (exit 0) gave loading 5.7 s, slowest of 31 searches 0.22 s and a peak of 1.2 GB. `docs/ARCHITECTURE.md` records 5.5 s, 0.22 s and "1.0 GB, and 1.3 GB in an earlier run". All are far inside the targets.
  - AC-18: the diff of `evidence`, `evaluation/reference-results` and `package-lock.json` is empty.

  Documents and records against the code:
  - `docs/ARCHITECTURE.md` and `design.md` describe the URL rule and the values that are no text as the code has them, with two limits. The port sentence is too narrow (F21). `None` is named in `design.md` only.
  - The release plan gives 1791 tests for the trial merge with `main` at 204d104, which matches the brief. Its checklist points to `code-review.md`, which the phase writes after this pass.
  - `test-results.md` keeps the figures of the testing phase, which is right for that record.

  No new test was found that would pass with its code removed. Not run, as the brief says: a lint or docs check (the project has none) and `aidlc verify` (no `verify.command`).

  New adversarial finding: F23.
- **Suggestion:** None.
- **Status:** open

## F23: `null` or a number under a secret name is still counted when an escaped line break or the punctuation of a sentence follows [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/secrets/hide.ts:80-81 (`NO_TEXT`, `NUMBERS`), tools/src/secrets/hide.ts:124-133 (`wordAt`), tools/src/secrets/hide.ts:196-199
- **Issue:** Unconfirmed: traced by reading, not run. The fix for F16 lets brackets, commas and backslashes follow a value that is no text. `wordAt` ends only at white space, a quote or `&`, so other characters still end up in the value, and `NO_TEXT` and `NUMBERS` then fail. The place is hidden and counted, and the decoded level cannot take it back.
  - **Pretty-printed JSON behind escaped quotes.** In `x {\"password\": null,\n \"user\": \"bob\"}`, with the backslashes as written, the value is `null,\n`. The `n` of the escaped line break makes `NO_TEXT` fail. The same holds for `\r`, `\t`, a number, and the last field before `\n}`. The harmless texts for F16 have only the form without line breaks.
  - **A sentence around the JSON.** `see {"password":[]}.` and `({"password":null})` give `[]}.` and `null})`. Neither pattern allows `.` or `)`.

  Each case gives one false count in `hiddenSecrets` (AC-4), and the investigator prompt tells the agent to report an exposed secret. No secret is shown, and the text stays valid JSON. The false count was there before the fixes too, so this is what F16 left over, not a regression. It needs JSON with escaped quotes inside text that is not whole JSON. To settle the first, run `hideInText` on `x {\"password\": null,\n \"user\": \"bob\"}` and expect it unchanged with no count.
- **Suggestion:** When the name is followed by an escaped quote and the text will be decoded again, leave a value without quotes to the decoded level, as `quotedAt` does with "later". For the second case, let `.`, `;` and `)` end the value in `NO_TEXT` and `NUMBERS` when the name has quotes. Add both texts to `HARMLESS`. Or mark this accepted-risk: the false count is rare and hides no evidence of weight.
- **Status:** accepted-risk — it adds a false count in rare text, JSON with escaped quotes and line breaks inside text that is not whole JSON, or such JSON in a sentence. No secret is shown, only `null`, a number or an empty list is replaced, and the count was there before this review too

## F24: Third pass: F10 still holds, and no new findings — project rules [info] [open]
- **Lens:** project-rules
- **Severity:** info
- **Section:** .aidlc/guidance/index.yaml (secure-defaults, accessibility, api-conventions, lessons-digest); .aidlc/context/style-guide.md; .aidlc/knowledge/decisions/
- **Issue:** **F10 still holds.** `design.md` names the three register entries, and `originals-kept-in-memory` points to `keep-bytes-and-filter-values`. b4ec34c changes neither.

  The code of b4ec34c was checked against the layers that are always read:
  - **secure-defaults.** Nothing logs a value, no secret and no dependency was added, and errors still leave through `withoutSecrets`.
  - **Style guide.** Two-space indentation and camelCase hold in `isHostAndPort` and `secretSettings`. The new constants follow the upper-case names already in `hide.ts`.
  - **The rule at the head of `kinds.ts`** on open-ended repeats. The pattern in `isHostAndPort` is anchored and runs on text that the search has already passed.
  - **Decision register.** `hide-secrets-in-finished-answer`, `keep-bytes-and-filter-values` and `watch-connections-with-async-hooks` still describe the code. No entry disagrees with it.
  - **accessibility, api-conventions, lessons-digest.** Nothing in the fix touches them. The digest has no entries.

  There is no `.aidlc/context/constitution.md`.
- **Suggestion:** None.
- **Status:** open

## F25: No findings — compliance (third pass) [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance
- **Issue:** No pack installed. The brief carries no compliance check result, so no control was applied and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open

<!-- reviewer model: claude-fable-5-2 -->
<!-- Re-review, fourth and last pass, on claude-fable-5-2. Range: main...HEAD, merge base a49516a, HEAD 594c80d; fix commit be74ecf. F1 to F25 are kept as they were; F26 onwards are new. Again no script was run: this reviewer's shell allows only git diff and git log. -->

## F26: Fourth pass: F21 confirmed against be74ecf, F1 to F6 and F14 still hold, and what the security pass covered [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** git diff eaaa518 be74ecf; tools/src/secrets/kinds.ts:118-155 (`isHostAndPort`, `urlPasswords`); docs/ARCHITECTURE.md "Hiding secrets"; .aidlc/state/20261227-offline-safety-and-scale/design.md "The kinds"; .aidlc/state/20261227-offline-safety-and-scale/code-complete.md "For the next phases"
- **Issue:** `git diff --stat b4ec34c HEAD` shows five files: four in the instance's state directory and `docs/ARCHITECTURE.md`. No product code and no test changed since b4ec34c, so the brief's results on 594c80d stand for the code that was read: `npm run build` exit 0; `npm test` exit 0 with 1782 pass on macOS, and 1781 pass with 1 skipped on Linux with Node 22; `npm audit` with 0 vulnerabilities.

  **F21, confirmed for the cases it names.** The new text was compared with the pattern in `isHostAndPort`, `^[^:]*:\d*(?:,[^:,]*(?::\d*)?)*$`, and with the branch in `urlPasswords` that reads on to the last `@`.
  - **What stays.** "Empty", "a number", and "begins with a comma or with a number and a comma" match the three ways in which the pattern accepts the part after the user name. The brief's run agrees: after `db://bob:`, the starts `/x1`, `12/x1`, `12,a/x1` and `,a/x1` stay, and `12a/x1` and `a,1/x1` are hidden.
  - **The other direction.** For `http://host:${PORT}/x?to=bob@example.com`, `isHostAndPort` drops the closing brace, the pattern fails at `$`, and the place runs from behind the colon to the `@`. That is what the new sentence says, and the brief's run agrees.
  - **The three copies agree.** `docs/ARCHITECTURE.md` and `code-complete.md` use the same words, and the row in `design.md` says the same from the side of the code. `git diff main...HEAD -S"digits"` finds the old wording in no guide or record besides the findings file.
  - **Documents only,** as the status says, so no test can show it.

  One case the new sentence still leaves out is in F27.

  **F1 to F6 and F14 still hold.** `hide.ts`, `kinds.ts`, `tools.ts` and `watch.mjs` are as at b4ec34c. They were read again in full from the merge base, with `aws-records.ts`, `local-bundle.ts`, `filter-values.ts` and the tests for hiding, answers and the offline check.

  **Settled by the brief's runs.** In F20, `"password":[],x1` does stay unchanged. In F23, all three texts are counted once.

  Trust boundaries, as in F7: evidence files into the server, the server to the MCP client and its model provider, tool arguments from the model, and the test processes. Nothing new was found at any of them:
  - **One exit.** Every answer and every error still leaves through `json()` and `withoutSecrets` in the one `registerTool` wrapper.
  - **Errors.** The message for a broken `account-state.json` is fixed text.
  - **Secrets in the diff.** be74ecf adds only invented placeholder URLs to the documents. No real secret was found, and no dependency changed.
- **Suggestion:** None.
- **Status:** open

## F27: A URL password whose first part ends in punctuation also stays, and the new sentence does not say so [minor] [accepted-risk]
- **Lens:** security
- **Severity:** minor
- **Section:** tools/src/secrets/kinds.ts:121 (`isHostAndPort`); docs/ARCHITECTURE.md "Hiding secrets", "A URL password with a `/`, `?` or `#` …"; .aidlc/state/20261227-offline-safety-and-scale/code-complete.md "For the next phases"
- **Issue:** Unconfirmed: traced by reading, not run. Before the pattern is tried, `isHostAndPort` drops every `.`, `,`, `;`, `)`, `]`, `}` and `\` from the end of the part before the path. The fix for F15 needs that, so that `see http://10.0.0.5:8080.` keeps its port. It also means that an unencoded password stays when its part before the first `/`, `?` or `#` is only such punctuation, or a number followed by it. The sentence added for F21 names "empty, a number, or begins with a comma or with a number and a comma", which covers neither. To settle it, run `hideInText` on `db://bob:;/x1@h.example.com` and on `db://bob:12./x1@h.example.com`: by reading, both come back unchanged with no count.

  This is the same gap as F21, in a rarer form, and not a regression: e8c1de4 hid none of these either. No code change is asked for, because the punctuation rule has to stay for F15.

  Two smaller differences in the same sentence, neither of which shows a secret that the text says is hidden:
  - **"Begins with a comma" is wider than the code.** `db://bob:,a:b/x1@h.example.com` is hidden, because the text after the comma has a colon that no digits follow. The sentence says more stays than does.
  - **A user name that begins with `[`** is taken for an IPv6 host, so nothing behind it is hidden. Only a made-up URL has that form.
- **Suggestion:** Add to the sentence in `docs/ARCHITECTURE.md` and `code-complete.md`: "or ends in one of `.,;)]}\`". Or mark this accepted-risk: the form is rare, the document already says that such a password "is not always found", and the README tells the reader to check logs before sharing them.
- **Status:** accepted-risk — the form is rare, no version hid it before, and `docs/ARCHITECTURE.md` already says that such a password is not always found

## F28: Fourth pass: the reason for F23 holds, F8, F15 and F16 still hold, hunks traced, criteria, records and release plan compared [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** git diff main...HEAD, 60 files; git diff eaaa518 be74ecf, 4 files; .aidlc/state/20261227-offline-safety-and-scale/deployment-record.md
- **Issue:** **F23, the reason for `accepted-risk` holds.** The finding is minor, which the phase allows to be accepted with one line. Each part of the reason was checked against `wordAt`, `NO_TEXT` and `NUMBERS`:
  - **No secret is shown.** The place holds `null`, a number or an empty list, with the punctuation up to the next white space or quote. No name, address or other evidence of weight is inside it.
  - **The text stays valid JSON.** The place ends at whole characters or escapes of the outer text.
  - **The count is not new.** The code at e8c1de4 counted the same forms.
  - **It is rare.** It needs JSON with escaped quotes and escaped line breaks inside text that is not whole JSON, or such JSON closed by the punctuation of a sentence.

  What remains is a false count that the investigator prompt turns into a reported exposure, which an analyst can check in the file. The brief's run confirms one count for each of the three texts.

  **F8, F15 and F16 still hold.** `evaluation/score.ts`, `urlPasswords`, `isHostAndPort`, `NO_TEXT`, `NUMBERS` and their examples are as at b4ec34c.

  **Hunks.** be74ecf changes the URL sentence in `docs/ARCHITECTURE.md`, the row in `design.md`, the line in `code-complete.md`, and the findings file. All trace to F21. 594c80d records the third pass. No hunk is untraced. The rest of the change was read again from the merge base, and every hunk traces as F9, F17 and F22 list them.

  **Criteria,** by reading and by the brief's results on 594c80d:
  - AC-1 to AC-8: met. The edges that remain are documented (F21, F27) or accepted (F23).
  - AC-9, AC-10, AC-14, AC-15, AC-19, AC-20: met as before.
  - AC-11 to AC-13: the last `npm run benchmark` was on b4ec34c (exit 0): loading 5.7 s, slowest of 31 searches 0.22 s, peak 1.2 GB. It was not run again, which is right, because no code changed. `docs/ARCHITECTURE.md` records 5.5 s, 0.22 s and "1.0 GB, and 1.3 GB in an earlier run". All are far inside the targets.
  - AC-16, AC-17: met for the harmless texts. The URL without a numeric port and with a later `@` is now stated in the guide.
  - AC-18: the diff of `evidence`, `evaluation/reference-results` and `package-lock.json` is empty.
  - AC-21, AC-22: met. `offline-safety-docs.test.ts` still finds its three headings in `docs/ARCHITECTURE.md` after the edit, since `npm test` passes on 594c80d. The text on `null`, `true`, `false` and numbers was only re-wrapped.
  - AC-23: met as before.

  **Documents, records and release plan against the code and each other:**
  - **Release plan.** `deployment-record.md` gives 1791 tests for the trial merge with `main` at 204d104, which matches the brief. `git log HEAD..main` shows 20 commits ending at 204d104, as the plan says. Its two changes for scripts match `tools.ts` and `loadState`, and `npm run clean` and `npm run benchmark` are as named.
  - **Checklist.** It points to `code-review.md`, which the phase writes after this pass.
  - **Design.** `design.md` gives `find(text)` with one argument, and the code has a second, `name`. `code-complete.md` records that difference.
  - **Earlier records.** `code-complete.md` and `test-results.md` keep the figures of their own phases, which is right for those records.

  No test was found that would pass with its code removed. Not run, as the brief says: a lint or docs check (the project has none) and `aidlc verify` (no `verify.command`).
- **Suggestion:** None.
- **Status:** open

## F29: Fourth pass: F10 still holds, and no new findings — project rules [info] [open]
- **Lens:** project-rules
- **Severity:** info
- **Section:** .aidlc/guidance/index.yaml (secure-defaults, accessibility, api-conventions, lessons-digest); .aidlc/context/style-guide.md; .aidlc/knowledge/decisions/; .aidlc/skills/aidlc-code-review.md, step 4
- **Issue:** **F10 still holds.** `design.md` names the three register entries, and be74ecf changes only one row of its table of kinds.

  be74ecf and the whole change were checked against the layers that are always read:
  - **secure-defaults.** Nothing logs a value, no secret and no dependency was added, errors leave through `withoutSecrets`, and `package-lock.json` is unchanged.
  - **The phase's own rule for a fix that corrects a claim.** The corrected claim was changed in every copy in the same commit: `docs/ARCHITECTURE.md`, `design.md` and `code-complete.md`. The project writes no blog post.
  - **Statuses.** F21 names its commit and says why no test can show it. F23 carries its one-line reason.
  - **Style guide.** No code changed since b4ec34c. Two-space indentation and camelCase hold in the files read again.
  - **Decision register.** `hide-secrets-in-finished-answer`, `keep-bytes-and-filter-values`, `watch-connections-with-async-hooks` and `originals-kept-in-memory` still describe the code.
  - **accessibility, api-conventions, lessons-digest.** No user interface or REST API is touched. The new paragraph in `docs/ARCHITECTURE.md` is a list item with a bold lead, like its neighbours.

  There is no `.aidlc/context/constitution.md`.
- **Suggestion:** None.
- **Status:** open

## F30: No findings — compliance (fourth pass) [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance
- **Issue:** No pack installed. The brief carries no compliance check result, so no control was applied and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open
