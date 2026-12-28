---
artifact: code-review.md
reviewer: aidlc-reviewer
---

Whole-change review, first pass. Range: `git diff main...HEAD`, HEAD `8984e2a`. Model: claude-fable-5-2.
Totals: 0 critical, 0 major, 5 minor, 4 info.

Re-review, second pass. Range: `git diff main...HEAD`, HEAD `9dcc652`; the fixes are in `325050d`. Model: claude-fable-5-2.
New in this pass (F10 to F16): 0 critical, 0 major, 3 minor, 4 info. F2 to F6 are confirmed as resolved in F11.

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`. Two trust boundaries are touched: record content passed to `Normalizer.convert`, and the scope the caller gives in `SourceContext`. The change adds no file path, subprocess, query, network call, authentication or secret handling, and `package.json` and the lock file are unchanged (`npm audit` at `8984e2a`: 0 vulnerabilities).
  - **Record content is handled as data.** `normalizeRecord` drops the caught error, so no parser message reaches a `reason`. The trial converter returns fixed reasons only.
  - **The trial reads own properties only** (`get` uses `Object.hasOwn`), and a test with a value planted on `Object.prototype` fails without that check.
  - **Addresses are checked** with `isIP`, and an IPv6 zone is refused before the value reaches `src_endpoint.ip`.
  - **The fixtures hold no credential.** I read all eleven lines: reserved domains, documentation address ranges and `example-` IDs only.
  - **Noted, not a finding:** record text goes into events with no length limit, and one test asserts that a message of one million characters is kept. Evidence has to be kept as given, and nothing sends events anywhere yet. The limit belongs to the item that puts events into tool results.
  - **Noted, not a finding:** `tsconfig.json` includes `tools/src/**/*`, so the trial converter is compiled into `dist/`, and the `Dockerfile` copies `dist/` into the demo image, as it already does for the validator. `tools/src/index.ts` does not reach it; `ocsf-isolation.test.ts` checks that.
- **Suggestion:** None.
- **Status:** open

## F2: `normalizeRecord` can throw, although its comment says it never does [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/normalizer.ts, `normalizeRecord` and `isStated`
- **Issue:** The comment says "It always returns one result, and never throws", and AC-3 rests on that. Only the call to `convert` is inside the `try`. `isStated` runs after it and calls `.trim()` on `scope.type` and `scope.id` without checking that they are text; `typeof null` is also `"object"`. So each of these throws a `TypeError` out of `normalizeRecord`:
  - a normalizer that returns `scope: null`;
  - a scope whose `id` is a number, for example an account ID taken from parsed JSON;
  - a `convert` that returns nothing.

  A context scope of the wrong shape throws for every record of the set, because the same context is used for all of them. The declared types forbid all of this, and `test-results.md` ("Not covered") names one case as not tried. Nothing calls the function yet, so the consequence today is none. The next item builds on the stated guarantee.
- **Suggestion:** In `isStated`, require `typeof scope.type === "string"` and the same for `id`. Treat a conversion that is not an object as the crash case, inside the `try`. Add a test for a null scope, a numeric ID and a `convert` that returns `undefined`. Or weaken the comment to say that the guarantee holds only for values that keep their declared types.
- **Status:** resolved (325050d)

## F3: AC-8 is met in the main, but the file leaves three things for an implementer to guess [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/normalizer.ts, comments on `NormalizedEvent.missing`, `Conversion`, `Conversion.scope` and `normalizeRecord`
- **Issue:** AC-8 has no test, so I read the file against it and against "Rules the file states" in `design.md`. Every member says what it means and when it is absent, the header says record content is untrusted, and all four design rules are there. Three gaps remain:
  1. **"Expected fields" is not defined.** The trial lists `is_mfa`, `session.uid` and `metadata.tenant_uid` as missing, but not an absent `status_detail`, `message`, `user.display_name` or `service.uid`. The file gives no rule for which fields count, so two normalizers will list different things and their gap counts will not compare.
  2. **A record scope of `"unknown"`, or one with a blank part, falls through to the context scope.** That is entry 9 in `unattended-stops.md`. Neither `Conversion.scope` nor `EvidenceScope` says so.
  3. **A throw becomes `unparsed` with the reason `the normalizer failed on this record`.** Only the code says so. A caller that counts `unparsed` cannot tell from the file that the count includes normalizer bugs. `reason` is also described as "what was wrong", though `no-event` carries one and nothing is wrong there.
- **Suggestion:** Add one sentence for each: which fields a normalizer has to list (for example the required and recommended fields of the class that it would fill from a complete record); that an unknown or blank record scope gives way to the context scope; and that a throw is reported as `unparsed` with that fixed reason.
- **Status:** resolved (325050d) — only comments changed, so no test can show it

## F4: Two checks in the Okta tests hold with the code removed, and `test-results.md` explains one wrongly [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/okta-normalizer.test.ts, "reports %s as unparsed, without crashing" and "accounts for every record of both files"; .aidlc/state/20261227-normalizer-interface/test-results.md, "Results"
- **Issue:**
  - **The "is it text" check has no test.** `test-results.md` says removing `typeof original !== "string"` fails nothing "because parsing then rejects the same values". That reason is wrong. `JSON.parse` turns its argument into text first, so a `Buffer` of a line, or a list holding the line, parses to the record. With the check replaced by `JSON.parse(String(original))`, such a value would be converted, and every test would still pass. Plain removal fails `tsc`, so the build guards the line, but no test does.
  - **One assertion cannot fail.** `expect(outcomes).toHaveLength(events.length + unusable.length)` compares the length of a list with the length of the list it was mapped from. The AC-3 check for the trial rests on the line before it alone.
- **Suggestion:** Add the case `["a list holding the text", [events[0]]]` and assert the reason `the record is not text`. Replace the length assertion with exact counts per outcome: 7 converted, 3 unparsed, 1 unclassified. Correct the sentence in `test-results.md`.
- **Status:** resolved (325050d)

## F5: The meaning of Lock (6) in User Management cannot be checked in this repository [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/okta/normalizer.ts, `convertLock`; tools/src/__tests__/okta-normalizer.test.ts, the sixth entry of `EXPECTED`; design.md, component 3
- **Issue:** Unconfirmed: that `activity_id` 6 in class 3007 means Lock. The value is valid: the schema copy lists 0 to 19 and 99 for the class, and `type_uid` 300706 follows. But `third_party/ocsf/README.md` says captions and descriptions were removed from `schema.json`, so the only source for the meaning is the quote "Lock out the user." in `design.md`. It is consistent with `docs/ocsf-aws-mapping.md`, which gives Disable (5) and Password Change (8) for the same class, but that is not proof. What settles it: the definition of the User Management class in the OCSF source at commit `2d209039d9c476ab76e83fb58b6f99374d40a994`.

  The other expected values I could confirm only from my own knowledge of OCSF, not from the repository:
  - Authentication (3002) in category 3, with Logon (1), Logoff (2) and Other (99);
  - `status_id` Success (1), Failure (2), Unknown (0), Other (99);
  - `severity_id` Informational (1), Other (99);
  - factor types SMS (1), OTP (7), email (8), password (11).

  They also say what the fixture records say: the failed sign-in is Failure (2) with `INVALID_CREDENTIALS`, the locked user is the `User` target and not the actor, and the times, users and addresses match the fixture lines.
- **Suggestion:** Check activity 6 against the OCSF source at the pinned commit, and write its caption in a comment beside `activity_id: 6`, with the commit, so the next reader need not take it on trust.
- **Status:** resolved (325050d) — a comment now cites the pinned OCSF source, where 6 is Lock, "Lock out the user."; only a comment changed, so no test can show it

## F6: Two statements in `code-complete.md` are no longer true at HEAD [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261227-normalizer-interface/code-complete.md, "What was built", row T2, and "What was checked", third bullet
- **Issue:** The record says of `ocsf-isolation.test.ts` "its tests unchanged", and that `evaluation/` is the same as on `main`. Commit `1129c1d`, in the testing phase, changed both: the test's pattern gained `okta-system-log` and its title names AC-16, and the title of one test in `evaluation/__tests__/reference-results.test.ts` names AC-15. AC-15 itself holds: `git diff main...HEAD --stat` shows nothing under `evaluation/reference-results/` or `evidence/`. `test-results.md` states it correctly.
- **Suggestion:** Correct both lines in `code-complete.md`: the isolation test gained one pattern and a criterion in its title, and under `evaluation/` only a test title changed. This is a correction to a record, so no test can show it.
- **Status:** resolved (325050d) — a correction to a record, so no test can show it

## F7: What else was checked and found right — adversarial [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change
- **Issue:**
  - **Every hunk traces.** `normalizer.ts` and `normalizer.test.ts` to T1; `imports.ts`, `normalizer-neutral.test.ts` and the helper move in `ocsf-isolation.test.ts` to T2; the fixtures and `okta-fixtures.test.ts` to T3; the converter and `okta-normalizer.test.ts` to T4; the two title and pattern changes to AC-15 and AC-16; `docs/` to step 1 of the review phase; the rest are lifecycle records. `reachedFrom` was moved without a change.
  - **Criteria.** AC-1 to AC-7 and AC-9 to AC-16 are met by the code and tests as read. AC-8 is F3. The interface types are the ones in `design.md`.
  - **The `@ts-expect-error` case is a real check.** `tsconfig.json` includes the tests, and `npm run build` at `8984e2a` exits 0, so the directive is in use.
  - **`docs/ARCHITECTURE.md` is right.** The outcome table matches the code. "A line that is not valid JSON is skipped without a count" is true of `tools/src/backends/local-bundle.ts:108-112` and `:300-304`. The link from `docs/ocsf-aws-mapping.md` points at a heading that exists.
  - **`deployment-record.md` is right where it can be checked.** The job is named "Build and test" in `.github/workflows/ci.yml`, `npm run clean` exists, the repository is the one in `package.json`, and the server does not load the interface.
  - **Known limit of the AC-4 test, stated in `design.md`.** A vendor name in lower case that is on neither list is not caught, and the capital-letter check covers the interface file only, not `ocsf/types.ts`. I read all three files and found no vendor or product name outside the OCSF notice.
  - **The Linux run predates the docs commit.** `8984e2a` changed two docs and two records, but `docs/ocsf-aws-mapping.md` says a test reads that page. The macOS run at `8984e2a` (581 pass) covers the page as it is now; the pull request's "Build and test" will be the first Linux run of it.
  - **The working tree is not quite clean.** `unattended-stops.md` has one uncommitted line, the review note on entry 12. It is inside the instance's state directory.
- **Suggestion:** None.
- **Status:** open

## F8: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change
- **Issue:** Checked the always-read layers `secure-defaults`, `accessibility`, `api-conventions` and `lessons-digest`, and `.aidlc/context/style-guide.md`.
  - **Not applicable:** there is no user interface and no REST endpoint, and the digest has no entries.
  - **Not present:** there is no `.aidlc/context/constitution.md` and no `.aidlc/decisions/decision-register.md`. `design.md` says none of its seven decisions is project-wide. I agree: no dependency, no service, and nothing uses the interface yet.
  - **Style:** indentation is two spaces. Names are camelCase, except locals such as `display_name`, `original_event_uid` and `tenant_uid` in `tools/src/__tests__/okta/normalizer.ts`. They are OCSF field names used as shorthand properties, and I do not count them as a breach.
- **Suggestion:** None.
- **Status:** open

## F9: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. There is no compliance check result to apply and no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open

## F10: No findings — security, second pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, read again from the merge base; the fix commit `325050d`
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`. The fix adds one trust boundary: `normalizeRecord` now treats what a normalizer returns as unchecked. The other two are as in F1: record content, and the scope in `SourceContext`.
  - **The failure reason is still fixed text.** `FAILED` holds a constant reason, and the caught error is still dropped. No path puts record text or an error message into a `reason`.
  - **A scope of the wrong shape is rejected by type and by content.** `isStated` requires a non-null object whose `type` and `id` are non-blank text. Nothing is read from a prototype on purpose, and nothing is executed.
  - **Spreading the conversion is safe.** A conversion made by `JSON.parse` with an own `__proto__` key is copied as a plain property and does not change the prototype of the result. `original` and `scope` are written after the spread, so a normalizer cannot override them.
  - **`FAILED` is shared but not handed out.** Each result is a new object, so a caller that changes its result does not change the constant.
  - **No new input path.** The fix adds no file, subprocess, query, network or secret handling, and no package: `npm audit` on the tree of `325050d` reports 0 vulnerabilities.
  - **Still noted, not a finding:** events have no length limit, as in F1.
- **Suggestion:** None.
- **Status:** open

## F11: The five resolved findings hold against `325050d` — adversarial [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** commit 325050d; tools/src/normalizer.ts; tools/src/__tests__/normalizer.test.ts; tools/src/__tests__/okta-normalizer.test.ts; tools/src/__tests__/okta/normalizer.ts; the instance records
- **Issue:** I read the code at HEAD and the diff `8984e2a..325050d`, not the statuses. `9dcc652` changes only the findings file. The check results I rest on: `npm run build` exit 0 and `npm test` 592 of 592 on the tree of `325050d`, macOS, Node 24.15.0.
  - **F2 is fixed.**
    - **Code.** `isStated` rejects null and any part that is not text before `.trim()` is called. The outcome check runs inside the `try`, so a `convert` that returns `undefined`, `null`, text, a promise or an unknown outcome becomes the failed result.
    - **Tests.** Nine cases cite `code-review F2`: four scopes of the wrong shape, each as the record scope and as the context scope, and five return values.
    - **They fail on the old code.** I traced each against the old `isStated` and the old `try`: eight fail, and the plain-text scope passed before. That matches the author's run.
    - **Records.** `design.md` and `docs/ARCHITECTURE.md` say the same as the code.
    - **Remainder.** What the fix leaves open is F12 and F13.
  - **F3 is fixed, by comments only.**
    - **Expected fields.** `NormalizedEvent.missing` now says which fields count and which do not. The trial follows it: it lists the result, severity, user, address, session, factor, service name and source identifiers, and not a display name, message or status detail. The rule is a judgment, not a list, so two normalizers can still differ at the edges, for example on `service.uid`. That is acceptable for a contract nothing uses yet.
    - **Scope.** `EvidenceScope` and `Conversion.scope` say that an unknown, blank or non-text scope gives way.
    - **Failure.** `normalizeRecord` states the fixed failure reason and that `unparsed` counts include it. `reason` is now "why the record gave no event".
    - No test can show a comment.
  - **F4 is fixed.**
    - **The two new cases** (a list holding the line, and a `Buffer` of it) assert the reason `the record is not text` and cite `code-review F4`. Both values are objects, so only the `typeof` check stops them. `JSON.parse` would read both as the record.
    - **The count assertion** is now `[7, 0, 3, 1]`. I counted the fixtures: seven events, and in `unusable.jsonl` three unparsed and one unclassified.
    - **`test-results.md`** no longer gives the wrong reason.
  - **F5 is fixed as far as this repository can show.** The comment beside `activity_id: 6` names the file and the commit `2d20903`, which is the start of the commit pinned in `third_party/ocsf/README.md`. I cannot reach the OCSF repository, and OCSF 1.10.0 is newer than what I can recall reliably. So the caption itself rests on the author's reading, reported in the brief: activity 6 is "Lock", "Lock out the user.", and the same source gives the other values listed in F5. No test can show a comment.
  - **F6 is fixed.** Both lines in `code-complete.md` now say what `1129c1d` changed. It is a record, so no test.
  - **The fix hunks trace.**
    - The outcome check and `isStated` trace to F2.
    - The comments trace to F3 and F5.
    - The new test cases trace to F2 and F4.
    - The six words added to `ALLOWED` in `normalizer-neutral.test.ts` (`Checks`, `Do`, `FAILED`, `OUTCOMES`, `Text`, `When`) are needed by the new comments and names, and none is a vendor or product.
    - The `Review:` line in `unattended-stops.md` is the one F7 saw uncommitted.
  - **The whole change, read again.**
    - AC-1 to AC-16 are met as F7 says, and AC-8 now without the gaps of F3.
    - The exported types are still the ones in `design.md`.
    - No file under `evaluation/reference-results/`, `evidence/`, or `package.json` or the lock file is in the diff.
    - The trial merge with `main` at `d9b7a64`, in a clone at `9dcc652`, has no conflict, builds with exit 0, and passes 603 of 603.
  - **Not checked by any command:** there is no lint or docs check, and `verify.command` is not set, so there is no receipt.
- **Suggestion:** None.
- **Status:** open

## F12: `normalizeRecord` checks the outcome of a conversion, but not what belongs to it [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/normalizer.ts, `normalizeRecord` (the line `if (!OUTCOMES.includes(conversion.outcome)) conversion = FAILED;`) and its comment; tools/src/__tests__/normalizer.test.ts, "reports a normalizer that returns %s as failed"
- **Issue:** The fix for F2 made the function distrust what a normalizer returns, but only as far as the outcome name. A conversion with a known outcome and the wrong content passes through unchanged:
  - `{ outcome: "converted" }` with no `events`, with `events: []`, or with `events` that is not a list. Design decision 1 exists to rule out "converted" with no event, and only the compiler enforces it. A caller that reads `result.events[0]` then throws, or counts a record as converted that gave nothing.
  - `{ outcome: "unparsed" }` with no `reason`, or with one that is not text.
  - An object that inherits `outcome`, such as a class instance with a getter. The check passes, the spread copies own properties only, and the result has no `outcome` at all, so the record falls out of every count.

  Two ways are left in which a normalizer can still make the call throw, against "never throws because of a record or a normalizer":
  - `conversion.scope` and the spread are read outside the `try`, so a getter that throws escapes.
  - A `convert` that is `async` and rejects is reported as failed, but its promise is dropped. Node then ends the process on the unhandled rejection. The promise test uses one that resolves, so it does not show this.

  All of this needs a normalizer that breaks its declared types, which the compiler refuses for TypeScript code. Nothing calls the function yet, so the consequence today is none. The comment is accurate about the outcome ("returns no known outcome"). The gap is that the guard looks complete and is not.
- **Suggestion:** Either finish the check or say where it stops.
  - **To finish it:** inside the `try`, treat as failed a `converted` whose `events` is not a non-empty list, and any other outcome whose `reason` is not text. Build the result from the fields read there instead of spreading. Add the cases to the F2 table.
  - **To state it:** add one sentence to the comment, that only the outcome name is checked and the rest is the compiler's job.

  As a minor finding it may also be marked `accepted-risk`, with that reason.
- **Status:** resolved (d21cdb6) — a promise that rejects is not handled: the type forbids one, and the comment on `convert` now says so

## F13: A context scope of the wrong shape is tolerated in the result, but handed to the normalizer as it is [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/normalizer.ts, `normalizeRecord` (`normalizer.convert(original, context)`) and the comment on `SourceContext.scope`; tools/src/__tests__/okta/normalizer.ts, `readCommon`; tools/src/__tests__/normalizer.test.ts, "does not throw on a scope that is %s"
- **Issue:** F2 named a context scope of the wrong shape as the case that fails for every record of a set. The fix makes `normalizeRecord` report such a scope as `"unknown"`, and the new test asserts that. But the normalizer still gets the context unchecked, and the interface invites it to read `context.scope`.

  The trial does: `readCommon` evaluates `scope !== "unknown" && scope.type`. With a context whose scope is `null` or absent (`{}` from a JavaScript caller or a parsed setting), that line throws inside `convert`. `normalizeRecord` catches it, so every record that would have been converted comes back as `unparsed` with `the normalizer failed on this record`. The unusable records keep their own reasons. The failure moved from loud to quiet: the set is fully accounted for, and wholly lost.

  The new test does not show this, because its stand-in normalizer ignores the context. The result can also disagree with the event in principle: the result says `"unknown"` while a normalizer may have used the raw value.

  The declared type forbids such a context, and only tests call the function today, so the consequence now is none. The next item passes a real context for whole files.
- **Suggestion:** Resolve the context scope once, before the call, and give the normalizer `{ ...context, scope }` with `"unknown"` in place of a scope that is not stated. The normalizer and the result then always agree, and no normalizer needs its own guard. The AC-7 test "gives the context to the normalizer" compares with `toEqual` and still passes for a well-formed context. Add one case with the trial and a `null` context scope, expecting `converted` with `metadata.tenant_uid` listed as missing.

  Otherwise state on `SourceContext.scope` that the normalizer receives it unchecked. Marking this `accepted-risk` with that reason is also open.
- **Status:** resolved (d21cdb6)

## F14: No Linux result exists for the code as fixed, and the records point to results that are not on disk [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261227-normalizer-interface/test-results.md, the opening line, "Results" and "Added in review"; .aidlc/state/20261227-normalizer-interface/deployment-record.md, "Checklist", rows 1 and 2
- **Issue:** Unconfirmed: that the build and all tests pass on Linux with Node 22 for the code of `325050d`, which `requirements.md` asks for under "Compatibility". The brief carries macOS results only. The container run (`node:22`, clone of HEAD, `npm ci`, `npm run build`, `npm test`) had not finished when this review started. Its exit codes settle it. The Linux run in `test-results.md` is of the code before the fixes (581 tests). I see nothing platform-dependent in the fix: it uses plain language features and the `Buffer` global in one test.

  The records lag behind in the same way:
  - **`test-results.md`** opens with "all 581 tests pass". Further down it says "The total is now 592" and "`code-review.md` gives the results on the final code". That file does not exist at HEAD.
  - **The same table** gives "592 of 592" for the trial merge before the fixes. The number 592 therefore means two different runs in one file. The trial merge of the fixed code passes 603.
  - **`deployment-record.md`** marks "Build and tests pass on macOS (Node 24) and Linux (Node 22)" and the trial merge as done, citing `test-results.md`. For the fixed code, the Linux row is not done yet, and the merge row describes a run "before the docs were added".
- **Suggestion:** Do three things, all of them records, so no test can show them:
  - Wait for the container run and record its command, commit and exit codes.
  - When `code-review.md` is written, put the results on the final code into it, as `test-results.md` promises: macOS 592 of 592 on `325050d`, the Linux result, and the trial merge with 603.
  - Correct the two checklist rows in `deployment-record.md` in the same commit, and say in the trial-merge row of `test-results.md` that it predates the fixes.
- **Status:** resolved (d21cdb6) — a correction to records, so no test can show it; the results on the final code are in `code-review.md`

## F15: No findings — project rules, second pass [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change, read again; the fix commit `325050d`
- **Issue:** Checked the always-read layers `secure-defaults`, `accessibility`, `api-conventions` and `lessons-digest`, and `.aidlc/context/style-guide.md`. There is still no constitution and no decision register.
  - **Style.** The fix keeps two-space indentation and camelCase. `FAILED` and `OUTCOMES` are module constants in capitals, as `NOT_PROVIDED`, `SIGN_IN_KINDS` and `ALLOWED` already are in this change.
  - **Secure defaults.** "Validate at the boundary" and "reject unknown inputs" are what the fix does for the outcome and the scope. F12 and F13 say where it stops. They are robustness gaps, not a breach of a rule.
  - **Review skill, step 4.**
    - **Tests cite their findings.** The tests for F2 and F4 cite them in their titles.
    - **Fixes without a test say why.** F3, F5 and F6 each give the reason on their status.
    - **Corrected claims are corrected in every copy.** `design.md`, `docs/ARCHITECTURE.md`, `test-results.md` and `code-complete.md` were changed in the same commit as the code. I found no remaining copy of "never throws" without its limit, or of the wrong reason from F4.
  - **Not applicable:** no user interface, no REST endpoint, and the digest has no entries.
- **Suggestion:** None.
- **Status:** open

## F16: No findings — compliance, second pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief carries no compliance check result, so there is no control to apply and no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open

## F17: No findings — security, third pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, read again from the merge base `f147482`; the fix commit `d21cdb6`
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`. The trust boundaries are the same three as in F10: record content, the scope in `SourceContext`, and what a normalizer returns. The fix adds none.
  - **The failure reason is still fixed text.** `normalizeRecord` has one `catch`, which drops the error. The new case "a scope that throws" plants text in an error and expects the fixed reason alone.
  - **What a normalizer returns is copied before it is checked.** The spread reads each own property once, inside the `try`. The check and the result then use that copy, so a getter cannot answer one way for the check and another for the result. An inherited `outcome` is not copied and counts as failed.
  - **A normalizer cannot override `original` or `scope`.** Both are written after the spread.
  - **The normalizer no longer sees an unusable context scope.** It gets `"unknown"` instead, the same value as the result.
  - **No new input path.** No file, subprocess, query, network or secret handling, and no package. `npm audit` on `4259205` reports 0 vulnerabilities.
  - **Still noted, not a finding:** events have no length limit, as in F1.
- **Suggestion:** None.
- **Status:** open

## F18: F12, F13 and F14 hold against `d21cdb6`, and F2 to F6 still hold — adversarial [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** commit d21cdb6; tools/src/normalizer.ts; tools/src/__tests__/normalizer.test.ts; tools/src/__tests__/okta-normalizer.test.ts; tools/src/__tests__/normalizer-neutral.test.ts; the instance records
- **Issue:** I read the code at HEAD and the diff `9dcc652..d21cdb6`, not the statuses. `git diff --stat d21cdb6 HEAD` shows the findings file only. The check results I rest on, all on `4259205`:
  - macOS, Node 24.15.0: `npm run build` exit 0, `npm test` 602 of 602.
  - Linux arm64, `node:22` container, Node 22.24.0, after `npm ci`: build exit 0, 602 of 602.
  - Trial merge with `main` at `d9b7a64`: no conflict, build exit 0, 613 of 613.

  **F12 is fixed.**
  - **Code.** `isComplete` requires a non-empty list for `converted` and non-blank text as `reason` for the other three outcomes. Anything else is the failed result. The conversion is spread inside the `try`, so a getter that throws, an inherited `outcome`, a promise, text, `null` and `undefined` all end as failed.
  - **Tests.** Seven new cases cite `code-review F2 and F12`. I traced each against the old code: all seven fail there, as the brief reports.
  - **Stated limits.** The comment says the content of the events is not checked. A promise that rejects is not handled: it is reported as failed, and Node then ends the process on the unhandled rejection. The status on F12 says so, and `convert` now says "never return a promise". I accept that for a contract nothing calls yet.
  - **Remainder.** F19.

  **F13 is fixed.**
  - **Code.** The context scope is resolved once, before the call. The normalizer gets `{ ...context, scope: given }`, and the result uses the same `given`.
  - **Tests.** The AC-7 context test now expects `"unknown"` for a blank ID. Three trial cases cite `code-review F13`. On the old code the context case and the null and absent cases fail. The numeric ID case passed before too, as the brief says: 7 + 1 + 2 = 10 failing cases.
  - **Not covered, and not claimed.** A `context` that is itself `null` still throws, at `context.scope` outside the `try`. That is the caller's value, not a record or a normalizer, and it was so before the fix.

  **F14 is fixed as far as it can be before `code-review.md` exists.**
  - The Linux result for the final code now exists (above).
  - `test-results.md` says its table predates the review. Its count is right: 581 + 21 = 602.
  - Both checklist rows in `deployment-record.md` point to `code-review.md`. What that file has to carry is F20.

  **F2 to F6 still hold.**
  - **F2:** `isStated` is unchanged apart from its return type, and the outcome check is still inside the `try`. The nine cases are still there and pass.
  - **F3:** the comments on `missing`, `EvidenceScope`, `Conversion.scope`, `reason` and `normalizeRecord` are still there, and the last one now also names a missing reason or event.
  - **F4:** both cases and the count `[7, 0, 3, 1]` are unchanged.
  - **F5:** the comment beside `activity_id: 6` is unchanged.
  - **F6:** both lines in `code-complete.md` are unchanged.

  **The fix hunks trace.**
  - `isComplete`, the spread and the removal of `OUTCOMES` trace to F12.
  - `given`, the type guard on `isStated` and the context handed down trace to F13.
  - `Array`, `Complete` and `Exclude` in `ALLOWED` are needed by the new code, and `OUTCOMES` was removed with its constant. None is a vendor or product.
  - The line in `design.md` is the copy of the corrected claim, as step 4 asks.
  - The three record changes trace to F14.

  **The whole change, read again.** AC-1 to AC-16 are met as F7 and F11 say. The exported types are still the ones in `design.md`. Nothing under `evaluation/reference-results/`, `evidence/`, `package.json` or the lock file is in the diff. `docs/ARCHITECTURE.md` still matches the code.

  **Not checked by any command:** there is no lint or docs check, and `verify.command` is not set, so there is no receipt.
- **Suggestion:** None.
- **Status:** open

## F19: A blank reason turns a valid conversion into a normalizer failure, and no test or comment says so [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/normalizer.ts, `isComplete` (`return isText(conversion.reason);`) and the comment on `Conversion`; tools/src/__tests__/normalizer.test.ts, "reports a normalizer that returns %s as failed"
- **Issue:** `isComplete` uses `isText`, which refuses blank text. So `{ outcome: "no-event", reason: "" }` comes back as `unparsed` with `the normalizer failed on this record`. Unlike every other case of F12, this one does not break the declared types: `reason: string` allows `""`, so the compiler accepts it. A record that was rightly skipped is then counted as a fault of the normalizer.

  The behaviour is defensible, since a blank reason says nothing. But two things are missing:
  - **No comment forbids it.** `Conversion` says a reason "is fixed text that says why", and `normalizeRecord` says "without its events or reason". Neither says that blank text counts as none. `EvidenceScope` does say it for a scope.
  - **No test holds it.** The table has "no reason" and "a reason that is no text". With `typeof conversion.reason === "string"` in place of `isText`, all 602 tests would still pass.

  Nothing calls the function yet, so the consequence today is none.
- **Suggestion:** Add the case `["a blank reason", { outcome: "no-event", reason: " " }]` to the table, citing `code-review F19`. Add four words to the comment on `Conversion`: a reason is "never blank". Or mark this `accepted-risk` with the reason that nothing uses the interface yet.
- **Status:** accepted-risk — nothing is lost: the record is still counted and its original kept, and the reason points at the normalizer. A blank reason explains nothing, so refusing it is right. Nothing uses the interface yet.

## F20: `main` has moved past the commit of the trial merge, and three records rest on a file not yet written [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261227-normalizer-interface/deployment-record.md, "Checklist", rows 1 and 2; .aidlc/state/20261227-normalizer-interface/test-results.md, "Added in review"; the status of F14
- **Issue:** Unconfirmed: that the build and all tests pass after a merge with `main` as it is now, `551c714`. The brief carries the trial merge with `d9b7a64` only. What settles it: `npm ci`, `npm run build` and `npm test` in a throwaway clone merged with `551c714`, with the exit codes.

  I expect it to pass. `git diff --stat d9b7a64 551c714` shows 50 files, all under `.aidlc/roadmap/`. This branch touches none of them, so there can be no conflict. No test that `main` added or changed since the merge base mentions the roadmap. I did not check the older tests for it.

  The records are also not yet true on disk:
  - `deployment-record.md` says of both rows "done on the final code, `code-review.md`", and names `d9b7a64` in the second.
  - `test-results.md` says "`code-review.md` gives the results on the final code, for macOS, Linux and a trial merge with `main`".
  - The status of F14 says the same.

  `code-review.md` does not exist at HEAD. The brief says it is written after this pass, which is the order the skill gives. Until then these three lines point at nothing.
- **Suggestion:** All of this is records, so no test can show it.
  - Write into `code-review.md` the three results on `4259205`, each with its command, commit and exit code: macOS 602 of 602, Linux Node 22.24.0 602 of 602, and the trial merge.
  - Use the result of the trial merge with `551c714` when it is in, and change `d9b7a64` in the checklist row of `deployment-record.md` to match, in the same commit.
  - If that run fails, it is a new finding and not a record correction.
- **Status:** resolved (c684499) — a correction to records, so no test can show it; the trial merge with `551c714` builds with exit 0 and passes 613 of 613

## F21: No findings — project rules, third pass [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change, read again; the fix commit `d21cdb6`
- **Issue:** Checked the always-read layers `secure-defaults`, `accessibility`, `api-conventions` and `lessons-digest` from `.aidlc/guidance/index.yaml` on this branch, and `.aidlc/context/style-guide.md`. There is no constitution and no decision register.
  - **Style.** The fix keeps two-space indentation and camelCase: `isComplete`, `given`. `FAILED` stays a module constant in capitals.
  - **Secure defaults.** "Validate at the boundary" and "reject unknown inputs" now cover the whole result of a normalizer and the scope given to it. The `switch` in `isComplete` is an allowlist of the four outcomes.
  - **Review skill, step 4.**
    - **Tests cite their findings.** The tests for F12 and F13 cite them in their titles or in a comment.
    - **A fix without a test says why.** F14 does, on its status.
    - **Corrected claims are corrected in every copy.** "Returns no known outcome" was extended in `normalizer.ts` and in `design.md` in the same commit. `docs/ARCHITECTURE.md` says only "the normalizer failed on it", which is still true. The count 592 was corrected in `test-results.md`. It remains in F11 and F14, which are earlier blocks and stay as they are.
  - **Not applicable:** no user interface, no REST endpoint, and the digest has no entries.
  - **Noted:** `main` has a new guidance layer, `removing-a-feature.md`. It is not on this branch, and this change removes no feature.
- **Suggestion:** None.
- **Status:** open

## F22: No findings — compliance, third pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief carries no compliance check result, so there is no control to apply and no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open
