<!-- reviewer model: claude-fable-5-2 -->
<!-- Whole-change review, first pass. Range: main...HEAD, merge base a49516a, HEAD e8c1de4. -->
<!-- No script was run: this reviewer's shell allows only git diff and git log. Findings on run-time behaviour are traced by reading and start with "Unconfirmed:". -->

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
